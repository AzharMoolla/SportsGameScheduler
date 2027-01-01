# Atlas delivery and usage budget

## Where each kind of data lives

| Material | Home | Publishing and retention |
| --- | --- | --- |
| Fixtures, participants, venues, canonical identities and market rights | Supabase Postgres | Upsert by provider identity, then join to the canonical edition or fixture. Keep only searchable facts, rights scope, source references and content digests in the hot path. |
| Public schedule, sport coverage and viewing reads | Silbo Worker cache | Share public responses across sessions. Freshness windows are 5 minutes for schedules and 15 minutes for sport coverage. Use 60 minutes for public viewing directory records and competition reference data. |
| Draft profiles, rights review and editorial provenance | Existing private research archive and tracker | Verify before publication. Reuse one sport profile and edition record across guides, schedule views, country lookups and social. |
| Large owned artwork and permitted source snapshots | Private Cloudflare R2 bucket `silbo-atlas-archive` | Use content-addressed objects and keep provenance, rights and release status in the existing source record. Public imports and media require explicit rights review. |
| Release-approved, build-sized artwork and sport pages | Existing Cloudflare static assets and the site Worker | Ship optimized renditions with versioned filenames and crawlable text. Keep source art, working images and source PDFs out of the site build. |
| Notification preferences, league membership, delivery and audit receipts | Supabase with existing protected jobs and access controls | Keep delivery keyed to the recipient and canonical event. Check the latest authoritative revision and deduplicate across follows. Keep email, push subscriptions and sharing tokens outside public URLs and caches. |
| Encrypted recovery archives | Existing independent recovery bucket and job | Review archive age and recovery receipts separately from the Atlas archive. |

## Enrol a source once and refresh what can change

