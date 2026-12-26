-- TheSportsDB league 4547 is EuroCup Basketball. Preserve its existing event
-- and league IDs. The Australian NBL has its own source and season at 4434.
update public.provider_targets
set expected_name='EuroCup Basketball'
where provider_key='thesportsdb' and provider_league_id='4547'
  and sport_key='basketball' and expected_name='Australian NBL';

insert into public.provider_targets
  (provider_key,provider_league_id,sport_key,expected_name,current_season,next_season,priority,is_active)
values
  ('thesportsdb','4434','basketball','Australian NBL','2026-2027','2027-2028',122,true)
on conflict (provider_key,provider_league_id) do nothing;
