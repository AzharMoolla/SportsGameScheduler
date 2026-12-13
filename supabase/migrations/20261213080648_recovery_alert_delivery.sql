create table public.recovery_alert_control (
 id boolean primary key default true check(id),
 token_hash text not null check(token_hash ~ '^[a-f0-9]{64}$'),
 degraded boolean not null default false,
 pending_reason text,
 pending_id uuid,
 claimed_at timestamptz,
 last_sent_at timestamptz,
 last_sent_reason text
);
alter table public.recovery_alert_control enable row level security;
revoke all on public.recovery_alert_control from public,anon,authenticated;
grant select,update on public.recovery_alert_control to service_role;
create function public.claim_recovery_alert(p_token_hash text,p_reason text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare control public.recovery_alert_control; delivery uuid;
begin
 if p_reason<>all(array['backup_failed','backup_stale','backup_recovered','recovery_test']) then return null; end if;
 select * into control from public.recovery_alert_control where id and token_hash=p_token_hash for update;
 if not found then return null; end if;
 if p_reason='backup_recovered' and not control.degraded then return null; end if;
 if control.claimed_at>now()-interval '5 minutes' then return null; end if;
 if control.last_sent_reason=p_reason and control.last_sent_at>now()-interval '1 hour' then return null; end if;
 delivery:=case when control.pending_reason=p_reason then control.pending_id else extensions.gen_random_uuid() end;
 update public.recovery_alert_control set pending_reason=p_reason,pending_id=delivery,claimed_at=now(),
   degraded=case when p_reason in('backup_failed','backup_stale') then true else degraded end where id;
 return delivery;
end $$;
revoke all on function public.claim_recovery_alert(text,text) from public,anon,authenticated;
grant execute on function public.claim_recovery_alert(text,text) to service_role;
