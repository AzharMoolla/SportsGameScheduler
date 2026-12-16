begin;
do $setup$
declare sport uuid; team uuid; hidden uuid; league uuid;
begin
 select id into sport from public.sports where key='hockey';
 insert into public.competitors(sport_id,kind,name) values(sport,'team','SilboQA Étoile Bears') returning id into team;
 insert into public.competitors(sport_id,kind,name) values(sport,'team','SilboQA Secret Foxes') returning id into hidden;
 insert into public.leagues(sport_id,name) values(sport,'SilboQA Example Cup') returning id into league;
 insert into public.events(sport_id,league_id,kind,title,status,starts_at,last_checked_at,visibility,home_competitor_id)
 values(sport,league,'match','SilboQA Étoile Bears vs Visitors','scheduled',now()+interval '1 day',now(),'public',team),
 (sport,league,'match','SilboQA Secret Foxes private','scheduled',now()+interval '1 day',now(),'private',hidden),
 (sport,league,'match','SilboQA Stale proof','scheduled',now()+interval '1 day',now()-interval '49 hours','public',null),
 (sport,league,'match','SilboQA Finished proof','finished',now()-interval '1 day',now(),'public',team);
end;
$setup$;
set local role anon;
do $test$
declare n integer; chosen uuid;
begin
 if public.discord_search_normalize('ÉTOILE  Bears')<>'etoile bears' then raise exception 'Accent/case normalization failed'; end if;
 select count(*) into n from public.search_discord_schedule('silboqaetoile');
 if n<>1 then raise exception 'Missing-space search failed: %',n; end if;
 select count(*) into n from public.search_discord_schedule('bears eto');
 if n<>1 then raise exception 'Out-of-order partial-word search failed: %',n; end if;
 select entity_id into chosen from public.discord_search_choices('silboqa etoile baers') where name='SilboQA Étoile Bears';
 if chosen is null then raise exception 'Misspelled team was not suggested'; end if;
 select count(*) into n from public.search_discord_schedule('team:'||chosen);
 if n<>1 then raise exception 'Selected entity included the wrong fixture'; end if;
 if exists(select 1 from public.discord_search_choices('SilboQA Secret')) then raise exception 'Private entity leaked'; end if;
 if exists(select 1 from public.search_discord_schedule('SilboQA Stale')) then raise exception 'Stale fixture leaked'; end if;
 if exists(select 1 from public.discord_search_choices('%%')) then raise exception 'Wildcard accepted'; end if;
 if exists(select 1 from public.search_discord_schedule('x')) then raise exception 'Short query accepted'; end if;
 if exists(select 1 from public.search_discord_schedule('team:------------------------------------')) then raise exception 'Malformed ID accepted'; end if;
 select count(*) into n from public.discord_search_choices('SilboQA Example') where name='SilboQA Example Cup' and entity_kind='league';
 if n<>1 then raise exception 'League autocomplete failed: %',n; end if;
end;
$test$;
rollback;
select 'PASS: accents, spaces, partial words, typo choices, exact selection, anon RLS, freshness, validation; all fixtures rolled back' as result;