1. Reuse an existing source URL or endpoint when it covers several competitions or countries. Record organizer, endpoint, timezone, event identity, format, rights, freshness, last successful check and next due time. Put rights regions and dated exceptions under the same verified offer.
2. Run the existing dry-run path on a small fixture set. Merge revisions into the same fixture, keep estimated or date-only times explicit, and compare cross-source duplicates before publication. Use conditional requests or source cursors where supported and change hashes to avoid rewriting identical data.
3. Use the existing budgets and timing tiers in [Operations](OPERATIONS.md#the-rules). Increase checks for near-term schedule changes, check viewing offers ahead of the event or an announced rights change, and slow down distant calendars, evergreen rules and historical series. Sample failed and changing sources before expanding a batch. Finalized events leave the live queue after reconciliation.
4. Publish sourced niche guides and schedule pages when their reviews clear. Keep the sport identity, schedule, local viewing evidence, beginner guide, and approved artwork linked. A date or source change updates the affected evidence before a new page or post is built.
5. Keep public browsing demand separate from source demand. Reading a popular page should hit the public cache. It should never cause a new request to an organizer, trigger a notification, or reschedule a provider check.

## R2 archive pilot

The bucket uses Standard storage and private access. The recovery bucket serves a separate purpose. Archive paths take the form `art/silbo-3d-source/<sha256>/<filename>`. New permitted source evidence can go under `sources/<source-id>/<sha256>/<filename>`; record the digest and retrieval date on the existing receipt. Archive first, hash-check a retrieval, then point the source record at the verified object. Version IDs prevent accidental replacement. Schedule lifecycle deletions only after the source-specific retention requirement and the last reference have been reviewed.

To archive a cleared file from the project checkout, calculate SHA-256, use the corresponding object path above, and attach the correct content type. Keep the bucket private.

```powershell
$hash = (Get-FileHash -LiteralPath $assetPath -Algorithm SHA256).Hash.ToLowerInvariant()
$key = "silbo-atlas-archive/art/$collection/$hash/$([IO.Path]::GetFileName($assetPath))"
npx wrangler r2 object put $key --file $assetPath --content-type $mimeType --remote
npx wrangler r2 object get $key --file $verificationCopy --remote
Get-FileHash -LiteralPath $verificationCopy -Algorithm SHA256
```

Compare that hash with the source before writing down the receipt or moving any local working copy.

The initial six repository-owned files were each uploaded and retrieved with equal SHA-256 checksums. They total 9,405,312 bytes and already lived outside Supabase Storage.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| sport-american-football-alpha-v1.png | 1388832 | `113911b5c09c033ae7f9ba5ad61bedb53c87eb51f4e3fb23dc32c993d6f1d773` |
| sport-american-football-source-v1.png | 1819001 | `19f9bbd533f487bb8161048eb7980dd9c6f7615953496a8cf6e6b836c9df77a2` |
| sport-basketball-hoop-alpha-v1.png | 1167843 | `ad30c327df6557a0714719a96e04cd4765b5cf04cea6d3a5d4d1821f85ea650a` |
| sport-basketball-hoop-source-v1.png | 1597644 | `8a376d9350dbebf5e549c20f434882384341ccd98afb36dc0e641fd9e936122a` |
| sport-soccer-ball-alpha-v1.png | 1524041 | `6c05eeebe7e15d3c7ed9b3e9040c109c4197dde76404a0435d4cc040cc2802b3` |
| sport-soccer-ball-source-v1.png | 1907951 | `afe0842725b83758904a86ff3aa1e0b3a72aabcd24af234a929ffc37ed950e16` |

## Large public schedule snapshots

The general public cache passed a live controlled test on January 1 UTC. Snooker fixtures, sport coverage and the viewing directory each had one origin miss followed by five edge hits with identical bodies. Across the three routes, 15 of 18 requests stayed off Supabase and the avoided uncompressed payloads totalled 122,085 bytes. This is a short, warm-cache probe.

The January 1 log baseline also found 497 origin reads in 24 hours for the 1,000-row activity-board query alone. These were Cloudflare-origin reads for the grouped schedule cards that feed the home page, sport selector and ticker. Each page read returned a differently sized result. Those logs lacked usable response sizes.

The private `silbo-public-schedule-cache` R2 bucket serves these public activity-board pages when an edge location is cold. Each 15-minute slot has three possible public, 1,000-fixture pages up to 1 MiB per page. Four rolling slots cap storage at 12 object keys. Cache misses fetch the same public fixture projection through the existing publishable role. The Worker can serve the database result during an R2 failure. The browser discards partial snapshot pages before retrying with the original query. Since fixtures can change between page fills, this feed is for discovery and the ticker. Email/push delivery, user follows, private leagues and live event detail do not use these snapshots.

At full traffic through one new snapshot per slot per page, the new path makes at most 288 planned origin page reads in a 24-hour day, with extra misses possible when locations race to fill an empty slot, when storage fails, or when a page exceeds its size limit. That is a design estimate; count origin reads after deployment to establish actual savings. R2 request costs are separate from the Supabase usage meter, and all R2 buckets on the account share its plan allowances.

The two nonempty pages verified on production on January 1 held 1,817 fixtures and 452,748 uncompressed bytes. Their private R2 downloads had the same SHA-256 checksums as the live responses. At 23:43 UTC, after five-minute edge expiry, both pages returned R2-HIT with the original checksums. Those two edge misses needed no Supabase request.

## Database space and alert budgets

The read-only PostgreSQL snapshot on January 1 measured 239.9 MB for the database. The largest relations including indexes were provider observations at 76.7 MB, events at 56.7 MB and event participants at 28.0 MB. Provider observations older than 45 days accounted for about 18.5 MB in stored raw payload values. That is a candidate inventory for a future archival review, rather than a measured disk saving. Keep payloads needed by active reconciliation, rights terms or retention rules available to the jobs that use them. Review source permissions, dependent queries and a complete restore before retiring any Postgres copy.

As artwork grows, store reference and production masters by digest in R2, with the set of published renditions and rights attached to the asset record. A thousand 3–8 MB masters would occupy about 3–8 GB before additional variants and retained revisions. Keep tabular rights and searchable schedule details in Postgres.

Monitor accepted email sends, reschedule/cancellation corrections and duplicate delivery attempts separately from fixture reads. Preserve push and calendar options and batch deliveries with the existing receipt rules. Review email-provider usage when normal volume approaches its daily or monthly limits. New delivery infrastructure needs a comparison against the current Resend delivery and bounce handling. [Resend pricing](https://resend.com/pricing)

## Measure the spend before changing the plan

- Use the organization usage meter for actual uncached egress and log ingestion. Record time, billing-cycle counter and status. Usage can lag. Use at least two matched daily windows for the first production comparison, then compare normal daily burn over a full week. At 30 days, the Free limits imply about 167 MB/day uncached egress and 33 MB/day of log ingestion, before reserve. Treat a seven-day projection above 80% as a prompt to identify the driver while there is room to act.
- Use the Worker’s `X-Silbo-Data-Cache` header to prove repeat public reads are served at the edge. Compare test requests, origin misses and response sizes. Cloudflare’s cache is per data centre. A warmed test in one location measures that route and workload.
- Use Supabase request counts by route and aggregate source receipts to explain a change. The January 1 24-hour sample recorded 3,125 time-filtered event requests and 113 public sport coverage RPCs. Most edge rows omitted response length. Report these as request counts and use the billing meter for byte savings.
- Track outstanding confirmed fixtures, stale feeds, exact local viewing joins, deduplicated alert delivery, R2 archive byte counts, and publishable profile counts independently. A cache deployment does not reset billing-cycle counters. The initial R2 pilot avoids widening future Postgres or Supabase Storage usage; it saves zero historical Supabase bytes because those files were outside Supabase.
- Verify the current quota and billing-cycle status before increasing any live source budget. Price and approve an upgrade if normal usage still exceeds Free on a fresh cycle or a restriction threatens live service. [Supabase usage meter](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/)
