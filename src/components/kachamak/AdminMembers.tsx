'use client';

import {useEffect,useState} from 'react';
import {Ban,Cloud,Ellipsis,FlaskConical,Mail,Plus,Search,Ticket,Trash2,UserRound} from 'lucide-react';
import {Input} from '@/components/ui/input';
import {DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuSeparator,DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import {AdminLicenseForm,AdminMemberDetails,type MemberView} from './AdminMemberDetails';
import {
  AdminError,AdminPagination,accountStatus,adminButton,adminCard,adminPost,adminPrimary,adminRed,adminSelect,
  cloudAccess,memberLicenseSource,memberLicenseType,memberName,useAdminQuery,type AdminMember,type AdminPage,
} from './administration-shared';

const filters=[
  ['all','All members'],['paid','Paid'],['granted','Granted'],['pending','Pending'],
  ['suspended','Suspended'],['test','Test accounts'],
] as const;
const memberKey=(member:AdminMember)=>member.id?'account:'+member.id:'invite:'+member.email;

function MemberCard({member,onOpen,onMark,marking}:{member:AdminMember;onOpen:(view:MemberView)=>void;onMark:()=>void;marking:boolean}){
  const status=accountStatus(member);
  const licenseSource=member.license.source?memberLicenseSource(member.license.source):null;
  const actions=member.actions;
  return <article className="min-w-0 rounded-lg border border-border bg-background/30 p-2.5">
    <div className="flex min-w-0 items-start justify-between gap-2">
      <button type="button" className="flex min-w-0 flex-1 items-start gap-2 rounded text-left hover:text-[var(--settings-accent)]" onClick={()=>onOpen('details')}
        aria-label={'View account details for '+memberName(member)}>
        <UserRound className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true"/>
        <span className="min-w-0 break-words">
          <span className="block text-xs font-semibold">{memberName(member)}</span>
          {member.displayName&&<span className="block text-xs text-muted-foreground">{member.email}</span>}
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-1">
        <span className={'text-[0.6875rem] font-medium '+(status==='Active'?'text-emerald-700 dark:text-emerald-300':
          status==='Suspended'?adminRed:'text-[var(--settings-accent)]')}>
          {status==='Awaiting first sign-in'?'Pending':status}
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={'Actions for '+memberName(member)} disabled={marking}>
              <Ellipsis className="size-4" aria-hidden="true"/>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44 font-sans">
            <DropdownMenuItem onSelect={()=>onOpen('details')}><UserRound/>View account details</DropdownMenuItem>
            {actions.send&&<DropdownMenuItem onSelect={()=>onOpen('send')}><Mail/>Send access link</DropdownMenuItem>}
            {actions.manage&&<DropdownMenuItem onSelect={()=>onOpen('license')}><Ticket/>Manage license</DropdownMenuItem>}
            {member.id&&member.status!=='deleting'&&<DropdownMenuItem onSelect={()=>onOpen('cloud')}><Cloud/>View Cloud usage</DropdownMenuItem>}
            {actions.test&&<DropdownMenuItem onSelect={onMark}><FlaskConical/>{member.test?'Remove test designation':'Mark as test account'}</DropdownMenuItem>}
            {(actions.suspend||actions.revoke||actions.delete)&&<DropdownMenuSeparator/>}
            {actions.suspend&&<DropdownMenuItem onSelect={()=>onOpen('suspend')}><Ban/>{member.status==='suspended'?'Restore account':'Suspend account'}</DropdownMenuItem>}
            {actions.revoke&&<DropdownMenuItem variant="destructive" onSelect={()=>onOpen('revoke')}><Ticket/>Revoke license</DropdownMenuItem>}
            {actions.delete&&<DropdownMenuItem variant="destructive" onSelect={()=>onOpen('delete')}><Trash2/>{member.id?'Delete account':'Remove invitation'}</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border pt-2 text-xs text-muted-foreground">
      <span>{memberLicenseType(member.license.plan)}{licenseSource?' · '+licenseSource:''}</span>
      <span>{member.cloud.active&&member.cloud.status!=='owner'?'Cloud active':cloudAccess(member.cloud)}</span>
      {member.test&&<span className="inline-flex items-center gap-1"><FlaskConical className="size-3" aria-hidden="true"/>Test account</span>}
    </div>
  </article>;
}

export function AdminMembers({accountId,revision,onChanged,onScrollTop}:{accountId:string;revision:number;onChanged:()=>void;onScrollTop:()=>void}){
  const [filter,setFilter]=useState('all'),[sort,setSort]=useState('recent'),[offset,setOffset]=useState(0);
  const [search,setSearch]=useState(''),[query,setQuery]=useState('');
  const [selected,setSelected]=useState<{member:AdminMember;view:MemberView}|null>(null);
  const [assign,setAssign]=useState(false);
  const [marking,setMarking]=useState('');
  const [message,setMessage]=useState(''),[error,setError]=useState('');
  useEffect(()=>{
    const next=search.trim();
    if(next===query)return;
    const timer=setTimeout(()=>{setQuery(next);setOffset(0);},250);
    return ()=>clearTimeout(timer);
  },[search,query]);
  const params=new URLSearchParams({search:query,filter,sort,offset:String(offset)});
  const result=useAdminQuery<AdminPage&{members:AdminMember[]}>('/api/admin/members?'+params,revision);
  function back(){
    setAssign(false);setSelected(null);onScrollTop();
  }
  function done(text:string){
    setError('');setMessage(text);setOffset(0);onChanged();back();
  }
  async function mark(member:AdminMember){
    if(marking)return;
    setError('');setMessage('');setMarking(memberKey(member));
    try{
      await adminPost('/api/admin/test-account',{id:member.id,email:member.email,marked:!member.test});
      setMessage(member.test?'Test designation removed.':'Member marked as a test account.');
      setOffset(0);onChanged();
    }catch(err){setError((err as Error).message);}
    finally{setMarking('');}
  }
  if(selected)return <AdminMemberDetails key={memberKey(selected.member)+':'+selected.view} target={selected.member} view={selected.view}
    actorId={accountId} onBack={back} onDone={done} onActivity={onChanged}/>;
  if(assign)return <div className="space-y-3">
    <button className={adminButton} type="button" onClick={back}>Back to members</button>
    <AdminLicenseForm onDone={done}/>
  </div>;
  return <section className={adminCard+' space-y-3'} aria-label="Members registry">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">Members</h3>
      <button type="button" className={adminPrimary} onClick={()=>{setAssign(true);onScrollTop();}}>
        <Plus className="size-3.5 shrink-0" aria-hidden="true"/>Assign license
      </button>
    </header>
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative min-w-[min(15rem,100%)] flex-1">
        <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true"/>
        <Input className="h-8 pl-8 text-xs" aria-label="Search members by name or email" placeholder="Search members by name or email" value={search} onChange={e=>setSearch(e.target.value)}/>
      </label>
      <select className={adminSelect} aria-label="Sort members" value={sort} onChange={e=>{setSort(e.target.value);setOffset(0);}}>
        <option value="recent">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="name">Name</option>
        <option value="email">Email</option>
        <option value="activity">Last activity</option>
      </select>
    </div>
    <div className="flex flex-wrap gap-1.5" aria-label="Filter members">
      {filters.map(([id,label])=><button type="button" key={id} aria-pressed={filter===id}
        className={'rounded-md px-2 py-1 text-xs hover:bg-muted '+(filter===id?'bg-[var(--settings-selection)] text-[var(--settings-accent)]':'bg-muted/55')}
        onClick={()=>{setFilter(id);setOffset(0);}}>{label}</button>)}
    </div>
    {message&&<p role="status" className="text-xs text-emerald-700 dark:text-emerald-300">{message}</p>}
    {error&&<AdminError message={error}/>}
    {result.error&&<AdminError message={result.error} onRetry={result.reload}/>}
    {result.loading&&<p role="status" className="text-xs text-muted-foreground">Loading members…</p>}
    {result.data&&<div className="space-y-2.5">
      {result.data.members.map(member=><MemberCard key={memberKey(member)} member={member} marking={marking===memberKey(member)}
        onOpen={view=>{setSelected({member,view});onScrollTop();}} onMark={()=>void mark(member)}/>)}
      {result.data.members.length===0&&<p className="text-xs text-muted-foreground">No members match these filters.</p>}
      {(result.data.hasMore||result.data.offset>0)&&<AdminPagination page={result.data} label="Members pages"
        onPage={value=>{setOffset(value);onScrollTop();}}/>}
    </div>}
  </section>;
}
