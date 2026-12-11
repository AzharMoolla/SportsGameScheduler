// This endpoint accepts only sandbox signatures/mode and cannot grant live Fan access.
import Stripe from "npm:stripe@23.0.0";
import { qaRun, qaRuntime, qaStripe } from "../_shared/billing-qa-runtime.ts";
import { createStripeWebhookHandler } from "../_shared/billing-webhook-handler.ts";
Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  const secret = Deno.env.get("STRIPE_QA_WEBHOOK_SECRET");
  if (!secret) {
    return new Response("Sandbox signing is not configured", { status: 503 });
  }
  try {
    const raw = await request.clone().text();
    if (raw.length > 512000) return new Response("Too large", { status: 413 });
    const event = await qaStripe().webhooks.constructEventAsync(
      raw,
      request.headers.get("stripe-signature") ?? "",
      secret,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
    if (event.livemode) {
      return new Response("Wrong environment", { status: 400 });
    }
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  try {
    const run = await qaRun();
    if (
      !run || run.results?.complete || Date.parse(run.expires_at) < Date.now()
    ) return new Response("Sandbox test closed", { status: 410 });
    const runtime = await qaRuntime(run.data);
    return createStripeWebhookHandler({ ...runtime, signingSecret: secret })(
      request,
    );
  } catch {
    return new Response("Sandbox webhook unavailable", { status: 503 });
  }
});
