-- Independent Draftopus/Sites account IDs are authoritative, including legacy grants.
-- No application account, project, licence, or existing bucket is changed.
create schema if not exists draftopus_cloud;
revoke all on schema draftopus_cloud from public, anon, authenticated;
grant usage on schema draftopus_cloud to service_role;

create table if not exists draftopus_cloud.owners (
  account text primary key, folder uuid not null unique default gen_random_uuid(),
  window_started timestamptz not null default now(), write_requests integer not null default 0
);
create table if not exists draftopus_cloud.projects (
  account text not null references draftopus_cloud.owners, project text not null,
  title text not null default '', head bigint not null default 0, deleted boolean not null default false,
  changed timestamptz not null default now(), primary key (account, project)
);
create table if not exists draftopus_cloud.versions (
  account text not null, project text not null, revision bigint not null,
  write_id uuid not null, manifest text not null, changed timestamptz not null default now(),
  primary key (account, project, revision), unique (account, write_id),
  foreign key (account, project) references draftopus_cloud.projects
);
create table if not exists draftopus_cloud.chunks (
  account text not null references draftopus_cloud.owners, hash text not null,
  bytes bigint not null check (bytes between 0 and 4194304), object_path text not null unique,
  primary key (account, hash)
);
create table if not exists draftopus_cloud.version_chunks (
  account text not null, project text not null, revision bigint not null, hash text not null,
  primary key (account, project, revision, hash),
  foreign key (account,project,revision) references draftopus_cloud.versions on delete cascade,
  foreign key (account,hash) references draftopus_cloud.chunks
);
create index if not exists cloud_chunks_by_owner on draftopus_cloud.version_chunks(account,hash);
-- One short renewable upload reservation per account serializes competing quota claims.
-- Held between HTTP calls as ordinary data, never as an open DB transaction.
create table if not exists draftopus_cloud.pending (
  account text primary key references draftopus_cloud.owners, project text not null,
  title text not null default '', base_revision bigint not null, write_id uuid not null, manifest text not null,
  catalog jsonb not null, expires timestamptz not null
);
create index if not exists cloud_pending_expiry on draftopus_cloud.pending(expires);
create table if not exists draftopus_cloud.garbage (
  object_path text primary key, account text, bytes bigint not null default 0, queued timestamptz not null default now()
);
create index if not exists cloud_garbage_owner on draftopus_cloud.garbage(account);
create index if not exists cloud_garbage_oldest on draftopus_cloud.garbage(queued,object_path);
alter table draftopus_cloud.owners enable row level security;
alter table draftopus_cloud.projects enable row level security;
alter table draftopus_cloud.versions enable row level security;
alter table draftopus_cloud.chunks enable row level security;
alter table draftopus_cloud.version_chunks enable row level security;
alter table draftopus_cloud.pending enable row level security;
alter table draftopus_cloud.garbage enable row level security;
revoke all on all tables in schema draftopus_cloud from public, anon, authenticated;
grant select,insert,update,delete on all tables in schema draftopus_cloud to service_role;

create table if not exists draftopus_cloud.installation (
  bucket text primary key check (bucket='draftopus-project-cloud')
);
alter table draftopus_cloud.installation enable row level security;
revoke all on draftopus_cloud.installation from public,anon,authenticated,service_role;
do $$ begin
  if exists (select 1 from storage.buckets where id='draftopus-project-cloud')
    and not exists(select 1 from draftopus_cloud.installation where bucket='draftopus-project-cloud')
    then raise exception 'Cloud bucket name already belongs to another installation'; end if;
  if exists (select 1 from storage.buckets where id='draftopus-project-cloud' and public)
  then raise exception 'Reserved Cloud bucket is already public'; end if;
  insert into storage.buckets (id,name,public)
    values ('draftopus-project-cloud','draftopus-project-cloud',false) on conflict (id) do nothing;
  insert into draftopus_cloud.installation values ('draftopus-project-cloud') on conflict do nothing;
