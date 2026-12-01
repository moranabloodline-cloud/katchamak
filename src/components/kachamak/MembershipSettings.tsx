'use client';

import {useEffect, useState} from 'react';
import {Award, Check, Cloud, Crown, Headset, Ticket} from 'lucide-react';
import {requestJson} from '@/lib/kachamak/request-json';
import {formatCloudGb, useProjectCloudView} from './use-project-cloud-view';

type Membership = {
  edition: 'founder' | 'standard' | 'lifetime' | 'administrator' | 'manual' | 'none';
  status: 'active' | 'expired' | 'refunded' | 'revoked' | 'none';
  plan: 'lifetime' | 'timed' | 'granted' | 'none';
  expiresAt: number | null;
  founderNumber?: number | null;
  invoiceAvailable?: boolean;
  purchase?: {date:number; amountMinor:number; currency:string; licenseId:string|null};
};

const card = 'rounded-xl border border-border bg-card/60 p-3.5 text-xs';
const statusBadge = 'rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold';
const activeBadge = 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
const statuses = {active:'Active', expired:'Expired', refunded:'Refunded', revoked:'Revoked', none:'No license'};
const dateLabel = (timestamp:number) => new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(timestamp);

type CloudMembership = {
  status: string;
  active: boolean;
  paidThrough: number | null;
  scheduledCancelAt: number | null;
  manageAvailable: boolean;
} & ({accessType:'owner'; quotaBytes:number} | {accessType?:never});

const usagePercent = new Intl.NumberFormat(undefined,{style:'percent',maximumFractionDigits:1});

function CloudStorageUsage({accountId}:{accountId:string}) {
  const {view,error}=useProjectCloudView(accountId);
  const status=view?.status;
  if(error||(status&&(!status.canRead||status.quotaBytes===0)))
    return <p className="mt-3 text-muted-foreground" role="status">Cloud storage usage is temporarily unavailable.</p>;
  if(!status)return <p className="mt-3 text-muted-foreground" role="status">Loading Cloud storage usage…</p>;

  const used=formatCloudGb(status.usedBytes);
  const capacity=formatCloudGb(status.quotaBytes);
  const remaining=formatCloudGb(status.remainingBytes);
  const ratio=status.usedBytes/status.quotaBytes;
  const fill=Math.min(100,ratio*100);
  const percentage=ratio>0&&ratio<0.001?'<'+usagePercent.format(0.001):usagePercent.format(ratio);
  return <div className="mt-3 min-w-0 space-y-2">
    <p className="flex flex-wrap items-baseline gap-x-1.5">
      <strong className="text-base font-semibold">{used}</strong>
      <span className="text-muted-foreground">of {capacity} used</span>
    </p>
    <div role="meter" aria-label="Cloud storage usage" aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={fill} aria-valuetext={`${used} of ${capacity} used (${percentage}), ${remaining} available`}
      className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
      <div className="h-full rounded-full bg-[var(--settings-action)]" style={{width:`${fill}%`}}/>
    </div>
    <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
      <span className="text-muted-foreground">{percentage} used</span>
      <span>{remaining} available</span>
    </div>
  </div>;
}

function OwnerCloudCard({accountId,quotaBytes}:{accountId:string;quotaBytes:number}) {
  const details = [
    ['Access type','Owner access'],
    ['Storage capacity',formatCloudGb(quotaBytes)],
    ['Expiration','Never'],
  ];
  return <div className={card}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 font-semibold"><Cloud aria-hidden="true" className="size-4 shrink-0 text-muted-foreground"/>Draftopus Cloud</h3>
      <span className={`${statusBadge} ${activeBadge}`}>{statuses.active}</span>
    </div>
    <p className="mt-1 text-muted-foreground">Permanent Cloud access through your owner account.</p>
    <CloudStorageUsage accountId={accountId}/>
    <dl className="mt-3 divide-y divide-border border-t border-border">
      {details.map(([label,value])=><div key={label} className="settings-content-row flex items-baseline justify-between gap-3 py-2 last:pb-0">
        <dt className="text-muted-foreground">{label}</dt><dd className="min-w-0 break-words text-right font-medium">{value}</dd>
      </div>)}
    </dl>
  </div>;
}

