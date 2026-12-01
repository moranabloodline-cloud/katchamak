-- Match the existing Cloud owner ID contract for legacy Sites accounts.
create or replace function public.draftopus_erase_account(owner_id text, freeze_account boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare owner_folder uuid;
begin
  if owner_id is null and not freeze_account then
    return (
      select coalesce(jsonb_agg(name),'[]') from (
        select o.name from storage.objects o
        join draftopus_cloud.erased_owners e on e.folder::text=split_part(o.name,'/',1)
        where o.bucket_id='draftopus-project-cloud' and o.name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}$'
          and e.closed_at<=clock_timestamp()-interval '2 minutes'
        order by o.name limit 100
      ) late_objects
    );
  end if;
  if owner_id is null or length(owner_id) not between 1 and 256 then raise exception 'invalid'; end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id, 140912));
  if freeze_account then
    select folder into owner_folder from draftopus_cloud.owners where account=owner_id for update;
    insert into draftopus_cloud.erased_owners(account,folder) values(owner_id,owner_folder) on conflict do nothing;
    delete from draftopus_cloud.pending where account=owner_id;
    delete from draftopus_cloud.versions where account=owner_id;
    delete from draftopus_cloud.projects where account=owner_id;
    delete from draftopus_cloud.chunks where account=owner_id;
    delete from draftopus_cloud.owners where account=owner_id;
  end if;
  select folder into owner_folder from draftopus_cloud.erased_owners where account=owner_id;
  if not found then raise exception 'forbidden'; end if;
  return (
    select coalesce(jsonb_agg(name),'[]') from (
      select name from storage.objects
      where bucket_id='draftopus-project-cloud' and name like owner_folder::text || '/%'
      order by name limit 100
    ) paths
  );
end $$;
revoke all on function public.draftopus_erase_account(text,boolean) from public,anon,authenticated;
grant execute on function public.draftopus_erase_account(text,boolean) to service_role;
