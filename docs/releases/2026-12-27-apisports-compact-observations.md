# December 27 API-Sports result observations

In a 150-event sample from the source-matching window, full event records
averaged 1,091 bytes as PostgreSQL JSON. Projecting only matching and result
columns averaged 438 bytes, about 60% less for those rows. These are
uncompressed sample sizes. Supabase billing totals also include other requests
and transport effects.

The source matcher keeps its existing public-fixture and canonical-identity
checks. New events use the existing insert payload. An update to a linked
fixture sends the event ID, status, observed time and any provider score.
The database checks observation order and applies the result fields to the
current row. This keeps unrelated event metadata and lets a certified final
take precedence over a later feed snapshot. An identical observation advances
freshness without creating a calendar revision through the existing check path.

The provider schedule, quotas and enabled competitions use their existing
configuration. After release, verify the next automatic API-Sports run and
compare the post-release daily egress series. [Supabase egress measurement](https://supabase.com/docs/guides/platform/manage-your-usage/egress)
