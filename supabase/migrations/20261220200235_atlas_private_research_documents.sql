-- Owner-authorized research storage. No consumer tables, functions or jobs change.
-- Existing private schema grants are deliberately preserved for other features.
create table private.atlas_research_documents (
  source_path text not null check (
    source_path ~ '^docs/[A-Za-z0-9_./-]+[.]json$'
    and source_path !~ '(^|/)\.\.(/|$)'
  ),
  source_sha256 text not null check (source_sha256 ~ '^[0-9a-f]{64}$'),
  batch_label text not null check (length(btrim(batch_label)) between 1 and 80),
  content text not null check (octet_length(content) between 2 and 262144),
  qa_references jsonb not null check (
    jsonb_typeof(qa_references) = 'array' and jsonb_array_length(qa_references) between 1 and 8
  ),
  storage_status text not null default 'research_only' check (storage_status = 'research_only'),
  production_eligible boolean not null default false check (production_eligible = false),
  staged_at timestamptz not null default now(),
  primary key (source_path, source_sha256),
  constraint atlas_document_content_sha check (
    source_sha256 = encode(sha256(convert_to(content, 'UTF8')), 'hex')
  ),
  constraint atlas_document_object check (jsonb_typeof(content::jsonb) = 'object'),
  constraint atlas_document_pilot_export_boundary check (
    coalesce(content::jsonb -> 'privateResearchOnly', 'false'::jsonb) <> 'true'::jsonb
    and coalesce(content::jsonb -> 'publicGitPublicationEligible', 'true'::jsonb) <> 'false'::jsonb
    and coalesce(content::jsonb -> 'productionEligible', 'false'::jsonb) <> 'true'::jsonb
  )
);

alter table private.atlas_research_documents enable row level security;
alter table private.atlas_research_documents force row level security;
revoke all on table private.atlas_research_documents from public, anon, authenticated, service_role, silbo_backup_reader;
-- No client policies or RPC. Only the administrative connector/owner writes this archive.
comment on table private.atlas_research_documents is
  'Versioned reviewed Atlas research; not canonical events or verified watch links. No consumer access. Exact path+content-hash replay is idempotent. Source-policy and publication holds remain in force.';
