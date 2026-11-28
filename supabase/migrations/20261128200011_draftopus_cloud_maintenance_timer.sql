-- Install the timer mechanism. Activation is explicit in each deployment after its Worker is ready.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema vault;
create extension if not exists pgcrypto with schema extensions;

create table if not exists draftopus_cloud.maintenance_requests (
  request_id bigint primary key, submitted_at timestamptz not null default now()
);
alter table draftopus_cloud.maintenance_requests enable row level security;
revoke all on draftopus_cloud.maintenance_requests from public,anon,authenticated,service_role;

create or replace function draftopus_cloud.run_maintenance()
returns bigint language plpgsql security invoker set search_path='' as $function$
declare
  bearer text;
  endpoint text;
  request_id bigint;
begin
  select decrypted_secret into bearer from vault.decrypted_secrets where name='draftopus_cloud_maintenance_token';
  select decrypted_secret into endpoint from vault.decrypted_secrets where name='draftopus_cloud_maintenance_endpoint';
  if bearer is null or length(bearer)<32 or endpoint is null
     or endpoint !~ '^https://[a-z0-9.-]+/api/operations/cloud-maintenance$' then
    raise exception 'Cloud maintenance deployment is not configured';
  end if;
  request_id:=net.http_post(url:=endpoint,headers:=jsonb_build_object('Authorization','Bearer '||bearer,
    'Content-Type','application/json'),body:='{}'::jsonb,timeout_milliseconds:=30000);
  insert into draftopus_cloud.maintenance_requests(request_id) values(request_id);
  delete from draftopus_cloud.maintenance_requests where submitted_at<now()-interval '7 days';
  return request_id;
end
$function$;
revoke all on function draftopus_cloud.run_maintenance() from public,anon,authenticated,service_role;
