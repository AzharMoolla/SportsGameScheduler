create function public.lookup_ics_event_observations(external_ids text[])
returns table (
  external_id text,
  id uuid,
  title text,
  status text,
  starts_at timestamptz,
  starts_at_tbd boolean,
  version integer,
  payload_hash text
)
language sql stable
set search_path = ''
as $$
  select input.external_id, event.id, event.title, event.status, event.starts_at,
    event.starts_at_tbd, event.version, event.payload_hash
  from unnest(external_ids) as input(external_id)
  left join public.event_external_ids as link
    on link.provider_key = 'ics_feed' and link.external_id = input.external_id
  left join public.events as direct
    on link.event_id is null and direct.provider_key = 'ics_feed'
    and direct.provider_event_id = input.external_id
  join public.events as event on event.id = coalesce(link.event_id, direct.id);
$$;

revoke all on function public.lookup_ics_event_observations(text[]) from public, anon, authenticated;
grant execute on function public.lookup_ics_event_observations(text[]) to service_role;
