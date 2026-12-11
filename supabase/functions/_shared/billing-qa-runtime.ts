import Stripe from "npm:stripe@23.0.0";
import { createClient } from "npm:@supabase/supabase-js@2.108.1";
import { createBillingService, requireResult } from "./billing-service.ts";
import { authorizeMaintenance } from "./maintenance-auth.ts";

export const QA_RUN = "silbo-billing-20261022";
export const QA_ACCOUNT = "acct_1TF84oLHV2S9Q1gZ";
export const qaAdmin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
export type QaData = {
  product?: string;
  month?: string;
  year?: string;
  checkoutUser?: string;
  checkoutCustomer?: string;
  checkoutSession?: string;
  portal?: string;
  monthly?: Scenario;
  yearly?: Scenario;
};
export type Scenario = {
  user: string;
  customer: string;
  clock: string;
  subscription: string;
  paidUntil?: string;
  previousPaidUntil?: string;
};
export async function qaAuthorization(req: Request) {
  let modern: string | undefined;
  try {
    modern = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
  } catch { /* Legacy service key supported. */ }
  return authorizeMaintenance(
    req,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
    modern,
  );
}
export function qaStripe() {
  const key = Deno.env.get("STRIPE_QA_SECRET_KEY") ?? "";
  if (!key.startsWith("rk_test_")) {
    throw new Error("Sandbox-only restricted key is required");
  }
  return new Stripe(key, {
    apiVersion: "2026-09-30.endive",
    httpClient: Stripe.createFetchHttpClient(),
    timeout: 15000,
    maxNetworkRetries: 1,
  });
}
export async function assertQaSandbox(stripe: Stripe) {
  if ((await stripe.accounts.retrieve(null)).id !== QA_ACCOUNT) {
    throw new Error("Wrong sandbox account");
  }
}
export async function qaRun() {
  return requireResult(
    await qaAdmin.from("billing_qa_runs").select("*").eq("id", QA_RUN)
      .maybeSingle(),
  );
}
export async function qaRuntime(data: QaData) {
  if (!data.month || !data.year) {
    throw new Error("Sandbox prices are not initialized");
  }
  const stripe = qaStripe();
  await assertQaSandbox(stripe);
  const prices = { month: data.month, year: data.year };
  const service = createBillingService({
    admin: qaAdmin,
    liveMode: false,
    prices,
    accountId: QA_ACCOUNT,
  });
  return {
    ...service,
    admin: qaAdmin,
    APP_URL: "https://silbosports.com",
    configured: true,
    liveMode: false,
    prices,
    stripeClient: () => stripe,
    getCheckoutEnabled: async () => true,
    portalConfiguration: data.portal,
  };
}
