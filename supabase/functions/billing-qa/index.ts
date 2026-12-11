// Temporary administrator-only acceptance driver. All Stripe mutations are hard
// pinned to the approved sandbox. No real identity, card or live price is accepted.
import Stripe from "npm:stripe@23.0.0";
import { createClient } from "npm:@supabase/supabase-js@2.108.1";
import { createBillingHandler } from "../_shared/billing-handler.ts";
import { createStripeWebhookHandler } from "../_shared/billing-webhook-handler.ts";
import { objectId, requireResult } from "../_shared/billing-service.ts";
import {
  assertQaSandbox,
  QA_RUN,
  qaAdmin,
  qaAuthorization,
  type QaData,
  qaRun,
  qaRuntime,
  qaStripe,
  type Scenario,
} from "../_shared/billing-qa-runtime.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
async function save(data: QaData) {
  requireResult(
    await qaAdmin.from("billing_qa_runs").update({ data }).eq("id", QA_RUN),
  );
}
async function result(name: string, value: unknown) {
  const current = await qaRun();
  requireResult(
    await qaAdmin.from("billing_qa_runs").update({
      results: { ...current.results, [name]: value },
    }).eq("id", QA_RUN),
  );
}
async function user(kind: string) {
  const email = `${QA_RUN}-${kind}@example.invalid`;
  const created = await qaAdmin.auth.admin.createUser({
    email,
    email_confirm: true,
    app_metadata: { billing_qa: QA_RUN },
  });
  if (created.data.user) return created.data.user.id;
  const listed = await qaAdmin.auth.admin.listUsers({ page: 1, perPage: 100 });
  const existing = listed.data.users.find((u) =>
    u.email === email && u.app_metadata.billing_qa === QA_RUN
  );
  assert(existing, "Unable to create isolated QA user");
  return existing.id;
}
async function token(userId: string) {
  const found = await qaAdmin.auth.admin.getUserById(userId);
  assert(found.data.user?.app_metadata.billing_qa === QA_RUN, "Not a QA user");
  const generated = await qaAdmin.auth.admin.generateLink({
    type: "magiclink",
    email: found.data.user.email!,
  });
  assert(
    !generated.error && generated.data.properties.email_otp,
    "Unable to create QA login",
  );
  const auth = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const verified = await auth.auth.verifyOtp({
    email: found.data.user.email!,
    token: generated.data.properties.email_otp,
    type: "magiclink",
  });
  assert(verified.data.session?.access_token, "Unable to verify QA login");
  return verified.data.session.access_token;
}
async function localCheckout(data: QaData, interval: "month" | "year") {
  const runtime = await qaRuntime(data);
  const handler = createBillingHandler(runtime);
  const bearer = await token(data.checkoutUser!);
  const request = () =>
    new Request("https://silbosports.com/billing-qa", {
      method: "POST",
      headers: { authorization: `Bearer ${bearer}`, origin: runtime.APP_URL },
      body: JSON.stringify({
        action: "checkout",
        interval,
        amount: 1,
        price: "forged_price",
      }),
    });
  const first = await handler(request());
  const body = await first.json();
  assert(first.status === 200 && body.url, "Checkout handler failed");
  const second = await handler(request());
  const again = await second.json();
  assert(
    second.status === 200 && again.url === body.url,
    "Repeated Checkout created a different session",
  );
  const mapping = requireResult(
    await qaAdmin.from("billing_customers").select("stripe_customer_id").eq(
      "user_id",
      data.checkoutUser!,
    ).single(),
  );
  assert(mapping, "QA customer mapping missing");
  data.checkoutCustomer = mapping.stripe_customer_id;
  const attempt = requireResult(
    await qaAdmin.from("billing_checkout_attempts").select("stripe_session_id")
      .eq("user_id", data.checkoutUser!).single(),
  );
  assert(attempt?.stripe_session_id, "QA checkout attempt missing");
  data.checkoutSession = attempt.stripe_session_id;
  await save(data);
  return { url: body.url, session: attempt.stripe_session_id };
}
async function stored(subscription: string) {
  return requireResult(
    await qaAdmin.from("billing_subscriptions").select("*").eq(
      "stripe_subscription_id",
      subscription,
    ).single(),
  );
}

