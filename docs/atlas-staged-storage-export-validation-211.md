# Staged storage exporter QA211

PASS: 10 existing focused test groups and 18 independent offline controls. Producer hashes and control names are in the JSON receipt. Tested path attacks, root marker rejection and documented nested/string limitations, malformed JSON strings and UTF-8, QA hash binding, exact byte-size boundary, SQL escape-literal roundtrip and unchanged content hash.

Two Node REPL attempts rejected cross-realm buffers; this native Node CLI run passed. No SQL/database/schema/RLS checks were performed. Generated SQL handles exact path+hash replay without updates; actual database replay is root verification. Semantic events and cross-path copies are outside this claim. Pending QA remains pending; byte pins do not confer acceptance or source permission. Root flags form a narrow boundary, not comprehensive DLP. Estimated size2, earned0; no imports or publication.