end $$;
-- Restrictive policy also protects against a future permissive policy on another bucket.
drop policy if exists draftopus_private_chunks on storage.objects;
create policy draftopus_private_chunks on storage.objects as restrictive for all to authenticated, anon
  using (bucket_id <> 'draftopus-project-cloud') with check (bucket_id <> 'draftopus-project-cloud');

create or replace view draftopus_cloud.current_chunks with (security_invoker=true) as
  select distinct v.account,v.hash from draftopus_cloud.version_chunks v
  join draftopus_cloud.projects p on (p.account,p.project,p.head)=(v.account,v.project,v.revision)
  where not p.deleted;
grant select on draftopus_cloud.current_chunks to service_role;

create or replace function draftopus_cloud.collect_unreferenced(owner_id text)
returns void language sql security invoker set search_path='' as $$
  with unused as (
    delete from draftopus_cloud.chunks c where c.account=owner_id
    and not exists(select 1 from draftopus_cloud.version_chunks v where (v.account,v.hash)=(c.account,c.hash))
    and not exists(select 1 from draftopus_cloud.pending u where u.account=c.account and u.catalog ? c.hash)
    returning c.object_path,c.account,c.bytes
  ) insert into draftopus_cloud.garbage(object_path,account,bytes) select object_path,account,bytes from unused on conflict do nothing;
$$;

