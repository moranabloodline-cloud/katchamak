'use client';

import {useState,type FormEvent} from 'react';
import {ArrowLeft,Trash2} from 'lucide-react';
import {Input} from '@/components/ui/input';
import {SendAccessLink} from './SendAccessLink';
import {
  AdminDetails,AdminError,accountStatus,adminButton,adminCard,adminDate,adminMoney,adminPost,adminPrimary,adminRed,
  adminSelect,adminUnknown,cloudAccess,cloudGb,memberLicenseSource,memberLicenseType,memberName,plainLabel,useAdminQuery,
  type AdminMember,type MemberUsage,
} from './administration-shared';

export type MemberView='details'|'cloud'|'license'|'send'|'revoke'|'suspend'|'delete';

export function AdminLicenseForm({member,onDone}:{member?:AdminMember;onDone:(message:string)=>void}){
  const [email,setEmail]=useState(member?.email??'');
  const [plan,setPlan]=useState(member?.license.grant==='timed'?'timed':'lifetime');
  const expiry=member?.license.grantExpiresAt;
  const [date,setDate]=useState(expiry?new Date(expiry-new Date(expiry).getTimezoneOffset()*60_000).toISOString().slice(0,10):'');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy)return;
    const expiresOn=new FormData(event.currentTarget).get('expiresOn');
    setBusy(true);setError('');
    try{
      const {license,registered}=await adminPost<{license:{email:string;plan:string};registered:boolean}>('/api/admin/license',{
        email:email.trim(),plan,expiresAt:plan==='timed'&&typeof expiresOn==='string'?new Date(expiresOn+'T23:59:59').getTime():undefined,
        ...(member?{id:member.id}:{}),
      });
      onDone((license.plan==='lifetime'?'Lifetime':'Time-limited')+' license saved for '+license.email+
        (registered?'.':'. Ready for their first sign-in.'));
    }catch(err){setError((err as Error).message);}
    finally{setBusy(false);}
  }
  return <form className={adminCard+' space-y-3'} onSubmit={event=>void save(event)}>
    <h4 className="text-sm font-semibold">{member?'Manage license':'Assign license'}</h4>
    <p className="text-xs text-muted-foreground">You can assign a license before the member signs in for the first time.</p>
    <label className="grid gap-1 text-xs">Draftopus account email
      <Input type="email" required maxLength={254} value={email} readOnly={!!member} onChange={e=>setEmail(e.target.value)}/>
    </label>
    <label className="grid gap-1 text-xs">License type
      <select className={adminSelect} value={plan} onChange={e=>setPlan(e.target.value)}>
        <option value="lifetime">Lifetime</option><option value="timed">Time-limited</option>
      </select>
    </label>
    {plan==='timed'&&<label className="grid gap-1 text-xs">Expiry date
      <Input name="expiresOn" type="date" required value={date} onChange={e=>setDate(e.target.value)}/>
    </label>}
    {error&&<p role="alert" className={'text-xs '+adminRed}>{error}</p>}
    <button className={adminPrimary} disabled={busy} type="submit">{busy?'Saving…':'Apply license'}</button>
  </form>;
}

