-- Existing full-schema backups use this dedicated read-only BYPASSRLS role.
-- Keep application clients blocked; restore only the research-table read grant.
grant select on table private.atlas_research_documents to silbo_backup_reader;
