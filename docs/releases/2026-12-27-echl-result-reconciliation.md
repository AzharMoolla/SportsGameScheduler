# December 27 ECHL result correction

API-Sports game `hockey:429781` stayed live at 4–4 after four result checks.
The ECHL's certified game sheet records Tulsa Oilers 5–4 New Mexico Goatheads
after a shootout on December 20 at WeStreet Ice Center. The league summary
header shows the 4–4 tie before the shootout. Its box score and game sheet
include the winning shootout goal. [Certified ECHL game sheet](https://lscluster.hockeytech.com/game_reports/official-game-report.php?client_code=echl&game_id=25882)

The data migration matches the existing fixture by provider identity, league,
participants and start, then writes the official final, records the source and
status history, and closes its retry queue entry. It keeps the original
API-Sports observation and the fixture's existing ID and calendar time.
The importer already prevents a delayed live snapshot from reopening a final.

A rolled-back check against the production schema applied the migration twice.
It verified a single status-history change, the final score and its provenance,
the closed retry entry and the preserved API-Sports overtime observation.