function AdminDeletionForm({member,actorId,onDone}:{member:AdminMember;actorId:string;onDone:(message:string)=>void}){
  const [confirmation,setConfirmation]=useState('');
  const [challenge,setChallenge]=useState('');
  const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function verify(action:'start'|'confirm'){
    if(busy||confirmation!=='DELETE')return;
    setBusy(true);setError('');
    try{
      const result=await adminPost<{challenge?:string;accepted?:boolean;queued?:boolean}>('/api/admin/account-deletion',{
        action,confirmation,id:member.id,email:member.email,...(action==='confirm'?{challenge,code}:{}),
      },actorId);
      if(action==='start'&&result.challenge){setChallenge(result.challenge);setCode('');}
      else if(result.accepted)onDone(result.queued?'Deletion queued. The account is locked while cleanup runs.':'The invitation and assigned access were removed.');
      else throw new Error('The verification request could not be confirmed.');
    }catch(err){setError((err as Error).message);}
    finally{setBusy(false);}
  }
  return <form className="space-y-3 rounded-xl border border-red-500/30 bg-red-500/5 p-3.5" onSubmit={event=>{
    event.preventDefault();void verify(challenge?'confirm':'start');
  }}>
    <h4 className={'flex items-center gap-1.5 text-sm font-semibold '+adminRed}><Trash2 className="size-4 shrink-0" aria-hidden="true"/>
      {member.id?'Delete account':'Remove pending invitation'}
    </h4>
    <p className="text-xs">{member.id
      ? 'This permanently removes the Draftopus account, assigned access and all of its Cloud data. Any linked test subscription must be canceled before cleanup. Projects stored on the member’s device are kept. Financial records are retained.'
      : 'This removes the invitation and assigned license. Sites invitation imports will skip this address.'}
    </p>
    <label className="grid gap-1 text-xs">Type DELETE to confirm
      <Input value={confirmation} onChange={e=>setConfirmation(e.target.value)} autoComplete="off" required/>
    </label>
    {challenge&&<>
      <p className="text-xs text-muted-foreground" role="status">Enter the eight-digit code sent to your administrator email. It expires in five minutes.</p>
      <label className="grid gap-1 text-xs">Administrator verification code
        <Input value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,8))} inputMode="numeric" autoComplete="one-time-code" required/>
      </label>
    </>}
    {error&&<p className={'text-xs '+adminRed} role="alert">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <button className={adminButton+' border-red-500/30 bg-red-500/10 '+adminRed}
        disabled={busy||confirmation!=='DELETE'||!!challenge&&code.length!==8} type="submit">
        {busy?'Verifying…':challenge?'Confirm permanent deletion':'Send verification code'}
      </button>
      {challenge&&<button className={adminButton} type="button" disabled={busy||confirmation!=='DELETE'} onClick={()=>void verify('start')}>Request new code</button>}
    </div>
  </form>;
}

function ConfirmMemberAction({member,view,onDone}:{member:AdminMember;view:'suspend'|'revoke';onDone:(message:string)=>void}){
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const revoke=view==='revoke',restore=member.status==='suspended';
  const action=revoke?'Revoke granted license':restore?'Restore account':'Suspend account';
  async function confirm(){
    if(busy)return;
    setBusy(true);setError('');
    try{
      await adminPost(revoke?'/api/admin/license':'/api/admin/status',{
        email:member.email,id:member.id,...(revoke?{plan:'none'}:{status:restore?'active':'suspended'}),
      });
      onDone(revoke?'Granted license revoked.':restore?'Account restored.':'Account suspended.');
    }catch(err){setError((err as Error).message);}
    finally{setBusy(false);}
  }
  return <div className={adminCard+' space-y-2'}>
    <h4 className="text-sm font-semibold">{action}</h4>
    <p className="text-xs text-muted-foreground">{revoke
      ? 'This removes the assigned license. Purchased access and payment records are kept.'
      : restore?'Restore access according to this member’s current license.':'This blocks Draftopus access. Licenses, billing records and projects are kept.'}</p>
    <button className={adminButton+(restore?'':' '+adminRed)} disabled={busy} type="button" onClick={()=>void confirm()}>{busy?'Saving…':action}</button>
    {error&&<p className={'text-xs '+adminRed} role="alert">{error}</p>}
  </div>;
}

function MemberCloudDetails({member,usage,loading,error,retry}:{member:AdminMember;usage?:MemberUsage;loading:boolean;error?:string;retry:()=>void}){
  const cloud=usage?.configured?usage:null;
  return <section className={adminCard+' space-y-2'} aria-label="Member Cloud usage">
    <h4 className="text-sm font-semibold">Draftopus Cloud</h4>
    <AdminDetails rows={[
      ['Cloud access status',cloudAccess(member.cloud)],
      ['Cloud storage usage',cloudGb(cloud?.usedBytes)],
      ['Version history storage',cloudGb(cloud?.historyBytes)],
      ['Number of Cloud projects',cloud?.projectCount],
      ['Last Cloud synchronization',adminDate(cloud?.lastCommitAt)],
      ...(member.cloud.paidThrough!=null?[['Paid through',adminDate(member.cloud.paidThrough)] as [string,string]]:[]),
      ...(member.cloud.scheduledCancelAt!=null?[['Cancellation takes effect',adminDate(member.cloud.scheduledCancelAt)] as [string,string]]:[]),
    ]}/>
    {loading&&<p className="text-xs text-muted-foreground" role="status">Loading Cloud usage…</p>}
    {error&&<AdminError message={error} onRetry={retry}/>}
    {usage?.recoveryUntil&&<p className="text-xs">Recovery period through {adminDate(usage.recoveryUntil)}.</p>}
    {usage?.deleteNotBefore&&<p className="text-xs">Warning confirmed {adminDate(usage.noticeDeliveredAt)}. Earliest manual review {adminDate(usage.deleteNotBefore)}. Check the creation and entitlement history of each Cloud copy before considering removal.</p>}
  </section>;
}

