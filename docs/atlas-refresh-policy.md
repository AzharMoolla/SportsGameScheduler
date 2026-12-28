# Offline Atlas refresh policy prototype

17 December 2026. O01–O04 policy/planner trial. Pure local code and synthetic tests: **no fetches, cron, persistent service, provider setting or database write**. The current live pipeline is unchanged.

## Inputs and decisions

`scripts/atlas/refresh-plan.mjs` consumes reviewed source records and remaining call budgets. Each source needs a stable ID, HTTP(S) URL without user credentials, permission=permitted, access=allowed, provider ID, nonnegative source remaining calls, reviewed minimum interval and volatility. Missing permission/access/policy/budget fails closed. A source's robots permission is not a redistribution license.

Source classes start with these planning intervals: high volatility 60 minutes; medium daily; low weekly; archive monthly (30 days). These defaults express expected change frequency, not source permission. The reviewed source minimum interval always limits them. An event within 48 hours can shorten a slower interval to six hours; within 14 days to daily. A known source change can shorten it to hourly, again respecting the source floor. Only genuine changed-source evidence may set the changed flag.

Success freshness uses lastObservedAt. LastAttemptAt is separate and never advances the observation. Failures have exponential retry backoff starting at 15 minutes and capped at 24 hours; source minimum interval and Retry-After can delay further. A failure rotates away from the current run instead of pinning the head of the queue.

Eligible rows receive a deterministic score from observed change, event proximity, overdue age and failure penalty. At the default run cap of four, one slot is reserved for a due long-tail source when quota permits. Remaining slots use priority order; underfilled reserved slots return to the general pool. For smaller caps, the minimum one-slot reservation is intentionally coarse and can occupy more than a quarter of a run. A future scheduler should use multi-run fairness state for one-slot budgets rather than claiming a strict per-run fraction.

## Duplicate and quota gates

URL normalization removes fragments, uses URL-parser host/default-port normalization and preserves path/query identity. It does not equate http/https, remove arbitrary parameters or assume redirects. Only eligible reviewed aliases enter the same fetch group. Source IDs are sorted first, so reordered inputs choose the same owner and preserve its validators/provider budget. Unknown or denied aliases do not donate rights to the fetch owner.

Every selected request consumes one run/day/host/provider/source slot. Missing host/provider budgets mean zero permission to schedule, not unlimited use. Caller-provided remaining budgets must already reflect the authoritative UTC-day ledger. The pure planner does not persist reservations, so calling it twice with the same stale budget input returns the same plan: a future executor must atomically reserve quotas and deduplicate exact fetch targets before execution.

Two-minute grace applies only when the resulting policy cadence is exactly 1,440 minutes and the reviewed source minimum interval is shorter than a day. The request interval never falls below the source minimum. A source explicitly limited to daily requests receives no early grace. Remaining daily calls still apply; weekly/hourly sources receive no grace.

## Conditional requests and observation truth

Only the selected source owner's ETag/Last-Modified values are emitted as conditional headers; no CR/LF values are forwarded. A future executor must confirm validators belong to this exact URL, handle redirects safely and process 304 only against the corresponding authorized cached representation.

The planner returns the previous observation unchanged and performs zero model calls or requests. Network/parse/empty-source failures may update attempts/errors only in a future execution ledger, never refresh the observed facts. A successful new representation must be parsed and validated before advancing observation or enqueueing material changes. A 200 response alone does not prove a correct schedule.

## Verification and scope

`node --test scripts/atlas/refresh-plan.node-test.mjs` covers long-tail reservation, URL alias deduplication, denied rights, retry backoff/rotation, source/host/provider/day quotas, daily-only jitter and conditional validators. The data source rights, provider quotas and source-specific change frequencies still need real measurements before a schedule is enabled.

O01–O04 definitions now have an offline prototype and reproducible synthetic cases. Production refresh acceptance, long-run starvation rates, source change-rate fitting and scheduler atomicity are separate work. This does not authorize activating unreviewed Atlas sources or increasing current live caps.

## Manual follow-ups for the dossier cohort

Use the organizer version and original event ID when an edition publishes a new match
grid, results book or corrected venue. Preserve each event's calendar precision and recheck
the published local start near competition day. For example, the [Goalball dossier](atlas-dossier-goalball.md)
has competition days inside a longer host interval, and the [SkiMo dossier](atlas-dossier-ski-mountaineering.md)
distinguishes the Open starts from World Cup starts.

Review a future viewing market when the publisher names a new local broadcaster, an exact
feed or a material access change. Check confirmed destinations and restrictions during the
final 48 hours where source terms permit. The [Netball](atlas-dossier-netball.md),
[Korfball](atlas-dossier-korfball.md) and [Dragon boat](atlas-dossier-dragon-boat-racing.md)
records separate organizer plans from local rights. An expired replay becomes expired without
a fresh query. A failed retrieval preserves the old evidence and schedules a review only when
a new source or changed access warrants it.

For completed events, use the official result edition or correction as a trigger and stop
querying past live rights. The [Chengdu bundle](atlas-world-games-chengdu-2025-bundle.json)
retains local match times, conflict notes and edition-level broadcast evidence without
monthly rechecking each country. Media and historical facts are reviewed when permission,
credit or the historical record changes. These comparisons are staged manual work.

## Recheck triggers from the January edition queue

Plan a refresh for the source and claim that can change. A catalogue in the broadcast chain establishes a locator, and a dated programme establishes an assignment. Record the territory, content type, programme clock and fixture clock independently. Keep the same source competition and fixture IDs when a title, arena, coverage tier or start changes.

| Evidence state | When to check again | What moves the record |
| --- | --- | --- |
| An organizer confirms dates but has not published the draw or venue | At the organizer’s stated release or several days before the earliest candidate date | Named fixture or session, venue name and time basis. The Indonesia Futsal Nation Cup stays on the edition window until the new federation publishes the draw. |
| Governing sources disagree on dates, status or venue | On the newer host circular, then before the earliest credible date | Confirm one competition ID and supersede only the stale claims. FIE keeps the Tbilisi leg on ID 140. Dhaka sepak takraw stays held for competition dates while national federation windows disagree. |
| Provider confirms season or edition coverage | At the programme-grid horizon. Retry once in the final 48 hours when permitted | Exact match or named session, country, service, programme time and known restrictions. Cricket South Africa’s Pro50 and Pro20 season locator shares one provider check but keeps distinct fixture IDs. |
| Current market programme confirmed | Once near start if the upstream can change. Recheck immediately after an organizer correction | A new feed, blackout, reschedule, cancellation or expiry. Preserve what viewers in other territories can see independently. |
| Completed edition with official results | When results, corrections or release rights are published | A result or corrected status, with historical visual and viewing claims cached until a relevant rights change. |

If a source publishes native fixture or venue IDs, retain those and the original ID namespace. Access, reuse permission, canonical alignment and publication approval remain separate gates. A broadcaster logo on a schedule, a season watch page or an older event replay cannot raise the precision of another claim. Search once per underlying publisher and fan out only the facts supported for each edition or territory. This batch policy establishes manual priorities while the shared planner still requires verified source permission and an authoritative request budget before adding new automation.
