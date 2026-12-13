-- Dedicated export identity; credentials are provisioned out-of-band and never in Git/history.
create role silbo_backup_reader nologin noinherit nosuperuser nocreatedb nocreaterole noreplication bypassrls connection limit 2;
grant connect on database postgres to silbo_backup_reader;
grant usage on schema public,private to silbo_backup_reader;
grant select on all tables in schema public,private to silbo_backup_reader;
grant select on all sequences in schema public,private to silbo_backup_reader;
alter default privileges for role postgres in schema public,private grant select on tables to silbo_backup_reader;
alter default privileges for role postgres in schema public,private grant select on sequences to silbo_backup_reader;
alter role silbo_backup_reader set default_transaction_read_only=on;
alter role silbo_backup_reader set statement_timeout='5min';
alter role silbo_backup_reader set lock_timeout='10s';
-- No pg_read_all_data/service_role membership: these would also expose Vault/cron.

-- Auth schema/table grant options are managed by Supabase. This private export
-- entry point deliberately authorizes only the dedicated database login; it is
-- not exposed through the Data API or granted to application users. No arbitrary
-- schema/table/query argument is accepted, and Vault/cron remain inaccessible.
create function private.export_recovery_auth()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare item record; rows jsonb; columns jsonb; constraints jsonb; indexes jsonb; triggers jsonb;
  tables jsonb:='{}'; amount integer; enums jsonb; functions jsonb; sequences jsonb:='{}'; counter jsonb;
begin
  if session_user<>'silbo_backup_reader' and current_setting('role',true)<>'silbo_backup_reader' then
    raise insufficient_privilege using message='Dedicated recovery identity required';
  end if;
  for item in select c.oid,c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='auth' and c.relkind in('r','p') order by c.relname loop
    rows:='[]';
    if item.relname<>all(array['sessions','refresh_tokens','one_time_tokens','flow_state','mfa_challenges','mfa_amr_claims','audit_log_entries','oauth_authorizations','oauth_client_states','webauthn_challenges','saml_relay_states','schema_migrations']) then
      execute format('select count(*) from (select 1 from auth.%I limit 10001) t',item.relname) into amount;
      if amount>10000 then raise exception 'Auth export requires a paginated recovery review'; end if;
      execute format('select coalesce(jsonb_agg(to_jsonb(t)),''[]''::jsonb) from auth.%I t',item.relname) into rows;
    end if;
    select jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),'notNull',a.attnotnull,
      'default',pg_get_expr(d.adbin,d.adrelid),'generated',a.attgenerated,'identity',a.attidentity) order by a.attnum)
      into columns from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
      where a.attrelid=item.oid and a.attnum>0 and not a.attisdropped;
    select coalesce(jsonb_agg(jsonb_build_object('name',conname,'type',contype,'definition',pg_get_constraintdef(oid))),'[]') into constraints from pg_constraint where conrelid=item.oid;
    select coalesce(jsonb_agg(pg_get_indexdef(i.indexrelid)),'[]') into indexes from pg_index i
      where i.indrelid=item.oid and not exists(select 1 from pg_constraint c where c.conindid=i.indexrelid);
    select coalesce(jsonb_agg(jsonb_build_object('name',tgname,'definition',pg_get_triggerdef(oid))),'[]') into triggers from pg_trigger where tgrelid=item.oid and not tgisinternal;
    tables:=tables||jsonb_build_object(item.relname,jsonb_build_object('rows',rows,'columns',columns,'constraints',constraints,'indexes',indexes,'triggers',triggers));
  end loop;
  select coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'values',(select jsonb_agg(e.enumlabel order by e.enumsortorder) from pg_enum e where e.enumtypid=t.oid))),'[]') into enums
    from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='auth' and t.typtype='e';
  select coalesce(jsonb_agg(pg_get_functiondef(p.oid)),'[]') into functions from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='auth' and p.prokind in('f','p');
  for item in select c.relname,s.* from pg_sequence s join pg_class c on c.oid=s.seqrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='auth' loop
    execute format('select jsonb_build_object(''lastValue'',last_value,''isCalled'',is_called) from auth.%I',item.relname) into counter;
    sequences:=sequences||jsonb_build_object(item.relname,counter||jsonb_build_object('start',item.seqstart,'increment',item.seqincrement,'min',item.seqmin,'max',item.seqmax,'cache',item.seqcache,'cycle',item.seqcycle));
  end loop;
  return jsonb_build_object('version',1,'tables',tables,'enums',enums,'functions',functions,'sequences',sequences);
end $$;
revoke all on function private.export_recovery_auth() from public,anon,authenticated;
grant execute on function private.export_recovery_auth() to silbo_backup_reader;