export function AdminMemberDetails({target,view,actorId,onBack,onDone,onActivity}:{target:AdminMember;view:MemberView;actorId:string;onBack:()=>void;onDone:(message:string)=>void;onActivity:()=>void}){
  const params=new URLSearchParams({email:target.email});
  if(target.id)params.set('id',target.id);
  const memberQuery=useAdminQuery<{member:AdminMember}>('/api/admin/member?'+params);
  const member=memberQuery.data?.member;
  const usage=useAdminQuery<MemberUsage>(member?.id&&['details','cloud','delete'].includes(view)
    ? '/api/admin/cloud-usage?account='+encodeURIComponent(member.id):null);
  const purchase=member?.purchase;
  return <div className="space-y-3">
    <button className={adminButton} type="button" onClick={onBack}><ArrowLeft className="size-3.5 shrink-0" aria-hidden="true"/>Back to members</button>
    {memberQuery.loading&&<p role="status" className="text-xs text-muted-foreground">Loading account details…</p>}
    {memberQuery.error&&<AdminError message={memberQuery.error} onRetry={memberQuery.reload}/>}
    {member&&!memberQuery.loading&&<>
      <section className={adminCard+' space-y-2'}>
        <h3 className="text-sm font-semibold">{memberName(member)}</h3>
        <AdminDetails rows={[
          ['Display name',member.displayName||adminUnknown],
          ['Email',member.email],['Account ID',member.id],['Account status',accountStatus(member)],
          ['Registration date',adminDate(member.registeredAt)],['Last recorded activity',adminDate(member.lastActivityAt)],
          ['License type',memberLicenseType(member.license.plan)],
          ['License status',member.license.status?plainLabel(member.license.status):'No license'],
          ['License source',memberLicenseSource(member.license.source)],
          ...(member.license.expiresAt!=null?[['License expiration',adminDate(member.license.expiresAt)] as [string,string]]:[]),
          ...(member.test?[['Designation','Test account'] as [string,string]]:[]),
        ]}/>
      </section>
      {purchase&&<section className={adminCard+' space-y-2'}>
        <h4 className="text-sm font-semibold">Purchase information</h4>
        <AdminDetails rows={[
          ['Purchase date',adminDate(purchase.date)],['Payment',adminMoney(purchase.amountMinor,purchase.currency)],
          ['License ID',purchase.licenseId],...(purchase.test?[['Purchase type','Test checkout'] as [string,string]]:[]),
        ]}/>
      </section>}
      {['details','cloud','delete'].includes(view)&&<MemberCloudDetails member={member} usage={usage.data} loading={usage.loading} error={usage.error} retry={usage.reload}/>}
      {(view==='delete'||view==='details')&&member.deleteBlock&&!member.owner&&
        <p className="text-xs text-muted-foreground">{member.deleteBlock}</p>}
      {view==='delete'&&member.actions.delete&&(!member.id||usage.data?.configured)&&
        <AdminDeletionForm member={member} actorId={actorId} onDone={onDone}/>}
      {view==='license'&&member.actions.manage&&<AdminLicenseForm member={member} onDone={onDone}/>}
      {view==='send'&&member.actions.send&&<section className={adminCard+' space-y-2'}>
        <h4 className="text-sm font-semibold">Send access link</h4>
        <p className="text-xs text-muted-foreground">Send the Draftopus access link to {member.email}.</p>
        <SendAccessLink email={member.email} onSent={onActivity}/>
      </section>}
      {view==='revoke'&&member.actions.revoke&&<ConfirmMemberAction member={member} view="revoke" onDone={onDone}/>}
      {view==='suspend'&&member.actions.suspend&&<ConfirmMemberAction member={member} view="suspend" onDone={onDone}/>}
    </>}
  </div>;
}
