-- Only a time-limited signature enters pg_net's provider-managed HTTP queue.
create or replace function draftopus_cloud.run_maintenance()
returns bigint language plpgsql security invoker set search_path='' as $function$
declare
  signing_key text;
  endpoint text;
  stamp text := floor(extract(epoch from clock_timestamp()))::bigint::text;
  signature text;
  request_id bigint;
begin
  select encode(extensions.digest(decrypted_secret,'sha256'),'hex') into signing_key
    from vault.decrypted_secrets where name='draftopus_cloud_maintenance_token';
  select decrypted_secret into endpoint from vault.decrypted_secrets where name='draftopus_cloud_maintenance_endpoint';
  if signing_key is null or endpoint is null
     or endpoint !~ '^https://[a-z0-9.-]+/api/operations/cloud-maintenance$' then
    raise exception 'Cloud maintenance deployment is not configured';
  end if;
  signature:=encode(extensions.hmac(E'POST\n/api/operations/cloud-maintenance\n'||stamp,signing_key,'sha256'),'hex');
  request_id:=net.http_post(url:=endpoint,headers:=jsonb_build_object(
    'X-Draftopus-Maintenance-Time',stamp,'X-Draftopus-Maintenance-Signature',signature,
    'Content-Type','application/json'),body:='{}'::jsonb,timeout_milliseconds:=30000);
  insert into draftopus_cloud.maintenance_requests(request_id) values(request_id);
  delete from draftopus_cloud.maintenance_requests where submitted_at<now()-interval '7 days';
  return request_id;
end
$function$;
revoke all on function draftopus_cloud.run_maintenance() from public,anon,authenticated,service_role;
