import Stripe from "npm:stripe@23.0.0";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.108.1";
import {
  createBillingService,
  objectId,
  requireResult,
} from "./billing-service.ts";
export function createStripeWebhookHandler(
  runtime: ReturnType<typeof createBillingService> & {
    admin: SupabaseClient;
    liveMode: boolean;
    stripeClient: () => Stripe;
    configured: boolean;
    signingSecret?: string;
  },
) {
  const {
    admin,
    liveMode,
    stripeClient,
    withBillingLock,
    reconcileCustomer,
    signingSecret,
  } = runtime;
  const handled = new Set([
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "customer.subscription.paused",
    "customer.subscription.resumed",
    "invoice.paid",
    "invoice.payment_failed",
    "charge.refunded",
    "charge.dispute.created",
    "charge.dispute.closed",
    "radar.early_fraud_warning.created",
  ]);
  return async (req: Request) => {
    if (req.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }
    if (!signingSecret || !runtime.configured) {
      return new Response("Webhook unavailable", { status: 503 });
    }
    const raw = await req.text();
    if (raw.length > 512_000) return new Response("Too large", { status: 413 });
    const stripe = stripeClient();
    let event: Stripe.Event;
    try {
      event = await stripe.webhooks.constructEventAsync(
        raw,
        req.headers.get("stripe-signature") ?? "",
        signingSecret,
        undefined,
        Stripe.createSubtleCryptoProvider(),
      );
    } catch {
      return new Response("Invalid signature", { status: 400 });
    }
    if (event.livemode !== liveMode) {
      return new Response("Wrong environment", { status: 400 });
    }
    if (!handled.has(event.type)) return Response.json({ ignored: true });
    try {
      return await withBillingLock(`event:${event.id}`, async () => {
        const old = requireResult(
          await admin.from("billing_events").select("completed_at").eq(
            "event_id",
            event.id,
          ).maybeSingle(),
        );
        if (old?.completed_at) {
          return Response.json({ received: true, duplicate: true });
        }
        requireResult(
          await admin.from("billing_events").upsert({
            event_id: event.id,
            event_type: event.type,
            livemode: event.livemode,
          }, { onConflict: "event_id" }),
        );
        const object = event.data.object as unknown as {
          customer?: unknown;
          charge?: unknown;
          payment_intent?: unknown;
        };
        let customer = objectId(object.customer);
        if (!customer && object.charge) {
          const charge = await stripe.charges.retrieve(
            objectId(object.charge)!,
          );
          customer = objectId(charge.customer);
        }
        if (!customer && object.payment_intent) {
          customer = objectId(
            (await stripe.paymentIntents.retrieve(
              objectId(object.payment_intent)!,
            )).customer,
          );
        }
        if (customer) await reconcileCustomer(stripe, customer);
        requireResult(
          await admin.from("billing_events").update({
            completed_at: new Date().toISOString(),
          }).eq("event_id", event.id),
        );
        return Response.json({ received: true });
      });
    } catch {
      return new Response("Retry billing update", { status: 503 });
    }
  };
}