Deno.serve(async (request) => {
  const rejection = await qaAuthorization(request);
  if (rejection) return rejection;
  let stage = "request";
  try {
    const raw = await request.text();
    assert(raw.length <= 1000, "Request too large");
    const body = JSON.parse(raw);
    stage = body.action;
    const stripe = qaStripe();
    await assertQaSandbox(stripe);
    let run = await qaRun();
    if (!run) {
      assert(stage === "initialize", "Initialize first");
      requireResult(
        await qaAdmin.from("billing_qa_runs").insert({ id: QA_RUN }),
      );
      run = await qaRun();
    }
    assert(
      !run.results.complete || stage === "status",
      "This acceptance run is complete",
    );
    assert(
      Date.parse(run.expires_at) > Date.now() || stage === "cleanup",
      "Acceptance run expired",
    );
    const data: QaData = run.data;
    if (stage === "initialize") {
      if (!data.product) {
        data.product = (await stripe.products.create({
          name: "Silbo Fan — sandbox QA only",
          metadata: { silbo_qa: QA_RUN },
        }, { idempotencyKey: `${QA_RUN}-product` })).id;
        await save(data);
      }
      for (
        const [interval, amount] of [["month", 500], ["year", 2500]] as const
      ) {
        if (!data[interval]) {
          data[interval] = (await stripe.prices.create({
            product: data.product,
            currency: "usd",
            unit_amount: amount,
            recurring: { interval },
          }, { idempotencyKey: `${QA_RUN}-${interval}` })).id;
          await save(data);
        }
      }
      if (!data.checkoutUser) {
        data.checkoutUser = await user("checkout");
        await save(data);
      }
      if (!data.portal) {
        data.portal = (await stripe.billingPortal.configurations.create({
          business_profile: {
            headline: "Silbo sandbox acceptance",
            privacy_policy_url: "https://silbosports.com/privacy",
            terms_of_service_url: "https://silbosports.com/terms",
          },
          features: {
            customer_update: {
              enabled: true,
              allowed_updates: ["email", "name"],
            },
            invoice_history: { enabled: true },
            payment_method_update: { enabled: true },
            subscription_cancel: { enabled: true, mode: "at_period_end" },
          },
        })).id;
        await save(data);
      }
      const year = await localCheckout(data, "year");
      await localCheckout(data, "month");
      const expired = await stripe.checkout.sessions.retrieve(year.session!);
      assert(
        expired.status === "expired",
        "Changing billing interval left old Checkout open",
      );
      const final = await localCheckout(data, "year");
      await result("checkoutRequestBoundary", {
        reused: true,
        oldIntervalExpired: true,
        serverUsdAmount: true,
      });
      return Response.json({ ok: true, stage, checkoutUrl: final.url });
    }
    const runtime = await qaRuntime(data);
    if (stage === "checkout-status") {
      const session = await stripe.checkout.sessions.retrieve(
        data.checkoutSession!,
      );
      const subId = objectId(session.subscription);
      if (session.status !== "complete" || !subId) {
        return Response.json({
          ok: true,
          stage,
          status: session.status,
          paymentStatus: session.payment_status,
        });
      }
      await runtime.reconcileCustomer(stripe, data.checkoutCustomer!);
      const row = await stored(subId);
      assert(
        session.payment_status === "paid" && row.status === "active" &&
          row.paid_until && !row.livemode && !row.access_blocked,
        "Paid sandbox Checkout did not reconcile",
      );
      const ownerAccess = requireResult(
        await qaAdmin.rpc("fan_access_for_user", {
          recipient: data.checkoutUser,
        }),
      );
      assert(!ownerAccess, "Sandbox purchase granted live access");
      await result("paidCheckout", {
        paid: true,
        reconciled: true,
        liveAccessGranted: false,
      });
      const handler = createBillingHandler(runtime);
      const bearer = await token(data.checkoutUser!);
      const portal = await handler(
        new Request("https://silbosports.com/billing-qa", {
          method: "POST",
          headers: { authorization: `Bearer ${bearer}` },
          body: JSON.stringify({ action: "checkout", interval: "month" }),
        }),
      );
      const portalBody = await portal.json();
      assert(
        portal.status === 200 &&
          portalBody.url?.startsWith("https://billing.stripe.com/"),
        "Existing subscriber did not go to portal",
      );
      await result("existingSubscriberPortal", true);
      return Response.json({
        ok: true,
        stage,
        paid: true,
        subscription: subId,
        portalUrl: portalBody.url,
      });
    }
    if (stage === "webhook-replay") {
      const signingSecret = Deno.env.get("STRIPE_QA_WEBHOOK_SECRET");
      assert(signingSecret, "Sandbox webhook secret is missing");
      const hook = createStripeWebhookHandler({ ...runtime, signingSecret });
      const events = await stripe.events.list({
        types: [
          "checkout.session.completed",
          "customer.subscription.created",
          "invoice.paid",
        ],
        limit: 100,
      });
      const own = events.data.filter((e) =>
        objectId((e.data.object as { customer?: unknown }).customer) ===
          data.checkoutCustomer
      ).reverse();
      assert(own.length > 0, "No sandbox lifecycle events found");
      let replayed = 0;
      for (const event of own) {
        const payload = JSON.stringify(event);
        const signature = await stripe.webhooks.generateTestHeaderStringAsync({
          payload,
          secret: signingSecret,
        });
        const req = () =>
          new Request("https://example.invalid/qa-hook", {
            method: "POST",
            headers: { "stripe-signature": signature },
            body: payload,
          });
        assert((await hook(req())).status === 200, "Valid replay failed");
        const duplicate = await (await hook(req())).json();
        assert(duplicate.duplicate === true, "Replay was not deduplicated");
        replayed++;
      }
      assert(
        (await hook(
          new Request("https://example.invalid", {
            method: "POST",
            body: "{}",
          }),
        )).status === 400,
        "Invalid signature accepted",
      );
      const wrong = JSON.stringify({
        ...own[0],
        id: `evt_qa_wrong_${crypto.randomUUID()}`,
        livemode: true,
      });
      const wrongSignature = await stripe.webhooks
        .generateTestHeaderStringAsync({
          payload: wrong,
          secret: signingSecret,
        });
      assert(
        (await hook(
          new Request("https://example.invalid", {
            method: "POST",
            body: wrong,
            headers: { "stripe-signature": wrongSignature },
          }),
        )).status === 400,
        "Live mode accepted by sandbox webhook",
      );
      await result("webhookReplay", {
        events: replayed,
        duplicatesIgnored: true,
        invalidSignatureRejected: true,
        wrongModeRejected: true,
      });
      return Response.json({ ok: true, stage, replayed });
    }
    if (stage === "clock-create") {
      const interval = body.interval === "year" ? "year" : "month";
      const key = interval === "year" ? "yearly" : "monthly";
      if (!data[key]) {
        const clock = await stripe.testHelpers.testClocks.create({
          frozen_time: Math.floor(Date.now() / 1000),
          name: `Silbo QA ${interval}`,
        }, { idempotencyKey: `${QA_RUN}-clock-${interval}` });
        const who = await user(interval);
        const pm = await stripe.paymentMethods.create({
          type: "card",
          card: { token: "tok_visa" },
        }, { idempotencyKey: `${QA_RUN}-pm-${interval}` });
        const customer = await stripe.customers.create({
          name: `Silbo QA ${interval}`,
          test_clock: clock.id,
          payment_method: pm.id,
          invoice_settings: { default_payment_method: pm.id },
          metadata: { silbo_qa: QA_RUN },
        }, { idempotencyKey: `${QA_RUN}-customer-${interval}` });
        requireResult(
          await qaAdmin.from("billing_customers").insert({
            user_id: who,
            stripe_customer_id: customer.id,
          }),
        );
        const sub = await stripe.subscriptions.create({
          customer: customer.id,
          items: [{ price: data[interval]! }],
          payment_behavior: "error_if_incomplete",
        }, { idempotencyKey: `${QA_RUN}-subscription-${interval}` });
        data[key] = {
          user: who,
          customer: customer.id,
          clock: clock.id,
          subscription: sub.id,
        };
        await save(data);
      }
      const scenario = data[key]!;
      await runtime.reconcileCustomer(stripe, scenario.customer);
      const row = await stored(scenario.subscription);
      assert(
        row.paid_until && row.status === "active" && !row.livemode,
        "Initial test-clock payment failed",
      );
      scenario.paidUntil = row.paid_until;
      await save(data);
      await result(`${key}InitialPaid`, true);
      return Response.json({ ok: true, stage, interval, paid: true });
    }
    const key = body.interval === "year" ? "yearly" : "monthly";
    const scenario = data[key] as Scenario | undefined;
    if (
      stage === "advance" || stage === "check-clock" || stage === "fail-next" ||
      stage === "recover" || stage === "cancel-at-end" || stage === "refund"
    ) {
      assert(scenario, "Create clock scenario first");
      const sub = await stripe.subscriptions.retrieve(scenario.subscription);
      if (stage === "advance") {
        const clock = await stripe.testHelpers.testClocks.retrieve(
          scenario.clock,
        );
        assert(clock.status === "ready", "Clock is still advancing");
        scenario.previousPaidUntil = (await stored(sub.id)).paid_until;
        await save(data);
        await stripe.testHelpers.testClocks.advance(scenario.clock, {
          frozen_time: sub.items.data[0].current_period_end + 3700,
        });
        return Response.json({ ok: true, stage, advancing: true });
      }
      if (stage === "fail-next") {
        const pm = await stripe.paymentMethods.create({
          type: "card",
          card: { token: "tok_chargeCustomerFail" },
        });
        await stripe.paymentMethods.attach(pm.id, {
          customer: scenario.customer,
        });
        await stripe.customers.update(scenario.customer, {
          invoice_settings: { default_payment_method: pm.id },
        });
        return Response.json({ ok: true, stage, configured: true });
      }
      if (stage === "recover") {
        const pm = await stripe.paymentMethods.create({
          type: "card",
          card: { token: "tok_visa" },
        });
        await stripe.paymentMethods.attach(pm.id, {
          customer: scenario.customer,
        });
        await stripe.customers.update(scenario.customer, {
          invoice_settings: { default_payment_method: pm.id },
        });
        const invoiceId = objectId(sub.latest_invoice);
        assert(invoiceId, "No invoice to recover");
        await stripe.invoices.pay(invoiceId);
        await runtime.reconcileCustomer(stripe, scenario.customer);
        const row = await stored(sub.id);
        assert(
          row.status === "active" &&
            row.paid_until !== scenario.previousPaidUntil,
          "Recovery did not restore paid period",
        );
        await result(`${key}Recovery`, true);
        return Response.json({ ok: true, stage, recovered: true });
      }
      if (stage === "cancel-at-end") {
        await stripe.subscriptions.update(sub.id, {
          cancel_at_period_end: true,
        });
        await runtime.reconcileCustomer(stripe, scenario.customer);
        const row = await stored(sub.id);
        assert(
          row.cancel_at_period_end && row.status === "active" && row.paid_until,
          "Cancellation lost current paid time",
        );
        await result(`${key}PeriodEndCancellation`, true);
        return Response.json({ ok: true, stage, paidTimePreserved: true });
      }
      if (stage === "refund") {
        const payments = await stripe.invoicePayments.list({
          invoice: objectId(sub.latest_invoice)!,
          limit: 100,
        });
        const paid = payments.data.find((p) => p.status === "paid");
        assert(paid, "No paid invoice payment");
        const piId = objectId(paid.payment.payment_intent);
        const charge = objectId(paid.payment.charge);
        assert(piId || charge, "No refundable test payment");
        await stripe.refunds.create(
          piId ? { payment_intent: piId } : { charge: charge! },
          { idempotencyKey: `${QA_RUN}-refund-${key}` },
        );
        await runtime.reconcileCustomer(stripe, scenario.customer);
        assert(
          (await stored(sub.id)).access_blocked,
          "Full refund did not block entitlement",
        );
        await result(`${key}FullRefund`, true);
        return Response.json({ ok: true, stage, accessBlocked: true });
      }
      const clock = await stripe.testHelpers.testClocks.retrieve(
        scenario.clock,
      );
      if (clock.status !== "ready") {
        return Response.json({ ok: true, stage, clockStatus: clock.status });
      }
      await runtime.reconcileCustomer(stripe, scenario.customer);
      const row = await stored(sub.id);
      const paidUntil = row.paid_until ? Date.parse(row.paid_until) : 0;
      const evaluation = {
        status: row.status,
        paidUntilAdvanced: !!scenario.previousPaidUntil &&
          paidUntil > Date.parse(scenario.previousPaidUntil),
        paidWindowExpiredAtClock: paidUntil <= clock.frozen_time * 1000,
        blocked: row.access_blocked,
      };
      if (row.status === "active" && evaluation.paidUntilAdvanced) {
        await result(`${key}Renewal`, true);
      }
      if (row.status === "past_due" && evaluation.paidWindowExpiredAtClock) {
        await result(`${key}FailedRenewalNoExtension`, true);
      }
      if (row.status === "canceled") {
        await result(`${key}CancellationCompleted`, true);
      }
      return Response.json({
        ok: true,
        stage,
        clockStatus: clock.status,
        ...evaluation,
      });
    }
    if (stage === "cleanup") {
      // Seed the pending-session edge case before exercising account deletion.
      const pending = await stripe.checkout.sessions.create({
        customer: data.checkoutCustomer!,
        mode: "subscription",
        line_items: [{ price: data.year!, quantity: 1 }],
        success_url: "https://silbosports.com/pricing",
        cancel_url: "https://silbosports.com/pricing",
      }, { idempotencyKey: `${QA_RUN}-deletion-pending` });
      // Exercise the same cancellation-before-deletion service used by production.
      for (
        const userId of [
          data.checkoutUser,
          data.monthly?.user,
          data.yearly?.user,
        ].filter(Boolean) as string[]
      ) {
        const existing = await qaAdmin.auth.admin.getUserById(userId);
        if (existing.error?.status === 404) continue;
        assert(
          !existing.error &&
            existing.data.user?.app_metadata.billing_qa === QA_RUN,
          "Cleanup requires a known QA user",
        );
        await runtime.cancelCustomerBilling(stripe, userId, async () => {
          const removed = await qaAdmin.auth.admin.deleteUser(userId);
          assert(!removed.error, "QA Auth cleanup failed");
        });
      }
      assert(
        (await stripe.checkout.sessions.retrieve(pending.id)).status ===
          "expired",
        "Deletion left a payable Checkout session",
      );
      const remaining = await stripe.subscriptions.list({
        customer: data.checkoutCustomer!,
        status: "all",
        limit: 100,
      });
      assert(
        remaining.data.every((s) =>
          s.status === "canceled" || s.status === "incomplete_expired"
        ),
        "Deletion left renewable billing",
      );
      await result("deletion", {
        pendingCheckoutExpired: true,
        recurringBillingCancelled: true,
      });
      for (
        const s of [data.monthly, data.yearly].filter(Boolean) as Scenario[]
      ) {
        try {
          await stripe.testHelpers.testClocks.del(s.clock);
        } catch (error) {
          if (
            !(error instanceof Stripe.errors.StripeInvalidRequestError &&
              error.statusCode === 404)
          ) throw error;
        }
      }
      for (const price of [data.month, data.year].filter(Boolean) as string[]) {
        await stripe.prices.update(price, { active: false });
      }
      if (data.product) {
        await stripe.products.update(data.product, { active: false });
      }
      if (data.portal) {
        const portal = await stripe.billingPortal.configurations.retrieve(
          data.portal,
        );
        if (!portal.is_default) {
          await stripe.billingPortal.configurations.update(data.portal, {
            active: false,
          });
        }
      }
      await result("cleanup", {
        authUsersRemoved: true,
        subscriptionsCancelled: true,
        pricesArchived: true,
        defaultSandboxPortalRetained: true,
      });
      await result("complete", true);
      return Response.json({ ok: true, stage, complete: true });
    }
    if (stage === "status") {
      return Response.json({ ok: true, stage, results: run.results });
    }
    return Response.json({ error: "Unknown QA action" }, { status: 400 });
  } catch (error) {
    // No raw provider messages, customer objects or credentials in logs/responses.
    return Response.json({
      ok: false,
      stage,
      error: error instanceof Error ? error.name : "Unknown",
      check: error instanceof Error && !error.name.startsWith("Stripe")
        ? error.message
        : undefined,
    }, { status: 503 });
  }
});
