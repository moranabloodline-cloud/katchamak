-- Aggregate operator metrics; no project titles, contents or account identifiers leave these RPCs.
create table if not exists draftopus_cloud.daily_usage (
  day date primary key, observed_at timestamptz, physical_bytes bigint, history_bytes bigint,
  downloaded_bytes bigint not null default 0
);
alter table draftopus_cloud.daily_usage enable row level security;
revoke all on draftopus_cloud.daily_usage from public, anon, authenticated;
grant select,insert,update,delete on draftopus_cloud.daily_usage to service_role;

create or replace function public.draftopus_cloud_capacity()
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'storageBytes',(select coalesce(sum((metadata->>'size')::bigint),0) from storage.objects),
    'cloudBytes',(select coalesce(sum((metadata->>'size')::bigint),0) from storage.objects where bucket_id='draftopus-project-cloud'),
    'cloudObjects',(select count(*) from storage.objects where bucket_id='draftopus-project-cloud'),
    'currentBytes',(select coalesce(sum(c.bytes),0) from draftopus_cloud.current_chunks now_chunks join draftopus_cloud.chunks c using(account,hash)),
    'versionBytes',(select coalesce(sum(c.bytes),0) from draftopus_cloud.chunks c where exists
      (select 1 from draftopus_cloud.version_chunks v where (v.account,v.hash)=(c.account,c.hash))),
    'pendingUploads',(select count(*) from draftopus_cloud.pending),
    'garbageObjects',(select count(*) from draftopus_cloud.garbage),
    'oldestGarbageAt',(select min(queued) from draftopus_cloud.garbage),
    'databaseBytes',pg_database_size(current_database()),
    'sampledAt',(select max(observed_at) from draftopus_cloud.daily_usage),
    'previousDayStorageBytes',(select physical_bytes from draftopus_cloud.daily_usage
      where day<current_date and physical_bytes is not null order by day desc limit 1),
    'projectDownloads30d',(select coalesce(sum(downloaded_bytes),0) from draftopus_cloud.daily_usage where day>=current_date-29)
  );
$$;
revoke all on function public.draftopus_cloud_capacity() from public,anon,authenticated;
grant execute on function public.draftopus_cloud_capacity() to service_role;

create or replace function public.draftopus_cloud_metric(downloaded integer default null)
returns void language plpgsql security invoker set search_path='' as $$
declare snapshot jsonb;
begin
  if downloaded is not null then
    if downloaded < 0 or downloaded > 4194304 then raise exception 'invalid'; end if;
    insert into draftopus_cloud.daily_usage(day,downloaded_bytes) values (current_date,downloaded)
      on conflict(day) do update set downloaded_bytes=draftopus_cloud.daily_usage.downloaded_bytes+excluded.downloaded_bytes;
  else
    snapshot:=public.draftopus_cloud_capacity();
    insert into draftopus_cloud.daily_usage(day,observed_at,physical_bytes,history_bytes)
      values(current_date,now(),(snapshot->>'storageBytes')::bigint,
        greatest(0,(snapshot->>'versionBytes')::bigint-(snapshot->>'currentBytes')::bigint))
      on conflict(day) do update set observed_at=excluded.observed_at,physical_bytes=excluded.physical_bytes,history_bytes=excluded.history_bytes;
    delete from draftopus_cloud.daily_usage where day < current_date-89;
  end if;
end $$;
revoke all on function public.draftopus_cloud_metric(integer) from public,anon,authenticated;
grant execute on function public.draftopus_cloud_metric(integer) to service_role;
