begin;
do $test$
declare sport uuid; ids uuid[]; n integer; first_title text;
begin
  select id into sport from public.sports limit 1;
  insert into public.events(sport_id,kind,title,status,starts_at,visibility)
    select sport,'match','Discord future-only rollback proof '||i,'live',now()-interval '1 hour','public' from generate_series(1,13)i;
  insert into public.events(sport_id,kind,title,status,starts_at,last_checked_at,visibility)
    values(sport,'match','Discord future-only rollback proof next','scheduled',now()+interval '1 day',now(),'public'),
      (sport,'match','Discord future-only rollback proof private','scheduled',now()+interval '30 minutes',now(),'private');
  select count(*),min(title) into n,first_title from public.search_discord_schedule('Discord future-only rollback proof');
  if n<>1 or first_title<>'Discord future-only rollback proof next' then raise exception 'Past/live rows crowded out the next fixture, or a private fixture leaked'; end if;
  select count(*) into n from public.search_discord_schedule('%');
  if n<>0 then raise exception 'Short wildcard query accepted'; end if;
end;
$test$;
rollback;
select 'Future-only search limits after filtering; private and short-query rejection pass; all rows rolled back' as result;
