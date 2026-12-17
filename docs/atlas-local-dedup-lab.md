# Atlas local PostgreSQL deduplication lab

17 December 2026. **Eight synthetic transaction checks passed in isolated PostgreSQL 17.12; the disposable container was removed. This does not prove that the existing Silbo ingester is safe and does not complete E05 live calendars.** No production connection, migration or imported user data was used.

The harness is [local-dedup-lab.mjs](../scripts/atlas/local-dedup-lab.mjs); the receipt is [atlas-local-dedup-lab.json](data/atlas-local-dedup-lab.json). SQL and synthetic identifiers are visible in the harness. It uses built-in Node modules and Docker argument arrays with `shell:false`; no dependencies, credentials, provider requests or SQL from external inputs.

## Isolation verified

Inspected the existing `postgres:17-alpine` image before launch, with no image pull. Exact image ID/digest:

```text
sha256:69bacad2d537e24ac7f3e54cf875c3f0c2e8a985a40db3f63d27ab777748cd67
```

Docker's actual container inspection confirmed network `none`, empty port bindings, no bind mounts or persistent volumes, 256 MiB memory, one CPU, 96 PID limit and automatic removal. PGDATA used a 128 MiB tmpfs; the Unix socket directory used an 8 MiB tmpfs. PostgreSQL listened only on its internal Unix socket. Trust authentication was confined to this disposable network-disabled lab. Existing containers were not inspected for data or modified.

Successful run: 08:06:17–08:06:45 UTC, approximately 28 seconds including container setup and teardown. This is a small local experiment, not a production throughput estimate. An earlier attempt exposed a JavaScript replacement-string quoting bug before concurrency checks; it was corrected. The receipt preserves that failed attempt and successful cleanup rather than hiding it. A later cleanup fallback was added for future runs; the recorded successful run needed only normal stop/removal.

## Model under test

Three synthetic tables implement a reviewed identity registry, canonical events and external mappings. A human-preassigned identity key maps to a canonical UUID only when review state is approved. The key is independent of mutable date, display name, source provider and fuzzy label matching. Eight registry keys include one pending identity and one deliberate mapping-collision candidate.

`canonical_event.id` is a primary key, its reviewed identity key is unique, and `(provider, external_uid)` is the external-mapping primary key. Each import runs in an explicit transaction. A provider UID already mapped to another canonical UUID raises `canonical_mapping_collision`; candidate writes in that transaction roll back. Repeat imports use database constraints rather than a read-then-insert check. No automatic identity discovery is demonstrated.

## Observed outcomes

| Check | Result |
|---|---|
| Same provider and UID repeated | Same canonical UUID; no new event |
| Six parallel `docker exec psql` clients, same provider/UID | Six distinct backend PIDs and transaction IDs; one event, one mapping |
| Two additional providers concurrently use their own UID | Both attach to the explicitly reviewed UUID; still one event, three mappings |
| Reschedule | Source date changes from 1 January to 5 January 2027; UUID preserved |
| Cancellation | Existing row becomes cancelled; UUID and revised date preserved |
| Conflicting canonical mapping | SQL raises collision; new candidate event absent after rollback; original mapping preserved |
| Missing key, pending key, absent reviewed key, missing external UID | Four holds; event/mapping counts unchanged |
| Two reviewed doubleheader games plus edition parent and indoor/outdoor children | Five distinct additional event UUIDs; both ruleset children retain their parent UUID |

Final synthetic counts: **six canonical events, eight external mappings, eight identity registry rows**. The pending and collision candidate registry entries did not become events. The receipt records client PIDs/transaction IDs, intermediate counts, hold reasons and resulting identities. Parallel clients were launched together using `Promise.all`; short sleeps increased overlap opportunity. No synchronized server-start barrier or sustained load test was performed.

The doubleheader and ruleset records share the synthetic date. Their distinct reviewed keys prevent accidental collapsing based on date or event-family labels. This does not prove a system can discover those distinctions from real provider content.

## Cleanup and limits

The harness stops only its unique `atlas-dedup-lab-*` container in `finally`, checks that container inspection fails after removal, and has a targeted force-removal fallback for future stop failures. Both recorded attempts confirmed cleanup. No host data directory was mounted, and the tmpfs database is gone.

This lab omits stale source-revision ordering, provider precedence, transaction retries/deadlock recovery, authorization/RLS, provider UID reuse across editions, real alias review and event-source completeness. A stale provider could overwrite a newer date/status in this deliberately simplified function; a production design needs an explicit revision/authority policy. It also does not convert unknown local clocks to UTC or establish exactly-once delivery across systems.

Before any production proposal, compare the actual ingester/schema against the reviewed-identity and collision invariants, add source-revision policy, inspect current duplicates and run equivalent tests against the proposed migration in an isolated environment. This receipt authorizes no migration or production update.

To deliberately repeat the disposable experiment from repo root, using the same already-local image:

```powershell
node scripts/atlas/local-dedup-lab.mjs
```

Re-running creates another isolated database and records previous attempts. It never pulls an image or connects to a configured application database.
