create or replace function public.claim_recovery_alert(p_token_hash text,p_reason text)
returns uuid language plpgsql set search_path='' as $$
declare control public.recovery_alert_control; delivery uuid; reason text:=p_reason;
begin
 if reason<>all(array['backup_failed','backup_stale','backup_recovered','recovery_test']) then return null; end if;
 select * into control from public.recovery_alert_control where id and token_hash=p_token_hash for update;
 if not found then return null; end if;
 if reason='backup_recovered' and not control.degraded then return null; end if;
 if control.claimed_at>now()-interval '5 minutes' then return null; end if;
 -- Failed jobs and stale archives belong to one incident, with at most one daily reminder.
 if reason in ('backup_failed','backup_stale') and control.last_sent_reason in ('backup_failed','backup_stale')
   and control.last_sent_at>now()-interval '24 hours' then return null; end if;
 if reason='recovery_test' and control.last_sent_reason=reason and control.last_sent_at>now()-interval '1 hour' then return null; end if;
 -- A transport retry must reuse both the idempotency key and its original message.
 if reason in ('backup_failed','backup_stale') and control.pending_reason in ('backup_failed','backup_stale') then reason:=control.pending_reason; end if;
 delivery:=case when control.pending_reason=reason then control.pending_id else extensions.gen_random_uuid() end;
 update public.recovery_alert_control set pending_reason=reason,pending_id=delivery,claimed_at=now(),
   degraded=case when reason in ('backup_failed','backup_stale') then true else degraded end where id;
 return delivery;
end $$;
revoke all on function public.claim_recovery_alert(text,text) from public,anon,authenticated;
grant execute on function public.claim_recovery_alert(text,text) to service_role;
