# Caption fix46

Announcements now retain unfamiliar, narrower and broad plain-text sport names alongside league context. Familiar major-sport headers retain their existing presentation. League/game/title/venue fields, correction summaries, sample titles and roundup window labels share line/bidi-control sanitation while preserving local scripts, accents, emoji and ordinary joiners. Composers copy inputs rather than mutate them.

Bare `YYYY-MM-DD` values now remain civil dates across timezones and display Time TBD; direct clock formatting returns TBD. Missing/invalid civil dates do not become epoch or rollover dates. Roundup summary alt considers every selected event, including ninth/tenth monthly entries, within its internal budget. The caption body remains an eight-row preview.

Named **internal** budgets cap Instagram at2,000 Unicode code points and alt text at900. These are conservative project policies, not claims about platform maxima. Truncation preserves grapheme clusters and destination links; long Instagram roundups remove complete rows as needed.

Validation:12 pure focused tests pass, with the existing graphics test deliberately skipped; targeted ESLint passes. Five new regressions cover actual44 repros, bare-date civil days, field controls, long joined emoji, all ten monthly summary entries and immutable inputs. Replaying all88 baseline caption calls retains all11 research labels, respects the tested budgets and invents no confirmed clocks. A7,000-character synthetic headline now yields Instagram1,998/alt900 code points, with destination links intact.

Independent QA corrected the initial assumption that entries after the eighth body row were hidden from the poster. The CLI can select ten monthly events and render multiple pages; Buffer already uses per-page alt. The summary now considers the whole selection, and this patch leaves graphics, per-page accessibility and CLI behavior unchanged. No missing-page accessibility incident is claimed.

The44 baseline is frozen with original hashes/findings. The46 JSON records before/after hashes, exact commands and measured outputs. Only the two caption/marker modules, their focused test file and this receipt pair were changed. No Design helper/UI, posting API, media, source data, job or deployment was touched. Root release/live acceptance remains pending; P09 is not complete.
