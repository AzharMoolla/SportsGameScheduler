import * as runtime from "../_shared/billing.ts";
import { createBillingHandler } from "../_shared/billing-handler.ts";
import { checkoutAllowed } from "../_shared/billing-launch-access.ts";
Deno.serve(
  createBillingHandler({
    ...runtime,
    devOrigin: Deno.env.get("BILLING_DEV_ORIGIN"),
    portalConfiguration: Deno.env.get("STRIPE_PORTAL_CONFIGURATION"),
    getCheckoutEnabled: async (userId?: string) => {
      const result = await runtime.admin.from("billing_configuration").select(
        "checkout_enabled,launch_user_id,launch_until",
      ).eq("id", true).maybeSingle();
      return !result.error && checkoutAllowed(result.data, userId);
    },
  }),
);
