import type Stripe from "npm:stripe@23.0.0";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.108.1";

export function objectId(value: unknown): string | null {
  return typeof value === "string"
    ? value
    : value && typeof value === "object" && "id" in value &&
        typeof value.id === "string"
    ? value.id
    : null;
}
export function requireResult<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw new Error("Billing storage operation failed");
  return result.data;
}

export function createBillingService(
  config: {
    admin: SupabaseClient;
    liveMode: boolean;
    prices: { month: string; year: string };
    accountId: string;
  },
) {
  const { admin, liveMode, prices, accountId } = config;
  async function withBillingLock<T>(
    subject: string,
    action: () => Promise<T>,
  ): Promise<T> {
    const token = requireResult(
      await admin.rpc("acquire_billing_lock", { lock_subject: subject }),
    );
    if (!token) throw new Error("Billing update in progress; please retry");
    try {
      return await action();
    } finally {
      await admin.rpc("release_billing_lock", {
        lock_subject: subject,
        lease_token: token,
      });
    }
  }
  async function assertStripeAccount(stripe: Stripe) {
    const account = await stripe.accounts.retrieve(null);
    if (account.id !== accountId) throw new Error("Wrong billing account");
  }

  // Re-read current Stripe state under the customer's durable lock. Event order is not an authority.
  async function reconcileCustomer(stripe: Stripe, customerId: string) {
    const mapping = requireResult(
      await admin.from("billing_customers").select("user_id").eq(
        "stripe_customer_id",
        customerId,
      ).maybeSingle(),
    );
    if (!mapping) return; // Deleted/unrelated accounts never acquire entitlements from metadata.
    return withBillingLock(`customer:${mapping.user_id}`, async () => {
      const subscriptions = await stripe.subscriptions.list({
        customer: customerId,
        status: "all",
        limit: 100,
      });
      if (subscriptions.has_more) {
        throw new Error("Subscription reconciliation exceeds safe bound");
      }
      for (const sub of subscriptions.data) {
        if (sub.livemode !== liveMode) throw new Error("Stripe mode mismatch");
        const item = sub.items.data.find((i) =>
          Object.values(prices).includes(i.price.id)
        );
        if (!item || sub.items.data.length !== 1 || item.quantity !== 1) {
          requireResult(
            await admin.from("billing_subscriptions").update({
              access_blocked: true,
              reconciled_at: new Date().toISOString(),
            }).eq("stripe_subscription_id", sub.id),
          );
          continue;
        }
        const old = requireResult(
          await admin.from("billing_subscriptions").select(
            "paid_until,access_blocked",
          ).eq("stripe_subscription_id", sub.id).maybeSingle(),
        );
        let paidUntil = old?.paid_until ?? null;
        let blocked = old?.access_blocked ?? false;
        const invoiceId = objectId(sub.latest_invoice);
        if (invoiceId) {
          const invoice = await stripe.invoices.retrieve(invoiceId);
          if (objectId(invoice.customer) !== customerId) {
            throw new Error("Invoice ownership mismatch");
          }
          if (invoice.status === "paid") {
            blocked = false;
            // Use the current subscription-item boundary only after an authoritative paid invoice.
            paidUntil = new Date(item.current_period_end * 1000).toISOString();
            const payments = await stripe.invoicePayments.list({
              invoice: invoice.id,
              limit: 100,
            });
            if (payments.has_more) {
              throw new Error(
                "Invoice payment reconciliation exceeds safe bound",
              );
            }
            for (const payment of payments.data) {
              if (payment.status !== "paid") continue;
              const piId = objectId(payment.payment.payment_intent);
              const directCharge = objectId(payment.payment.charge);
              const pi = piId
                ? await stripe.paymentIntents.retrieve(piId, {
                  expand: ["latest_charge"],
                })
                : null;
              const charge = pi?.latest_charge ??
                (directCharge
                  ? await stripe.charges.retrieve(directCharge)
                  : null);
              if (charge && typeof charge !== "string") {
                if (charge.refunded) blocked = true;
                if (charge.disputed) {
                  const disputes = await stripe.disputes.list({
                    charge: charge.id,
                    limit: 100,
                  });
                  if (
                    disputes.has_more ||
                    disputes.data.some((d) =>
                      d.status !== "won" && d.status !== "warning_closed"
                    )
                  ) blocked = true;
                }
              }
            }
          }
        }
        requireResult(
          await admin.from("billing_subscriptions").upsert({
            stripe_subscription_id: sub.id,
            user_id: mapping.user_id,
            stripe_price_id: item.price.id,
            interval: item.price.id === prices.year ? "year" : "month",
            status: sub.status,
            livemode: sub.livemode,
            paid_until: paidUntil,
            cancel_at_period_end: sub.cancel_at_period_end,
            access_blocked: blocked,
            reconciled_at: new Date().toISOString(),
          }),
        );
      }
    });
  }

  async function cancelCustomerBilling(
    stripe: Stripe | null,
    userId: string,
    afterCancel: () => Promise<void>,
  ) {
    return withBillingLock(`customer:${userId}`, async () => {
      const mapping = requireResult(
        await admin.from("billing_customers").select("stripe_customer_id").eq(
          "user_id",
          userId,
        ).maybeSingle(),
      );
      if (!mapping) {
        await afterCancel();
        return;
      }
      if (!stripe) throw new Error("Billing cancellation is unavailable");
      const sessions = await stripe.checkout.sessions.list({
        customer: mapping.stripe_customer_id,
        status: "open",
        limit: 100,
      });
      if (sessions.has_more || sessions.data.length > 2) {
        throw new Error("Too many pending checkouts");
      }
      for (const session of sessions.data) {
        if (session.mode === "subscription") {
          await stripe.checkout.sessions.expire(session.id);
        }
      }
      const subscriptions = await stripe.subscriptions.list({
        customer: mapping.stripe_customer_id,
        status: "all",
        limit: 100,
      });
      if (subscriptions.has_more || subscriptions.data.length > 2) {
        throw new Error("Too many subscriptions");
      }
      for (const sub of subscriptions.data) {
        if (
          !["canceled", "incomplete_expired"].includes(sub.status) &&
          sub.items.data.some((i) => Object.values(prices).includes(i.price.id))
        ) {
          await stripe.subscriptions.cancel(sub.id, {
            prorate: false,
            invoice_now: false,
          });
        }
      }
      requireResult(
        await admin.from("billing_checkout_attempts").delete().eq(
          "user_id",
          userId,
        ),
      );
      await afterCancel();
    });
  }

  return {
    withBillingLock,
    assertStripeAccount,
    reconcileCustomer,
    cancelCustomerBilling,
  };
}