function CloudBilling({accountId,cloud,canPurchase}:{accountId:string;cloud:CloudMembership;canPurchase:boolean}) {
  const [opening,setOpening]=useState(false);
  const [message,setMessage]=useState('');
  async function openPortal() {
    if (opening) return;
    setOpening(true);
    setMessage('');
    try {
      const {response,data}=await requestJson('/api/account/billing?offer=cloud',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'portal'}),
      });
      if (!response.ok || typeof data.url!=='string') throw new Error();
      const url=new URL(data.url);
      if (url.protocol!=='https:' || !['customer-portal.paddle.com','sandbox-customer-portal.paddle.com'].includes(url.hostname)) throw new Error();
      window.location.assign(url.href);
    } catch {
      setMessage('Could not open Paddle. Try again in a moment.');
      setOpening(false);
    }
  }
  const statusLabels:Record<string,string>={active:'Active',past_due:'Payment past due',paused:'Paused',canceled:'Canceled',expired:'Expired',none:'No subscription',refunded:'Refunded',disputed:'Payment under review',unavailable:'Temporarily unavailable'};
  return <div className={card}>
    <h3 className="font-semibold">Draftopus Cloud</h3>
    <p className="mt-1 text-muted-foreground">Optional 10 GB of project storage. €5 per month plus applicable taxes.</p>
    {cloud.active&&<CloudStorageUsage accountId={accountId}/>}
    <dl className="mt-2 space-y-1">
      <div className="flex justify-between gap-3"><dt>Subscription</dt><dd>{statusLabels[cloud.status]??'Checking subscription'}</dd></div>
      {cloud.paidThrough!=null&&<div className="flex justify-between gap-3"><dt>Paid through</dt><dd>{dateLabel(cloud.paidThrough)}</dd></div>}
      {cloud.scheduledCancelAt!=null&&<div className="flex justify-between gap-3"><dt>Cancellation takes effect</dt><dd>{dateLabel(cloud.scheduledCancelAt)}</dd></div>}
    </dl>
    {cloud.manageAvailable&&<button className="mt-3 underline underline-offset-2" type="button" disabled={opening} onClick={()=>void openPortal()}>{opening?'Opening Paddle…':'Manage subscription in Paddle'}</button>}
    {canPurchase&&<a href="/checkout?offer=cloud" className="mt-3 inline-block underline underline-offset-2">Add Draftopus Cloud</a>}
    {!cloud.manageAvailable&&!canPurchase&&cloud.status==='none'&&<p className="mt-2 text-muted-foreground">Cloud checkout is currently unavailable for this account.</p>}
    {message&&<p role="alert" className="mt-2">{message}</p>}
  </div>;
}

export function MembershipSettings({accountId}:{accountId:string}) {
  const [record,setRecord]=useState<Membership|null>(null);
  const [error,setError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const [billingAvailable,setBillingAvailable]=useState(false);
  const [cloud,setCloud]=useState<CloudMembership|null>(null);
  const [cloudPurchaseAvailable,setCloudPurchaseAvailable]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      const {response,data}=await requestJson('/api/account?include=membership',{signal:controller.signal});
      if(controller.signal.aborted)return;
      if(!response.ok||!data.membership)throw new Error();
      setRecord(data.membership);
      setBillingAvailable(data.billingAvailable===true);
      setCloud(data.cloud??null);
      setCloudPurchaseAvailable(data.cloudPurchaseAvailable===true);
      if(!data.billingAvailable||data.membership.purchase||data.membership.status==='active')return;
      // Resume confirmations when a buyer returns after closing checkout.
      const confirmation=await requestJson('/api/account/billing',{
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:'verify'}), signal:controller.signal,
      });
      if(confirmation.response.ok&&confirmation.data.state==='complete'&&!controller.signal.aborted){
        const updated=await requestJson('/api/account?include=membership',{signal:controller.signal});
        if(updated.response.ok&&updated.data.membership&&!controller.signal.aborted)setRecord(updated.data.membership);
      }
    }
    void load().catch(()=>{if(!controller.signal.aborted)setError(true);});
    return ()=>controller.abort();
  },[attempt]);

  return <section aria-labelledby="membership-title" className="space-y-3">
    <header>
      <h2 id="membership-title" className="text-base font-semibold">Membership &amp; License</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">Manage your Draftopus membership and license information.</p>
    </header>
    {record ? <>
      <MembershipCards record={record}/>
      {cloud&&(cloud.accessType==='owner'
        ? <OwnerCloudCard accountId={accountId} quotaBytes={cloud.quotaBytes}/>
        : <CloudBilling accountId={accountId} cloud={cloud} canPurchase={cloudPurchaseAvailable}/>)}
      {billingAvailable&&!record.purchase&&['none','expired','revoked'].includes(record.status)&&
        <a href="/checkout" target="_blank" rel="noopener noreferrer" className="inline-flex rounded-md bg-[var(--settings-action)] px-3 py-2 text-xs font-semibold text-[var(--settings-action-text)]">View lifetime license</a>}
      {record.invoiceAvailable&&<div className={card}>
        <h3 className="mb-2 font-semibold">Purchase information</h3>
        <a target="_blank" rel="noopener noreferrer" className="underline underline-offset-2" href="/api/account/billing?action=invoice">Download Paddle invoice (PDF)</a>
      </div>}
    </> : error ? <div className={card}>
      <p role="alert">Could not load your membership information.</p>
      <button type="button" className="mt-2 rounded-md border border-border bg-muted px-2.5 py-1.5 hover:bg-card" onClick={()=>{setError(false);setAttempt(n=>n+1);}}>Retry</button>
    </div> : <p role="status" className={card}>Loading membership…</p>}
    <div className={card}>
      <h3 className="font-semibold">Membership support</h3>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-[1_1_15rem] text-muted-foreground">Need help with your license, payment or subscription?</p>
        <a href="/support" className="ml-auto inline-flex max-w-full items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 font-medium hover:bg-muted">
          <Headset aria-hidden="true" className="size-3.5 shrink-0"/>Contact support
        </a>
      </div>
    </div>
  </section>;
}

