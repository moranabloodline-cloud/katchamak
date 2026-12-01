'use client';

import {useState} from 'react';
import {Activity,Cloud,FlaskConical,Gift,ShoppingBag,Ticket,UserRoundPlus,UsersRound} from 'lucide-react';
import {Input} from '@/components/ui/input';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {AdminDemoProject} from './AdminDemoProject';
import {AdminMembers} from './AdminMembers';
import {
  AdminDetails,AdminError,AdminPagination,adminButton,adminCard,adminDate,adminSelect,adminUnknown,cloudGb,plainLabel,useAdminQuery,
  type AdminOverview,type AdminPage,type AdminStats,type AuditEvent,
} from './administration-shared';

type Capacity={configured:boolean;warning:boolean;transferWarning:boolean;growthWarning:boolean;historyWarning:boolean;
  storageBytes:number;capacityBytes:number;warningPercent:number;historyBytes:number;growthBytes:number|null;
  projectDownloads30d:number;egressBudget:number;databaseBytes:number;pendingUploads:number;garbageObjects:number};
const sections=[['overview','Overview'],['members','Members'],['cloud','Cloud'],['demo','Demo'],['activity','Activity']] as const;
const statistics=[
  ['registeredMembers','Registered members',UsersRound],
  ['activeLicenses','Active licenses',Ticket],
  ['payingCustomers','Paying customers',ShoppingBag],
  ['grantedLicenses','Granted licenses',Gift],
  ['cloudSubscribers','Cloud subscribers',Cloud],
  ['awaitingFirstSignIn','Awaiting first sign-in',UserRoundPlus],
  ['activeInLastSevenDays','Active in last 7 days',Activity],
  ['testAccounts','Test accounts',FlaskConical],
] as const;

function eventData(event:AuditEvent):Record<string,unknown>{
  try{const parsed=JSON.parse(event.detail);return parsed&&typeof parsed==='object'?parsed:{};}
  catch{return {};}
}
function eventTitle(event:AuditEvent){
  const detail=eventData(event);
  if(event.action==='license'){
    if(detail.plan==='none')return 'Granted license revoked';
    if(detail.plan==='lifetime')return 'Lifetime license assigned';
    return detail.plan==='timed'?'Time-limited license assigned':'License updated';
  }
  if(event.action==='status')return detail.status==='suspended'?'Account suspended':detail.status==='active'?'Account restored':'Account status updated';
  const labels:Record<string,string>={
    'access-link':'Access link sent','demo.publish':'Demo published','gmail.connect':'Gmail sender connected',
    'account.test_marked':'Test designation added','account.test_removed':'Test designation removed',
    'account.deletion_queued':'Account deletion queued','account.deleted':'Account deleted','invitation.deleted':'Invitation removed',
  };
  return labels[event.action]??plainLabel(event.action);
}
function eventDescription(event:AuditEvent){
  const detail=eventData(event);
  if(typeof detail.expiresAt==='number')return 'Expires '+adminDate(detail.expiresAt);
  if(event.action==='demo.publish'&&typeof detail.chapterCount==='number')return detail.chapterCount+' Timeline events';
  if(event.action==='account.deletion_queued')return 'Access locked while cleanup runs.';
  if(event.action==='invitation.deleted')return 'Assigned access removed and Sites import suppressed.';
  return null;
}
function technicalDetail(event:AuditEvent){
  try{return JSON.stringify(JSON.parse(event.detail),null,2);}
  catch{return event.detail;}
}

const digits=new Intl.NumberFormat();
function CountGrid({stats,loading}:{stats?:AdminStats;loading:boolean}){
  return <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2">
    {statistics.map(([key,label,Icon])=><div key={key} className={adminCard+' space-y-1.5'}>
      <Icon className="size-4 text-muted-foreground" aria-hidden="true"/>
      <p className="text-lg leading-tight font-semibold tabular-nums">{typeof stats?.[key]==='number'?digits.format(stats[key]):loading?'—':adminUnknown}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>)}
  </div>;
}

