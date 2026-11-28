-- Preserve unknown historical dates as NULL. Adding the default only afterwards avoids backfill.
alter table draftopus_cloud.projects add column if not exists created_at timestamptz;
alter table draftopus_cloud.projects alter column created_at set default now();
create or replace function draftopus_cloud.protect_created_at()
returns trigger language plpgsql set search_path='' as $$
begin
  raise exception 'Cloud creation evidence cannot be changed';
end $$;
revoke all on function draftopus_cloud.protect_created_at() from public,anon,authenticated,service_role;
drop trigger if exists immutable_project_created_at on draftopus_cloud.projects;
create trigger immutable_project_created_at before update of created_at on draftopus_cloud.projects
  for each row when(old.created_at is distinct from new.created_at) execute function draftopus_cloud.protect_created_at();
do $migration$
declare
  signature regprocedure := 'public.draftopus_cloud_op(text,text,jsonb)'::regprocedure;
  definition text := pg_get_functiondef(signature);
begin
  if position('''deleted'',deleted)' in definition)>0 then
    execute replace(definition,'''deleted'',deleted)','''deleted'',deleted,''createdAt'',created_at)');
  end if;
end
$migration$;