function MembershipCards({record}:{record:Membership}) {
  const {edition,status,plan,expiresAt,founderNumber,purchase}=record;
  const founder=edition==='founder', standard=edition==='standard', active=status==='active';
  const lifetime=plan==='lifetime';
  const title=founder?"Founder's Edition":standard?'Standard Edition':edition==='lifetime'?'Draftopus Lifetime':edition==='administrator'?'Administrator access':edition==='manual'&&plan!=='none'?'Manually granted access':'No active membership';
  const Icon=founder?Crown:standard||edition==='lifetime'?Award:Ticket;
  const details=[
    ['Product','Draftopus'],
    ...(edition==='lifetime'?[]:[['Edition',founder?'Founder':standard?'Standard':edition==='administrator'?'Administrator':edition==='manual'?'Manual grant':'—']]),
    ['License type',lifetime?'Lifetime':plan==='timed'?'Time-limited':'—'],
    ...(purchase?[
      ['Payment type','One-time purchase'],
      ['Purchase price',purchasePrice(purchase)],
      ['Purchase date',dateLabel(purchase.date)],
      ...(purchase.licenseId?[['License ID',purchase.licenseId]]:[]),
    ]:edition==='manual'||edition==='administrator'?[['Source',edition==='manual'?'Administrator grant':'Owner access']]:[]),
    ...(founder&&founderNumber!=null?[['Founder number',`#${String(founderNumber).padStart(4,'0')} of 500`]]:[]),
    ['Expiration',expiresAt?dateLabel(expiresAt):lifetime?'Never':'—'],
  ];
  const benefits=['Full access to Draftopus',...(lifetime?['Lifetime application access','No mandatory subscription']:[]),...(founder?['Founder recognition']:[])];
  const subtitle=lifetime?'Lifetime membership':plan==='timed'?'Time-limited license':'';
  const message=active
    ? founder?'Thank you for being one of the first 500 writers to support Draftopus.'
      : standard||edition==='lifetime'?'Your lifetime license includes the full Draftopus writing workspace.'
      : edition==='administrator'?'Lifetime access through your administrator account.'
      : lifetime?'Lifetime access granted by the Draftopus administrator.':'Access granted by the Draftopus administrator.'
    : status==='none'?'Contact the Draftopus administrator for membership support.'
      : `This license has been ${status}.`;
  return <>
    <div className={`${card} ${founder?'border-[color-mix(in_srgb,var(--settings-accent)_35%,transparent)] bg-[var(--settings-selection)]':''}`}>
      <div className="flex items-center justify-between gap-2">
        <Icon aria-hidden="true" className={`size-5 ${founder?'text-[var(--settings-accent)]':'text-muted-foreground'}`}/>
        <span className={`${statusBadge} ${active?activeBadge:'bg-muted text-muted-foreground'}`}>{statuses[status]}</span>
      </div>
      <h3 className={`mt-2 text-base font-semibold ${founder?'text-[var(--settings-accent)]':''}`}>{title}</h3>
      {subtitle&&<p className="mt-1 text-muted-foreground">{subtitle}</p>}
      <div className="mt-3 space-y-1.5 border-t border-border pt-3">
        <p>{message}</p>
        {active&&purchase&&<p className="text-muted-foreground">No recurring payments. No expiration.</p>}
      </div>
    </div>
    {edition!=='none'&&<div className={card}>
      <h3 className="mb-1 font-semibold">License details</h3>
      <dl className="divide-y divide-border">
        {details.map(([label,value])=><div key={label} className="settings-content-row flex items-baseline justify-between gap-3 py-2 last:pb-0">
          <dt className="text-muted-foreground">{label}</dt><dd className="min-w-0 break-words text-right font-medium">{value}</dd>
        </div>)}
      </dl>
    </div>}
    {active&&<div className={card}>
      <h3 className="mb-2 font-semibold">Membership benefits</h3>
      <ul className="space-y-2">{benefits.map(benefit=><li key={benefit} className="flex items-center gap-2">
        <Check aria-hidden="true" className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"/>{benefit}
      </li>)}</ul>
    </div>}
  </>;
}

function purchasePrice({amountMinor,currency}:NonNullable<Membership['purchase']>) {
  const format=new Intl.NumberFormat(undefined,{style:'currency',currency});
  return format.format(amountMinor/10**(format.resolvedOptions().maximumFractionDigits??2));
}
