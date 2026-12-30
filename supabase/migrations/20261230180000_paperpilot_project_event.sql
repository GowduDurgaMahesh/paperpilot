create schema if not exists private;
create or replace function private.paperpilot_project_event()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_logs(project_id,user_id,action,category)
  values(new.id,new.user_id,case when TG_OP='INSERT' then 'create' else 'update' end,'edit');
  return new;
end;
$$;
revoke all on function private.paperpilot_project_event() from public, anon, authenticated;
create trigger paperpilot_project_event after insert or update on public.projects
for each row execute function private.paperpilot_project_event();