const percentage=new Intl.NumberFormat(undefined,{style:'percent',maximumFractionDigits:1});
function CapacityMeter({used,total,label}:{used:number;total:number;label:string}){
  const ratio=used/total;
  const fill=Math.max(0,Math.min(100,ratio*100));
  return <div className="space-y-2">
    <p className="flex flex-wrap items-baseline gap-1.5 text-xs">
      <strong className="text-base font-semibold">{cloudGb(used)}</strong>
      <span className="text-muted-foreground">of {cloudGb(total)} used</span>
    </p>
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={fill}
      aria-valuetext={percentage.format(ratio)+' used'} className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
      <div className="h-full rounded-full bg-[var(--settings-action)]" style={{width:fill+'%'}}/>
    </div>
    <p className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span>{percentage.format(ratio)} used</span><span>{cloudGb(Math.max(0,total-used))} available</span>
    </p>
  </div>;
}

function CapacityCard({data,loading,error,reload}:{data?:Capacity;loading:boolean;error?:string;reload:()=>void}){
  const measured=data?.configured&&Number.isFinite(data.storageBytes)&&data.capacityBytes>0;
  return <section className={adminCard+' space-y-2.5'} aria-label="Shared Cloud capacity">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">Shared Cloud capacity</h3>
      <button className={adminButton} type="button" onClick={reload} disabled={loading}>{loading?'Checking…':'Check capacity'}</button>
    </header>
    {measured?<CapacityMeter used={data.storageBytes} total={data.capacityBytes} label="Shared Cloud capacity used"/>
      :<p className="text-xs text-muted-foreground">{loading?'Loading capacity…':adminUnknown}</p>}
    {error&&<p className="text-xs text-muted-foreground" role="alert">Capacity could not be verified. Try again shortly.</p>}
  </section>;
}
function CloudOperations({capacity,subscribers}:{capacity?:Capacity;subscribers?:number}){
  const data=capacity?.configured?capacity:null;
  const space=data&&Number.isFinite(data.storageBytes)&&data.capacityBytes>0;
  const cells:[string,string|number][]=[
    ['Total storage capacity',cloudGb(data?.capacityBytes)],['Used storage',cloudGb(data?.storageBytes)],
    ['Available storage',cloudGb(space?Math.max(0,data!.capacityBytes-data!.storageBytes):null)],
    ['Version history storage',cloudGb(data?.historyBytes)],['Cloud subscribers',subscribers??adminUnknown],
    ['Database size',cloudGb(data?.databaseBytes)],['Pending uploads',data?.pendingUploads??adminUnknown],
    ['Objects awaiting cleanup',data?.garbageObjects??adminUnknown],
  ];
  return <>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2">
      {cells.map(([label,value])=><div key={label} className={adminCard+' space-y-1'}>
        <p className="text-base font-semibold tabular-nums">{value}</p><p className="text-xs text-muted-foreground">{label}</p>
      </div>)}
    </div>
    <section className={adminCard+' space-y-2.5'} aria-label="Cloud data transfer">
      <h3 className="text-sm font-semibold">Data transfer</h3>
      <p className="text-xs text-muted-foreground">Project downloads in the last 30 days</p>
      {data&&Number.isFinite(data.projectDownloads30d)&&data.egressBudget>0
        ?<CapacityMeter used={data.projectDownloads30d} total={data.egressBudget} label="Cloud transfer budget used"/>
        :<p className="text-xs text-muted-foreground">{adminUnknown}</p>}
    </section>
    <section className={adminCard+' space-y-2.5'} aria-label="Cloud capacity warnings">
      <h3 className="text-sm font-semibold">Capacity warnings</h3>
      {data?.warning?<ul className="ml-4 list-disc space-y-1 text-xs text-amber-800 dark:text-amber-300" role="status">
        {data.storageBytes>=data.capacityBytes*data.warningPercent/100&&<li>Shared storage has reached {data.warningPercent}% of capacity.</li>}
        {data.transferWarning&&<li>Project downloads have reached 85% of the transfer budget.</li>}
        {data.growthWarning&&<li>Storage grew by at least 10% of capacity since the last daily measurement.</li>}
        {data.historyWarning&&<li>Version history occupies at least 25% of capacity.</li>}
      </ul>:<p className="text-xs text-muted-foreground">{data?'No active capacity warnings.':adminUnknown}</p>}
      {data?.growthBytes!=null&&<AdminDetails rows={[[ 'Storage change since last daily measurement',cloudGb(data.growthBytes) ]]}/>}
    </section>
  </>;
}