create or replace function public.draftopus_cloud_op(owner_id text, operation text, params jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  project_id text := params->>'projectId';
  revision_base bigint := (params->>'baseRevision')::bigint;
  request_id uuid := (params->>'writeId')::uuid;
  root_hash text := params->>'manifestHash';
  catalog jsonb := params->'catalog';
  quota bigint := (params->>'quotaBytes')::bigint;
  keep_versions int := (params->>'keepVersions')::int;
  folder_id uuid;
  staged draftopus_cloud.pending%rowtype;
  saved draftopus_cloud.versions%rowtype;
  chunk draftopus_cloud.chunks%rowtype;
  current_revision bigint; next_revision bigint; actual_usage bigint;
  history_bytes bigint; oldest record; result jsonb; stamp timestamptz; requests integer;
begin
  if owner_id is null or length(owner_id) not between 1 and 256 then raise exception 'invalid'; end if;
  if operation in ('prepare','upload','commit','delete','maintenance') then
    insert into draftopus_cloud.owners(account) values (owner_id) on conflict do nothing;
    select folder into folder_id from draftopus_cloud.owners where account=owner_id for update;
    delete from draftopus_cloud.pending where account=owner_id and expires <= clock_timestamp();
    if found then perform draftopus_cloud.collect_unreferenced(owner_id); end if;
    if operation<>'maintenance' then
      update draftopus_cloud.owners set write_requests=case when window_started<now()-interval '1 minute' then 1 else write_requests+1 end,
        window_started=case when window_started<now()-interval '1 minute' then now() else window_started end
        where account=owner_id returning write_requests into requests;
      if requests>least(1200,greatest(20,coalesce((params->>'requestLimit')::integer,240))) then raise exception 'rate_limit'; end if;
    end if;
  end if;
  if operation in ('status','summary') then
    select coalesce(sum(c.bytes),0) into actual_usage from draftopus_cloud.current_chunks v
      join draftopus_cloud.chunks c using(account,hash) where c.account=owner_id;
    select coalesce(sum(c.bytes),0) into history_bytes from draftopus_cloud.chunks c where c.account=owner_id
      and exists(select 1 from draftopus_cloud.version_chunks v where (v.account,v.hash)=(c.account,c.hash))
      and not exists(select 1 from draftopus_cloud.current_chunks v where (v.account,v.hash)=(c.account,c.hash));
    if operation='summary' then
      return (select jsonb_build_object('usedBytes',actual_usage,'historyBytes',history_bytes,
        'projectCount',count(*),'lastCommitAt',max(changed)) from draftopus_cloud.projects where account=owner_id and not deleted);
    end if;
    select coalesce(jsonb_agg(jsonb_build_object('projectId',project,'title',title,'revision',head,'updatedAt',changed,
           'deleted',deleted) order by changed desc),'[]') into result
      from draftopus_cloud.projects where account=owner_id;
    return jsonb_build_object('usedBytes',actual_usage,'historyBytes',history_bytes,'projects',result);
  end if;
  if operation='history' then
    select coalesce(jsonb_agg(jsonb_build_object('revision',revision,'updatedAt',changed) order by revision desc),'[]')
      into result from draftopus_cloud.versions where account=owner_id and project=project_id;
    return jsonb_build_object('versions',result);
  end if;
  if operation='revision' then
    select * into saved from draftopus_cloud.versions where account=owner_id and project=project_id
      and revision=(params->>'revision')::bigint;
    if not found then raise exception 'not_found'; end if;
    select jsonb_agg(jsonb_build_object('hash',v.hash,'size',c.bytes)) into result
      from draftopus_cloud.version_chunks v join draftopus_cloud.chunks c using(account,hash)
      where v.account=owner_id and v.project=project_id and v.revision=saved.revision;
    return jsonb_build_object('revision',saved.revision,'updatedAt',saved.changed,'manifestHash',saved.manifest,'blobs',result);
  end if;
  if operation='read' then
    select * into chunk from draftopus_cloud.chunks c where c.account=owner_id and hash=params->>'hash'
      and exists(select 1 from draftopus_cloud.version_chunks v where (v.account,v.hash)=(c.account,c.hash));
    if not found then raise exception 'not_found'; end if;
    return jsonb_build_object('objectPath',chunk.object_path,'size',chunk.bytes);
  end if;
  if operation='maintenance' then
    perform draftopus_cloud.collect_unreferenced(owner_id);
    return '{}'::jsonb;
  end if;
  select * into staged from draftopus_cloud.pending where account=owner_id;
  if operation='upload' then
    if staged.write_id is distinct from request_id or not (staged.catalog ? (params->>'hash'))
      then raise exception 'reservation_expired'; end if;
    select * into strict chunk from draftopus_cloud.chunks where account=owner_id and hash=params->>'hash';
    update draftopus_cloud.pending set expires=clock_timestamp()+interval '30 minutes' where account=owner_id;
    return jsonb_build_object('objectPath',chunk.object_path,'size',chunk.bytes);
  end if;
  if project_id is null or length(project_id) not between 1 and 256 then raise exception 'invalid'; end if;
  select coalesce((select head from draftopus_cloud.projects where account=owner_id and project=project_id),0) into current_revision;
  if operation in ('prepare','commit','check_manifest') then
    select * into saved from draftopus_cloud.versions where account=owner_id and write_id=request_id;
    if found then
      if saved.project<>project_id or (operation='prepare' and saved.manifest<>root_hash) then raise exception 'conflict'; end if;
      return jsonb_build_object('writeId',request_id,'revision',saved.revision,'updatedAt',saved.changed,'missing','[]'::jsonb);
    end if;
  end if;
  if operation='check_manifest' then
    if staged.write_id is distinct from request_id or staged.project is distinct from project_id then raise exception 'reservation_expired'; end if;
    select c.* into chunk from draftopus_cloud.chunks c join storage.objects o
      on o.bucket_id='draftopus-project-cloud' and o.name=c.object_path and (o.metadata->>'size')::bigint=c.bytes
      where c.account=owner_id and c.hash=staged.manifest;
    if not found then raise exception 'incomplete'; end if;
    return jsonb_build_object('objectPath',chunk.object_path,'hash',chunk.hash,'size',chunk.bytes,'catalog',staged.catalog);
  end if;
  if operation='delete' then
    if current_revision=0 then raise exception 'not_found'; end if;
    if revision_base is distinct from current_revision then raise exception 'conflict'; end if;
    delete from draftopus_cloud.pending where account=owner_id and project=project_id;
    update draftopus_cloud.projects set head=head+1,deleted=true,changed=clock_timestamp()
      where account=owner_id and project=project_id returning head,changed into next_revision,stamp;
    delete from draftopus_cloud.versions where account=owner_id and project=project_id;
    perform draftopus_cloud.collect_unreferenced(owner_id);
    return jsonb_build_object('revision',next_revision,'updatedAt',stamp,'deleted',true);
  end if;
  if operation='prepare' then
    if revision_base is distinct from current_revision then raise exception 'conflict'; end if;
    if staged.account is not null and staged.write_id<>request_id then raise exception 'busy'; end if;
    if quota is null or quota not between 1 and 10000000000 or request_id is null or jsonb_typeof(catalog) is distinct from 'object'
       or root_hash is null or not (catalog ? root_hash) then raise exception 'invalid'; end if;
    if exists(select 1 from draftopus_cloud.garbage g where g.account=owner_id
        having sum(g.bytes)>quota or count(*)>50000) then raise exception 'maintenance_backlog'; end if;
    if exists(select 1 from jsonb_each_text(catalog) b where b.key !~ '^[a-f0-9]{64}$' or b.value !~ '^[0-9]{1,7}$'
              or b.value::bigint>4194304) then raise exception 'invalid'; end if;
    if staged.account is not null and (staged.project,staged.manifest,staged.catalog)
      is distinct from (project_id,root_hash,catalog) then raise exception 'conflict'; end if;
    if exists(select 1 from jsonb_each_text(catalog) b join draftopus_cloud.chunks c on c.hash=b.key
      where c.account=owner_id and c.bytes<>b.value::bigint) then raise exception 'invalid'; end if;
    -- Price the prospective current HEAD across ALL projects, crediting replaced chunks.
    with other_hashes as (
      select distinct v.hash from draftopus_cloud.version_chunks v join draftopus_cloud.projects p
      on (p.account,p.project,p.head)=(v.account,v.project,v.revision)
      where p.account=owner_id and p.project<>project_id and not p.deleted
    ) select (select coalesce(sum(c.bytes),0) from other_hashes v join draftopus_cloud.chunks c
              on c.account=owner_id and c.hash=v.hash where not(catalog ? v.hash))
            + (select coalesce(sum(b.value::bigint),0) from jsonb_each_text(catalog) b) into actual_usage;
    if actual_usage>quota then raise exception 'quota'; end if;
    insert into draftopus_cloud.pending(account,project,title,base_revision,write_id,manifest,catalog,expires)
      values(owner_id,project_id,left(coalesce(params->>'title',''),512),revision_base,request_id,root_hash,catalog,clock_timestamp()+interval '30 minutes')
      on conflict(account) do update set expires=excluded.expires;
    insert into draftopus_cloud.chunks(account,hash,bytes,object_path)
      select owner_id,b.key,b.value::bigint,folder_id::text||'/'||gen_random_uuid()::text from jsonb_each_text(catalog) b
      on conflict(account,hash) do nothing;
    select coalesce(jsonb_agg(c.hash),'[]') into result from draftopus_cloud.chunks c
      left join storage.objects o on o.bucket_id='draftopus-project-cloud' and o.name=c.object_path
      where c.account=owner_id and catalog ? c.hash and (o.metadata->>'size')::bigint is distinct from c.bytes;
    return jsonb_build_object('writeId',request_id,'missing',result);
  end if;
  if operation='commit' then
    if staged.write_id is distinct from request_id or staged.project is distinct from project_id then raise exception 'reservation_expired'; end if;
    if current_revision<>staged.base_revision then raise exception 'conflict'; end if;
    if keep_versions is null or keep_versions not between 1 and 50 or quota is null or quota<1 then raise exception 'invalid'; end if;
    if exists(select 1 from jsonb_each_text(staged.catalog) b left join draftopus_cloud.chunks c
      on c.account=owner_id and c.hash=b.key left join storage.objects o
      on o.bucket_id='draftopus-project-cloud' and o.name=c.object_path where (o.metadata->>'size')::bigint is distinct from b.value::bigint)
      then raise exception 'incomplete'; end if;
    next_revision:=current_revision+1; stamp:=clock_timestamp();
    insert into draftopus_cloud.projects(account,project,title,head,deleted,changed) values(owner_id,project_id,staged.title,next_revision,false,stamp)
      on conflict(account,project) do update set title=excluded.title,head=excluded.head,changed=excluded.changed,deleted=false;
    insert into draftopus_cloud.versions(account,project,revision,manifest,write_id,changed)
      values(owner_id,project_id,next_revision,staged.manifest,request_id,stamp);
    insert into draftopus_cloud.version_chunks(account,project,revision,hash)
      select owner_id,project_id,next_revision,b.key from jsonb_each(staged.catalog) b;
    delete from draftopus_cloud.pending where account=owner_id;
    delete from draftopus_cloud.versions where account=owner_id and project=project_id and revision<=next_revision-keep_versions;
    -- History is operator overhead, not billed customer quota. Bound it to one additional allowance per account.
    for oldest in select v.project,v.revision from draftopus_cloud.versions v join draftopus_cloud.projects p using(account,project)
      where p.account=owner_id and v.revision<>p.head order by v.changed loop
      select coalesce(sum(c.bytes),0) into history_bytes from draftopus_cloud.chunks c where c.account=owner_id
        and exists(select 1 from draftopus_cloud.version_chunks v where (v.account,v.hash)=(c.account,c.hash))
        and not exists(select 1 from draftopus_cloud.current_chunks v where (v.account,v.hash)=(c.account,c.hash));
      exit when history_bytes<=quota;
      delete from draftopus_cloud.versions where account=owner_id and project=oldest.project and revision=oldest.revision;
    end loop;
    perform draftopus_cloud.collect_unreferenced(owner_id);
    return jsonb_build_object('revision',next_revision,'updatedAt',stamp);
  end if;
  raise exception 'invalid';
end $$;

-- Only the Worker invokes the RPC after resolving the verified internal Draftopus account ID.
revoke all on function draftopus_cloud.collect_unreferenced(text) from public,anon,authenticated;
grant execute on function draftopus_cloud.collect_unreferenced(text) to service_role;
revoke all on function public.draftopus_cloud_op(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.draftopus_cloud_op(text,text,jsonb) to service_role;

create or replace function public.draftopus_cloud_maintenance(acknowledged text[] default '{}')
returns jsonb language plpgsql security invoker set search_path='' as $$
declare expired record; paths jsonb;
begin
  delete from draftopus_cloud.garbage where object_path=any(acknowledged);
  for expired in select account from draftopus_cloud.pending where expires<=now() order by expires limit 20 loop
    perform public.draftopus_cloud_op(expired.account,'maintenance','{}');
  end loop;
  -- Recover late Storage writes that finished AFTER an interrupted/reaped reservation.
  insert into draftopus_cloud.garbage(object_path)
    select o.name from storage.objects o where o.bucket_id='draftopus-project-cloud'
      and o.name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}$'
      and exists(select 1 from draftopus_cloud.owners u where u.folder::text=split_part(o.name,'/',1))
      and o.created_at<now()-interval '2 hours' and not exists(select 1 from draftopus_cloud.chunks c where c.object_path=o.name)
      and not exists(select 1 from draftopus_cloud.garbage g where g.object_path=o.name) limit 100
    on conflict do nothing;
  select coalesce(jsonb_agg(object_path),'[]') into paths from
    (select object_path from draftopus_cloud.garbage order by queued,object_path limit 100) g;
  return paths;
end $$;
revoke all on function public.draftopus_cloud_maintenance(text[]) from public,anon,authenticated;
grant execute on function public.draftopus_cloud_maintenance(text[]) to service_role;
