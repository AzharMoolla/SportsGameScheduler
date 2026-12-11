import * as runtime from "../_shared/billing.ts";
import { createBillingHandler } from "../_shared/billing-handler.ts";
Deno.serve(
  createBillingHandler({
    ...runtime,
    devOrigin: Deno.env.get("BILLING_DEV_ORIGIN"),
    portalConfiguration: Deno.env.get("STRIPE_PORTAL_CONFIGURATION"),
    getCheckoutEnabled: async () => {
      const result = await runtime.admin.from("billing_configuration").select(
        "checkout_enabled",
      ).eq("id", true).maybeSingle();
      return !result.error && result.data?.checkout_enabled === true;
    },
  }),
);
