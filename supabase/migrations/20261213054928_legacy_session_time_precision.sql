-- Do not invent a kickoff from a legacy session/tour source's midnight placeholder.
-- Keep source dates, provider identities and saved/calendar IDs. Explicit exact precision wins.
update public.events e set
  starts_at_tbd=true,
  metadata=coalesce(e.metadata,'{}'::jsonb) || jsonb_build_object(
    'starts_at_precision','date','precision_reason','legacy_session_midnight_unconfirmed'),
  version=e.version+1,
  updated_at=now()
from public.sports s
where e.sport_id=s.id and e.visibility='public' and e.provider_key='thesportsdb'
  and not e.starts_at_tbd and coalesce(e.metadata->>'starts_at_precision','')<>'exact'
  and e.starts_at between now()-interval '30 days' and now()+interval '180 days'
  and (e.starts_at at time zone 'UTC')::time='00:00:00'
  and s.key in ('motorsport','golf','snooker','darts','tennis','cycling','athletics','olympic_sports');
