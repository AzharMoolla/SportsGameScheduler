import * as runtime from "../_shared/billing.ts";
import { createStripeWebhookHandler } from "../_shared/billing-webhook-handler.ts";
Deno.serve(
  createStripeWebhookHandler({
    ...runtime,
    signingSecret: Deno.env.get("STRIPE_WEBHOOK_SECRET"),
  }),
);
