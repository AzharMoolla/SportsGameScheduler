-- Discord identity comes only from an Ed25519-verified interaction, never a browser parameter.
create table private.discord_links (
  discord_user_id text primary key check (discord_user_id ~ '^[0-9]{17,20}$'),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null check(length(display_name) between 1 and 80),
  linked_at timestamptz not null default now()
);
create table private.discord_link_challenges (
  discord_user_id text primary key check (discord_user_id ~ '^[0-9]{17,20}$'),
  token_hash text not null unique check(token_hash ~ '^[a-f0-9]{64}$'),
  display_name text not null check(length(display_name) between 1 and 80),
  pending_user_id uuid references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now()+interval '10 minutes'
);
create table private.discord_command_usage (
  discord_user_id text primary key,
  window_start timestamptz not null,
  count integer not null,
  last_seen timestamptz not null default now()
);
create table private.discord_interaction_receipts (
  interaction_id text primary key,
  expires_at timestamptz not null default now()+interval '10 minutes'
);
alter table private.discord_links enable row level security;
alter table private.discord_link_challenges enable row level security;
alter table private.discord_command_usage enable row level security;
alter table private.discord_interaction_receipts enable row level security;
revoke all on private.discord_links,private.discord_link_challenges,private.discord_command_usage,private.discord_interaction_receipts from public,anon,authenticated;

create function public.my_discord_link() returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce((select jsonb_build_object('discord_user_id',l.discord_user_id,'display_name',l.display_name,'linked_at',l.linked_at)
    from private.discord_links l where l.user_id=auth.uid()),'null'::jsonb);
