'use client';

import {useEffect,useState,type ReactNode} from 'react';
import {requestJson} from '@/lib/kachamak/request-json';
import {formatCloudGb} from './use-project-cloud-view';

export const adminCard='min-w-0 rounded-xl border border-border bg-card/60 p-3.5';
export const adminButton='inline-flex max-w-full items-center justify-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50';
export const adminPrimary=adminButton+' border-transparent bg-[var(--settings-action)] text-[var(--settings-action-text)] hover:bg-[var(--settings-action)] hover:opacity-90';
export const adminSelect='max-w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs';
export const adminRed='text-red-700 dark:text-red-300';
export const adminUnknown='Not available';
export const cloudGb=(n:number|null|undefined)=>typeof n==='number'&&Number.isFinite(n)?formatCloudGb(n):adminUnknown;
const dateFormat=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});
export function adminDate(value:number|string|null|undefined){
  if(value==null)return adminUnknown;
  const date=new Date(value);
  return Number.isFinite(date.getTime())?dateFormat.format(date):adminUnknown;
}
export function adminMoney(amount:number,currency:string){
  try{
    const format=new Intl.NumberFormat(undefined,{style:'currency',currency});
    return format.format(amount/10**(format.resolvedOptions().maximumFractionDigits??2));
  }catch{return adminUnknown;}
}
export type AuditEvent={id:string;actor:string;target:string;action:string;detail:string;created_at:number};
export type AdminStats={registeredMembers:number;activeLicenses:number;payingCustomers:number;grantedLicenses:number;
  cloudSubscribers:number;awaitingFirstSignIn:number;activeInLastSevenDays:number;testAccounts:number};
export type AdminOverview={stats:AdminStats;events:AuditEvent[]};
export type AdminPage={offset:number;pageSize:number;hasMore:boolean};
export type AdminMember={
  id:string|null;email:string;displayName:string;status:string;source:string;
  registeredAt:number|null;lastActivityAt:number|null;owner:boolean;test:boolean;
  license:{plan:string|null;status:string|null;source:string|null;expiresAt:number|null;grant:string|null;grantExpiresAt:number|null};
  purchase:{date:number;amountMinor:number;currency:string;licenseId:string|null;test:boolean}|null;
  cloud:{status:string;active:boolean;paidThrough:number|null;scheduledCancelAt:number|null;quotaBytes:number};
  actions:{manage:boolean;revoke:boolean;suspend:boolean;send:boolean;test:boolean;delete:boolean};
  deleteBlock:string|null;
};
export type MemberUsage={configured:boolean;active:boolean;subscriptionStatus:string;accessType?:'owner';
  usedBytes:number|null;historyBytes:number|null;projectCount:number|null;lastCommitAt:string|null;
  noticeDeliveredAt:number|null;deleteNotBefore:number|null;recoveryUntil:number|null};
export const memberName=(member:AdminMember)=>member.displayName||member.email;
const licensePlans:Record<string,string>={lifetime:'Lifetime',timed:'Time-limited',granted:'Granted access',none:'No license'};
const licenseSources:Record<string,string>={owner:'Owner access',purchase:'Purchased',grant:'Granted',legacy:'Legacy access','test-purchase':'Test checkout'};
export const memberLicenseType=(plan:string|null)=>plan?licensePlans[plan]??adminUnknown:'No license';
export const memberLicenseSource=(source:string|null)=>source?licenseSources[source]??adminUnknown:adminUnknown;
export const plainLabel=(name:string)=>name.replace(/[_\.]/g,' ').replace(/^./,s=>s.toUpperCase());
export function accountStatus(member:AdminMember){
  if(member.status==='deleting')return 'Deletion queued';
  if(member.status==='suspended')return 'Suspended';
  return member.id ? (member.status==='active'?'Active':adminUnknown) : 'Awaiting first sign-in';
}
export function cloudAccess(cloud:AdminMember['cloud']){
  if(cloud.status==='owner')return 'Owner access · Active';
  if(cloud.active)return 'Active';
  return cloud.status==='none'?'No subscription':plainLabel(cloud.status);
}

export async function adminApi<T>(path:string, options?:RequestInit):Promise<T>{
  const {response,data}=await requestJson(path,{cache:'no-store',...options});
  if(!response.ok)throw new Error(data.error||'The request could not be completed.');
  return data as T;
}
export const adminPost=<T,>(path:string, body:unknown, accountId?:string)=>adminApi<T>(path,{
  method:'POST',headers:{'Content-Type':'application/json',...(accountId?{'X-Draftopus-Account':accountId}:{})},
  body:JSON.stringify(body),
});
export function useAdminQuery<T>(path:string|null, revision=0) {
  const [attempt,setAttempt]=useState(0);
  const [state,setState]=useState<{path:string;revision:number;attempt:number;data?:T;error?:string}|null>(null);
  useEffect(()=>{
    if(!path)return;
    const controller=new AbortController();
    const request={path,revision,attempt};
    void adminApi<T>(path,{signal:controller.signal}).then(data=>{
      if(!controller.signal.aborted)setState({...request,data});
    },error=>{
      if(!controller.signal.aborted)setState({...request,error:error instanceof Error?error.message:'The request could not be completed.'});
    });
    return ()=>controller.abort();
  },[path,revision,attempt]);
  const current=state?.path===path?state:null;
  const loading=!!path&&(!current||current.revision!==revision||current.attempt!==attempt);
  return {data:current?.data,error:loading?undefined:current?.error,loading,reload:()=>setAttempt(value=>value+1)};
}

export function AdminError({message,onRetry}:{message:string;onRetry?:()=>void}){
  return <div className={adminCard+' flex flex-wrap items-center justify-between gap-2 text-xs '+adminRed} role="alert">
    <p>{message}</p>{onRetry&&<button className={adminButton} type="button" onClick={onRetry}>Retry</button>}
  </div>;
}
export function AdminDetails({rows}:{rows:[string,ReactNode][]}){
  return <dl className="divide-y divide-border border-t border-border text-xs">
    {rows.map(([label,value])=><div key={label} className="settings-content-row flex items-baseline justify-between gap-2 py-2">
      <dt className="text-muted-foreground">{label}</dt><dd className="min-w-0 text-right">{value??adminUnknown}</dd>
    </div>)}
  </dl>;
}
export function AdminPagination({page,label,onPage}:{page:AdminPage;label:string;onPage:(offset:number)=>void}){
  return <nav className="flex flex-wrap items-center justify-between gap-2 text-xs" aria-label={label}>
    <span className="text-muted-foreground">Page {Math.floor(page.offset/page.pageSize)+1}</span>
    <div className="flex flex-wrap gap-2">
      <button className={adminButton} type="button" disabled={page.offset===0} onClick={()=>onPage(Math.max(0,page.offset-page.pageSize))}>Previous</button>
      <button className={adminButton} type="button" disabled={!page.hasMore} onClick={()=>onPage(page.offset+page.pageSize)}>Next</button>
    </div>
  </nav>;
}
