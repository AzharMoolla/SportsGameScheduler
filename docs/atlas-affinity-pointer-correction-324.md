# Affinity ledger pointer correction324

323found two aggregate-confidence pointers targeting evidence arrays while their aggregate confidence was null. Root set those two pointers to null. Per-source evidence/confidence, original paraphrases, eight stable IDs, source/QA hashes and seven-corroborated/one-held status remain unchanged.

322was not stored in the database before repair.323hashes retain their historical pre-correction meaning. This JSON records exact before/after hashes and byte counts plus a two-token inverse verified to reconstruct the original UTF8 bytes; no source-body copy. Fresh325mustverifythecorrectedledgerbeforearchive.

Zero source requests, DB changes, accepted edges or earned points; all activation gates remain false.
