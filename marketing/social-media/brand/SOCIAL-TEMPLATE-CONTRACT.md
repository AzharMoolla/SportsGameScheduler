# Social template design handoff

Owner requested templates from the Silbo Design Workshop to match its new site identity. Full brief sent to thread `01a27162-7b1c-7a23-b67f-7c52f9c14595` through the desktop thread-message tool, under explicit owner authorization. Await that kit before treating delivery-test graphics as final or activating public posting.

Design owns visual direction/assets. This launch chat owns deterministic data bindings, rendering integration, Buffer uploads, alt text, delivery reconciliation and factual acceptance. Coordinate shared-file edits; prefer a dedicated `design/social-templates` kit rather than concurrent edits to runtime files.

Required families: team/individual head-to-head; tournament/meeting/fight-card/race-weekend/multi-session; daily/weekly/monthly roundups (1,2,3–4,5–8,9+ with pagination); schedule/venue/opponent/viewing changes and cancellations/corrections; season release; community/custom league announcements.

Provide implementation-ready SVG/layout assets or a pure Node+Sharp renderer, tokens, licensed dependencies, slot schema, overflow/fallback rules and example contact sheet. Sizes: 1200×675,1080×1080,1080×1350; optional1080×1920. Include safe crop areas, long international names/diacritics, missing crests/portraits/opponents/venues, explicit unknown/date-only times, midnight/DST date changes and approved imagery only. No invented participants, broadcasters, results or inferred kickoff times. A tournament shell must not imply individual match coverage. No runtime LLM, paid renderer or always-on browser.

Existing integration: `scripts/media-bot/graphics.mjs`, `captions.mjs`, `roundups.mjs`, `cli.mjs`. Unpublished image drafts for both X and Bluesky passed in hosted run49193103825 and appeared in the correct Buffer channels with alt text and Silbo links. These prove delivery, not final styling acceptance. Both queues/sent counts remained zero.