$$;
create function public.preview_discord_link(link_code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare challenge private.discord_link_challenges;
begin
  if auth.uid() is null or link_code !~ '^[a-f0-9]{48}$' then raise exception 'Invalid link request'; end if;
  select * into challenge from private.discord_link_challenges c where c.token_hash=encode(extensions.digest(link_code,'sha256'),'hex') and c.expires_at>now();
  if not found then raise exception 'Link expired. Run /link again in Discord.'; end if;
  return jsonb_build_object('discord_user_id',challenge.discord_user_id,'display_name',challenge.display_name);
end;
$$;
create function public.request_discord_link(link_code text) returns void language plpgsql security definer set search_path='' as $$
declare challenge private.discord_link_challenges;
begin
  if auth.uid() is null or link_code !~ '^[a-f0-9]{48}$' then raise exception 'Invalid link request'; end if;
  select * into challenge from private.discord_link_challenges c where c.token_hash=encode(extensions.digest(link_code,'sha256'),'hex') and c.expires_at>now() for update;
  if not found then raise exception 'Link expired. Run /link again in Discord.'; end if;
  if challenge.pending_user_id is not null and challenge.pending_user_id<>auth.uid() then raise exception 'Link already claimed. Run /link again.'; end if;
  if exists(select 1 from private.discord_links l where l.user_id=auth.uid() or l.discord_user_id=challenge.discord_user_id) then raise exception 'An account is already linked. Disconnect it first.'; end if;
  update private.discord_link_challenges set pending_user_id=auth.uid() where discord_user_id=challenge.discord_user_id;
end;
$$;
create function public.disconnect_my_discord() returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from private.discord_links where user_id=auth.uid();
  delete from private.discord_link_challenges where pending_user_id=auth.uid();
end;
$$;
revoke all on function public.my_discord_link(),public.preview_discord_link(text),public.request_discord_link(text),public.disconnect_my_discord() from public,anon;
grant execute on function public.my_discord_link(),public.preview_discord_link(text),public.request_discord_link(text),public.disconnect_my_discord() to authenticated;

create function public.discord_bot_action(action_name text,discord_id text,interaction_id text,link_hash text default null,discord_name text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare recipient uuid; challenge private.discord_link_challenges; used integer; inserted integer; fixtures jsonb;
begin
  if discord_id !~ '^[0-9]{17,20}$' or interaction_id !~ '^[0-9]{17,20}$' or action_name not in ('link','confirm','unlink','myschedule','status','search','leagues') then raise exception 'Invalid Discord action'; end if;
  -- Per-user transaction lock also serializes replay/rate checks across Edge isolates.
  perform pg_advisory_xact_lock(hashtextextended('discord:'||discord_id,0));
  insert into private.discord_command_usage as u(discord_user_id,window_start,count) values(discord_id,date_trunc('minute',now()),1)
    on conflict(discord_user_id) do update set count=case when u.window_start=date_trunc('minute',now()) then u.count+1 else 1 end,window_start=date_trunc('minute',now()),last_seen=now() returning count into used;
  if used>12 then return jsonb_build_object('status','rate_limited'); end if;
  insert into private.discord_interaction_receipts(interaction_id) values(interaction_id) on conflict do nothing;
  get diagnostics inserted=row_count;
  if inserted=0 then return jsonb_build_object('status','replay'); end if;
  select user_id into recipient from private.discord_links where discord_user_id=discord_id;
  if action_name='link' then
    if recipient is not null then return jsonb_build_object('status','already_linked'); end if;
    if link_hash is null or link_hash !~ '^[a-f0-9]{64}$' or discord_name is null or length(discord_name) not between 1 and 80 then raise exception 'Invalid link challenge'; end if;
    insert into private.discord_link_challenges(discord_user_id,token_hash,display_name) values(discord_id,link_hash,discord_name)
      on conflict(discord_user_id) do update set token_hash=excluded.token_hash,display_name=excluded.display_name,pending_user_id=null,expires_at=now()+interval '10 minutes';
    return jsonb_build_object('status','link_ready');
  elsif action_name='confirm' then
    select * into challenge from private.discord_link_challenges where discord_user_id=discord_id and expires_at>now() for update;
    if not found or challenge.pending_user_id is null then return jsonb_build_object('status','not_pending'); end if;
    if recipient is not null or exists(select 1 from private.discord_links where user_id=challenge.pending_user_id) then return jsonb_build_object('status','conflict'); end if;
    insert into private.discord_links(discord_user_id,user_id,display_name) values(discord_id,challenge.pending_user_id,challenge.display_name);
    delete from private.discord_link_challenges where discord_user_id=discord_id;
    return jsonb_build_object('status','linked');
  elsif action_name='unlink' then
    delete from private.discord_links where discord_user_id=discord_id;
    delete from private.discord_link_challenges where discord_user_id=discord_id;
    return jsonb_build_object('status','unlinked');
  elsif action_name in ('search','leagues') then return jsonb_build_object('status','ok');
  elsif recipient is null then return jsonb_build_object('status','not_linked');
  elsif not private.has_fan_access(recipient) then return jsonb_build_object('status','fan_required');
  elsif action_name='status' then return jsonb_build_object('status','fan_active');
  end if;
  -- Public fixtures only in v1; never expose private community events via a service-role query.
  select coalesce(jsonb_agg(x),'[]'::jsonb) into fixtures from (
    select e.id as event_id,e.title,e.starts_at,e.starts_at_tbd from public.events e
    where e.visibility='public' and e.canonical_event_id is null and e.status='scheduled'
      and e.starts_at>=now() and e.starts_at<now()+interval '7 days'
      and exists(select 1 from public.user_follows f where f.user_id=recipient and private.alert_matches(f.target_type,f.target_id,e))
    order by e.starts_at,e.id limit 5
  )x;
  return jsonb_build_object('status','ok','events',fixtures);
end;
$$;
revoke all on function public.discord_bot_action(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.discord_bot_action(text,text,text,text,text) to service_role;

-- Bounded ephemeral identity/rate data; linked identities remain only until disconnect/deletion.
select cron.schedule('silbo-discord-state-cleanup','17 * * * *',$cleanup$
  delete from private.discord_link_challenges where expires_at<now();
  delete from private.discord_interaction_receipts where expires_at<now();
  delete from private.discord_command_usage where last_seen<now()-interval '1 day';
$cleanup$);
