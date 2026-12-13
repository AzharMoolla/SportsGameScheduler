import type Stripe from "npm:stripe@23.0.0";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.108.1";
import { objectId, requireResult } from "./billing-service.ts";

export type BillingHandlerRuntime = {
  admin: SupabaseClient;
  APP_URL: string;
  configured: boolean;
  liveMode: boolean;
  prices: { month: string; year: string };
  stripeClient: () => Stripe;
  assertStripeAccount: (stripe: Stripe) => Promise<void>;
  withBillingLock: <T>(subject: string, action: () => Promise<T>) => Promise<T>;
  getCheckoutEnabled: (userId?: string) => Promise<boolean>;
  devOrigin?: string;
  portalConfiguration?: string;
};
export function createBillingHandler(runtime: BillingHandlerRuntime) {
  const {
    admin,
    APP_URL,
    configured,
    liveMode,
    prices,
    stripeClient,
    assertStripeAccount,
    withBillingLock,
    getCheckoutEnabled,
    devOrigin,
    portalConfiguration,
  } = runtime;
  function headers(req: Request) {
    const origin = req.headers.get("origin");
    const allowed = origin === APP_URL || origin === devOrigin;
    return {
      "Access-Control-Allow-Origin": allowed && origin ? origin : APP_URL,
      "Access-Control-Allow-Headers":
        "authorization, apikey, content-type, x-client-info",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Cache-Control": "no-store",
      Vary: "Origin",
    };
  }
  return async (req: Request) => {
    const json = (body: unknown, status = 200) =>
      Response.json(body, { status, headers: headers(req) });
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: headers(req) });
    }
    const enabled = configured && await getCheckoutEnabled();
    if (req.method === "GET") {
      if (enabled || !configured || !req.headers.has("authorization")) return json({ checkoutEnabled: enabled });
      const token = req.headers.get("authorization")!.replace(/^Bearer\s+/i, "");
      const { data, error } = await admin.auth.getUser(token);
      return json({ checkoutEnabled: !error && !!data.user && await getCheckoutEnabled(data.user.id) });
    }
    if (req.method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }
    const origin = req.headers.get("origin");
    if (origin && origin !== APP_URL && origin !== devOrigin) {
      return json({ error: "Origin not allowed" }, 403);
    }
    const token =
      req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    const { data: auth, error: authError } = await admin.auth.getUser(token);
    if (authError || !auth.user) {
      return json({ error: "Sign in required" }, 401);
    }
    if (!configured) {
      return json({ error: "Billing is not available yet" }, 503);
    }
    const raw = await req.text();
    if (raw.length > 1000) return json({ error: "Request too large" }, 413);
    let body: { action?: string; interval?: string };
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ error: "Invalid request" }, 400);
    }
    if (!["checkout", "portal"].includes(body.action ?? "")) {
      return json({ error: "Unknown action" }, 400);
    }
    if (
      body.action === "checkout" && body.interval !== "month" &&
      body.interval !== "year"
    ) return json({ error: "Choose monthly or yearly" }, 400);
    if (body.action === "checkout" && !enabled && !await getCheckoutEnabled(auth.user.id)) {
      return json({ error: "Subscriptions are not open yet" }, 503);
    }
    try {
      const stripe = stripeClient();
      await assertStripeAccount(stripe);
      const userId = auth.user.id;
      return await withBillingLock(`customer:${userId}`, async () => {
        const currentUser = await admin.auth.admin.getUserById(userId);
        if (currentUser.error || !currentUser.data.user) {
          return json({ error: "Sign in required" }, 401);
        }
        let mapping = requireResult(
          await admin.from("billing_customers").select("stripe_customer_id").eq(
            "user_id",
            userId,
          ).maybeSingle(),
        );
        if (!mapping && body.action === "portal") {
          return json({ error: "No billing account found" }, 404);
        }
        if (!mapping) {
          const customer = await stripe.customers.create({
            email: auth.user.email,
          }, { idempotencyKey: `silbo-customer:${userId}` });
          if (customer.livemode !== liveMode) {
            throw new Error("Stripe mode mismatch");
          }
          requireResult(
            await admin.from("billing_customers").insert({
              user_id: userId,
              stripe_customer_id: customer.id,
            }),
          );
          mapping = { stripe_customer_id: customer.id };
        }
        async function portal() {
          const session = await stripe.billingPortal.sessions.create({
            customer: mapping!.stripe_customer_id,
            return_url: `${APP_URL}/account`,
            ...(portalConfiguration
              ? { configuration: portalConfiguration }
              : {}),
          });
          return json({ url: session.url });
        }
        if (body.action === "portal") return portal();
        const subscriptions = await stripe.subscriptions.list({
          customer: mapping.stripe_customer_id,
          status: "all",
          limit: 100,
        });
        if (subscriptions.has_more) throw new Error("Too many subscriptions");
        if (
          subscriptions.data.some((s) =>
            !["canceled", "incomplete_expired"].includes(s.status) &&
            s.items.data.some((i) => Object.values(prices).includes(i.price.id))
          )
        ) return portal();
        const interval = body.interval as "month" | "year";
        const price = await stripe.prices.retrieve(prices[interval]);
        if (
          !price.active || price.livemode !== liveMode ||
          price.currency !== "usd" ||
          price.unit_amount !== (interval === "month" ? 500 : 2500) ||
          price.recurring?.interval !== interval ||
          price.recurring.interval_count !== 1
        ) throw new Error("Price configuration mismatch");
        let attempt = requireResult(
          await admin.from("billing_checkout_attempts").select("*").eq(
            "user_id",
            userId,
          ).maybeSingle(),
        );
        if (attempt && Date.parse(attempt.expires_at) <= Date.now()) {
          requireResult(
            await admin.from("billing_checkout_attempts").delete().eq(
              "user_id",
              userId,
            ),
          );
          attempt = null;
        }
        async function newAttempt() {
          return requireResult(
            await admin.from("billing_checkout_attempts").insert({
              user_id: userId,
              stripe_price_id: prices[interval],
              interval,
            }).select("*").single(),
          );
        }
        attempt ??= await newAttempt();
        async function createSession(saved: NonNullable<typeof attempt>) {
          if (saved.stripe_session_id) {
            return stripe.checkout.sessions.retrieve(saved.stripe_session_id);
          }
          const session = await stripe.checkout.sessions.create({
            mode: "subscription",
            customer: mapping!.stripe_customer_id,
            line_items: [{ price: saved.stripe_price_id, quantity: 1 }],
            success_url:
              `${APP_URL}/pricing?interval=${saved.interval}&checkout=success`,
            cancel_url:
              `${APP_URL}/pricing?interval=${saved.interval}&checkout=cancelled`,
            expires_at: Math.floor(Date.parse(saved.expires_at) / 1000),
            integration_identifier: "silbo_fan_hkqzmvpa",
          }, { idempotencyKey: `silbo-checkout:${saved.attempt_id}` });
          requireResult(
            await admin.from("billing_checkout_attempts").update({
              stripe_session_id: session.id,
            }).eq("user_id", userId).eq("attempt_id", saved.attempt_id),
          );
          return session;
        }
        let session = await createSession(attempt);
        if (attempt.interval !== interval) {
          if (session.status !== "open") {
            return json({
              error: "Payment is being confirmed; check your account",
            }, 409);
          }
          await stripe.checkout.sessions.expire(session.id);
          requireResult(
            await admin.from("billing_checkout_attempts").delete().eq(
              "user_id",
              userId,
            ),
          );
          attempt = await newAttempt();
          session = await createSession(attempt);
        }
        if (
          session.livemode !== liveMode || session.status !== "open" ||
          objectId(session.customer) !== mapping.stripe_customer_id ||
          !session.url
        ) {
          return json({
            error: "Checkout is no longer available; check your account",
          }, 409);
        }
        return json({ url: session.url });
      });
    } catch {
      // Provider responses can contain customer details. Keep them out of public errors and logs.
      return json({
        error: "Billing is temporarily unavailable. Please try again.",
      }, 503);
    }
  };
}