function RecentActivity({events,onShowAll}:{events?:AuditEvent[];onShowAll:()=>void}){
  return <section className={adminCard+' space-y-2.5'}>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">Recent activity</h3>
      <button type="button" className={adminButton} onClick={onShowAll}>View activity</button>
    </header>
    {events?.length?<ul className="divide-y divide-border border-t border-border text-xs">
      {events.map(event=><li key={event.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5">
        <span className="font-medium">{eventTitle(event)}</span>
        <span className="text-muted-foreground">{adminDate(event.created_at)}</span>
      </li>)}
    </ul>:<p className="text-xs text-muted-foreground">{events?'No recorded activity.':adminUnknown}</p>}
  </section>;
}
const auditColumns=['Date and time','Action','Account','Details'];
function AdminActivity({revision,onScrollTop}:{revision:number;onScrollTop:()=>void}){
  const [search,setSearch]=useState(''),[query,setQuery]=useState(''),[action,setAction]=useState(''),[offset,setOffset]=useState(0);
  const params=new URLSearchParams({page:'1',search:query,action,offset:String(offset)});
  const result=useAdminQuery<AdminPage&{events:AuditEvent[];actions:string[]}>('/api/admin/audit?'+params,revision);
  const availableActions=result.data?.actions??(action?[action]:[]);
  return <section className={adminCard+' space-y-3'} aria-label="Administrator activity">
    <h3 className="text-sm font-semibold">Activity</h3>
    <form className="flex flex-wrap items-center gap-2" onSubmit={e=>{e.preventDefault();setQuery(search.trim());setOffset(0);}}>
      <Input className="h-8 min-w-[min(12rem,100%)] flex-1 text-xs" aria-label="Search activity" placeholder="Search activity" value={search} onChange={e=>setSearch(e.target.value)}/>
      <select className={adminSelect} value={action} aria-label="Filter by action" onChange={e=>{setAction(e.target.value);setOffset(0);}}>
        <option value="">All actions</option>{availableActions.map(item=><option key={item} value={item}>{plainLabel(item)}</option>)}
      </select>
      <button type="submit" className={adminButton}>Search</button>
    </form>
    {result.error&&<AdminError message={result.error} onRetry={result.reload}/>}
    {result.loading&&<p className="text-xs text-muted-foreground" role="status">Loading activity…</p>}
    {result.data&&<>
      {result.data.events.length?<table className="admin-activity-table w-full table-fixed text-left text-xs">
        <thead><tr>{auditColumns.map(label=><th key={label} scope="col" className="px-2 py-2 font-medium text-muted-foreground">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-border border-t border-border">
          {result.data.events.map(event=><tr key={event.id} className="align-top">
            <td data-label={auditColumns[0]} className="px-2 py-2.5 text-muted-foreground">{adminDate(event.created_at)}</td>
            <td data-label={auditColumns[1]} className="px-2 py-2.5 font-medium">{eventTitle(event)}</td>
            <td data-label={auditColumns[2]} className="px-2 py-2.5 break-all">{event.target}</td>
            <td data-label={auditColumns[3]} className="px-2 py-2.5">
              <div className="min-w-0 space-y-1">
                {eventDescription(event)&&<p>{eventDescription(event)}</p>}
                <details>
                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Technical details</summary>
                  <p className="mt-1 break-all">Actor {event.actor}</p>
                  <pre className="mt-1 whitespace-pre-wrap wrap-anywhere text-[0.6875rem]">{technicalDetail(event)}</pre>
                </details>
              </div>
            </td>
          </tr>)}
        </tbody>
      </table>:<p className="text-xs text-muted-foreground">No recorded activity matches these filters.</p>}
      {(result.data.hasMore||result.data.offset>0)&&<AdminPagination page={result.data} label="Activity pages" onPage={next=>{setOffset(next);onScrollTop();}}/>}
    </>}
  </section>;
}

export function AdministrationSettings({accountId,onOpenDemo,onScrollTop}:{accountId:string;onOpenDemo:()=>void;onScrollTop:()=>void}){
  const [section,setSection]=useState('overview'),[revision,setRevision]=useState(0);
  const showStats=section==='overview'||section==='cloud';
  const overview=useAdminQuery<AdminOverview>(showStats?'/api/admin/overview':null,revision);
  const capacity=useAdminQuery<Capacity>(showStats?'/api/admin/cloud-capacity':null);
  function select(page:string){setSection(page);onScrollTop();}
  const onChanged=()=>setRevision(value=>value+1);
  return <section aria-labelledby="administration-title" className="space-y-3">
    <header>
      <h2 id="administration-title" className="text-base font-semibold">Administration</h2>
      <p className="mt-1 text-xs text-muted-foreground">Manage members, licenses and platform resources.</p>
    </header>
    <Tabs value={section} onValueChange={select} className="min-w-0 gap-3">
      <TabsList aria-label="Administration sections" className="h-auto w-full flex-wrap justify-start gap-1 rounded-none border-b border-border bg-transparent px-0 pt-0 pb-3">
        {sections.map(([id,label])=><TabsTrigger key={id} value={id} className="h-auto flex-none rounded-md border-none px-1.5 py-1.5 text-xs shadow-none data-[state=active]:bg-[var(--settings-selection)] data-[state=active]:text-[var(--settings-accent)] data-[state=active]:shadow-none dark:data-[state=active]:bg-[var(--settings-selection)] dark:data-[state=active]:text-[var(--settings-accent)]">{label}</TabsTrigger>)}
      </TabsList>
      <TabsContent value="overview" className="min-w-0 space-y-3">
        {overview.error&&<AdminError message={overview.error} onRetry={overview.reload}/>}
        <CountGrid stats={overview.data?.stats} loading={overview.loading}/>
        <CapacityCard {...capacity}/>
        <RecentActivity events={overview.data?.events} onShowAll={()=>select('activity')}/>
      </TabsContent>
      <TabsContent value="members" className="min-w-0">
        <AdminMembers accountId={accountId} revision={revision} onChanged={onChanged} onScrollTop={onScrollTop}/>
      </TabsContent>
      <TabsContent value="cloud" className="min-w-0 space-y-3">
        <CapacityCard {...capacity}/>
        {overview.error&&<AdminError message={overview.error} onRetry={overview.reload}/>}
        <CloudOperations capacity={capacity.data} subscribers={overview.data?.stats.cloudSubscribers}/>
      </TabsContent>
      <TabsContent value="demo" className="min-w-0">
        {process.env.NEXT_PUBLIC_KATCHAMAK_DESKTOP!=='1'?<AdminDemoProject onOpen={onOpenDemo}/>
          :<p className="text-xs text-muted-foreground">Demo publishing is available in the web app.</p>}
      </TabsContent>
      <TabsContent value="activity" className="min-w-0"><AdminActivity revision={revision} onScrollTop={onScrollTop}/></TabsContent>
    </Tabs>
  </section>;
}
