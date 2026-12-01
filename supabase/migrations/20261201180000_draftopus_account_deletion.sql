create table draftopus_cloud.erased_owners (
  account text primary key,
  folder uuid unique,
  closed_at timestamptz not null default clock_timestamp()
);
alter table draftopus_cloud.erased_owners enable row level security;
revoke all on draftopus_cloud.erased_owners from public, anon, authenticated;
grant select,insert on draftopus_cloud.erased_owners to service_role;

create function draftopus_cloud.prevent_erased_owner()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.account, 140912));
  if exists (select 1 from draftopus_cloud.erased_owners where account=new.account) then
    raise exception 'forbidden';
  end if;
  return new;
end $$;
create trigger prevent_erased_owner before insert on draftopus_cloud.owners
for each row execute function draftopus_cloud.prevent_erased_owner();
revoke all on function draftopus_cloud.prevent_erased_owner() from public,anon,authenticated;
grant execute on function draftopus_cloud.prevent_erased_owner() to service_role;

-- Database rows are removed first. Storage objects are listed by the reserved folder
-- and removed via the Storage API, including uploads that never reached commit.
create function public.draftopus_erase_account(owner_id text, freeze_account boolean)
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
  if owner_id is null or owner_id !~ '^[a-f0-9-]{36}$' then raise exception 'invalid'; end if;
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
