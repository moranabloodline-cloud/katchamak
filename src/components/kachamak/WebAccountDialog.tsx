'use client';
import {GalleryImagePicker} from './GalleryImagePicker';
import {galleryAvatar} from '@/lib/kachamak/project-settings';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import {LockKeyhole, LogOut, Monitor, Pencil, Trash2, UserRound} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {AdminDemoProject} from './AdminDemoProject';
import {AdminLicenseList} from './AdminLicenseList';
import { Input } from '@/components/ui/input';
import {Switch} from '@/components/ui/switch';
import { CloudStorageControls } from './WebLibraryStorage';
import { LocalRecovery } from './LocalRecovery';
import { useKachamak } from '@/lib/kachamak/store';
import { toast } from 'sonner';
import { useAppearancePreferences } from '@/lib/kachamak/appearance-preferences';
import packageInfo from '../../../package.json';
import { requestJson } from '@/lib/kachamak/request-json';
import {useAccountPreferences} from '@/lib/kachamak/account-preferences';
import {saveWebLibrary} from '@/lib/kachamak/cloud-library';
import {AdminMailConnection} from './AdminMailConnection';
import {ProjectSettings} from './ProjectSettings';
import {ProjectApiKeys} from './ProjectApiKeys';
import {SettingsNavigation, type SettingsPage} from './SettingsNavigation';
import {SettingsPanelResize} from './SettingsPanelResize';
import {MembershipSettings} from './MembershipSettings';
import {AccountDangerZone} from './AccountDangerZone';
type Account = { id: string; email: string; role: 'admin'|'member'; displayName: string; avatar: string; preferences: Record<string,boolean>; signOutUrl?: '/auth/logout'; accountDeletionAvailable?:boolean; canChangePassword?:boolean };
type User = { id: string|null; email: string; display_name: string; role: string; status: string; plan: string|null; expires_at: number|null; source?: string };
async function api(path: string, method = 'GET', body?: unknown) {
  const {response:r,data} = await requestJson(path, { method, headers: body ? { 'Content-Type':'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(data.error || 'Request failed'); return data;
}
const button = 'rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50';
const primary = 'rounded-full bg-foreground px-3.5 py-1.5 text-xs font-medium text-background hover:opacity-85 disabled:opacity-50';
const heading = 'text-sm font-semibold text-foreground';
const surface = 'space-y-3 border-t border-border py-4 text-sm';
const row = 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3';
const selectClass = 'h-8 rounded-md border border-input bg-background px-2.5 text-xs';
const appearanceKeys = ['lightTheme','smallInterface','largeInterface'] as const;
const notificationKeys = ['tips','updates','changelog'] as const;
const securityCard = 'rounded-xl border border-border bg-card/60 p-3 text-xs';
const securityRow = 'flex flex-wrap items-center justify-between gap-2';

function AdminCloudUsage({accountId}:{accountId:string}) {
  const [loading,setLoading]=useState(false);
  const [usage,setUsage]=useState<{subscriptionStatus:string;configured:boolean;usedBytes:number|null;historyBytes:number|null;
    projectCount:number|null;lastCommitAt:string|null;policyAcceptedAt:number|null;paidThrough:number|null;
    noticeDeliveredAt:number|null;deleteNotBefore:number|null}|null>(null);
  const [error,setError]=useState(false);
  async function load() {
    setLoading(true);
    setError(false);
    try { setUsage(await api('/api/admin/cloud-usage?account='+encodeURIComponent(accountId))); }
    catch { setUsage(null); setError(true); }
    finally { setLoading(false); }
  }
  const format=(bytes:number)=>new Intl.NumberFormat(undefined,{maximumFractionDigits:2}).format(bytes/1e9)+' GB';
  return <div className="text-xs">
    <button className={button} type="button" disabled={loading} onClick={()=>void load()}>{loading?'Checking…':'Check Cloud usage'}</button>
    {usage&&<p role="status" className="mt-1 text-muted-foreground">Subscription: {usage.subscriptionStatus}. {usage.configured&&usage.usedBytes!==null&&usage.historyBytes!==null
      ? `${usage.projectCount} projects · ${format(usage.usedBytes)} current · ${format(usage.historyBytes)} in history.${usage.lastCommitAt?' Last sync '+new Date(usage.lastCommitAt).toLocaleString()+'.':''}`
      : 'Cloud storage is not configured.'}</p>}
    {usage?.deleteNotBefore&&<p className="mt-1">Warning confirmed {new Date(usage.noticeDeliveredAt!).toLocaleString()}. Earliest manual review {new Date(usage.deleteNotBefore).toLocaleString()}. Check the creation and entitlement history of each Cloud copy before considering removal.</p>}
    {error&&<p role="alert">Could not load Cloud usage. Try again.</p>}
  </div>;
}

function AdminCloudCapacity(){
  type Capacity={configured:boolean;warning:boolean;transferWarning:boolean;growthWarning:boolean;historyWarning:boolean;storageBytes:number;capacityBytes:number;historyBytes:number;
    growthBytes:number|null;projectDownloads30d:number;egressBudget:number;databaseBytes:number;pendingUploads:number;garbageObjects:number;};
  const [usage,setUsage]=useState<Capacity|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
  async function refresh(){
    setLoading(true);setError('');
    try{setUsage(await api('/api/admin/cloud-capacity'));}catch{setError('Capacity could not be verified.');}finally{setLoading(false);}
  }
  const gb=(n:number)=>new Intl.NumberFormat(undefined,{maximumFractionDigits:3}).format(n/1e9)+' GB';
  return <section className={surface}><h3 className="text-sm font-semibold">Shared Cloud capacity</h3>
    <button className={button} disabled={loading} onClick={()=>void refresh()}>{loading?'Checking…':'Check capacity'}</button>
    {usage?.configured&&<div className="space-y-1 text-xs"><p>{gb(usage.storageBytes)} of {gb(usage.capacityBytes)} monitored storage used · {gb(usage.historyBytes)} in project history</p>
      <p>{gb(usage.projectDownloads30d)} in project downloads over 30 days · {gb(usage.egressBudget)} transfer budget</p>
      <p>Database {gb(usage.databaseBytes)} · {usage.pendingUploads} pending uploads · {usage.garbageObjects} objects awaiting cleanup</p>
      {usage.growthBytes!==null&&<p>Storage change since the previous daily measurement: {gb(usage.growthBytes)}</p>}
      {usage.warning&&<ul role="status" className="list-disc pl-4">
        {usage.storageBytes>=usage.capacityBytes*.85&&<li>Shared storage has reached 85% of capacity.</li>}
        {usage.transferWarning&&<li>Project downloads have reached 85% of the transfer budget.</li>}
        {usage.growthWarning&&<li>Storage grew by at least 10% of capacity since the last daily measurement.</li>}
        {usage.historyWarning&&<li>Version history occupies at least 25% of capacity.</li>}
      </ul>}
    </div>}
    {usage&&!usage.configured&&<p className="text-xs">Capacity monitoring is unavailable in this environment.</p>}
    {error&&<p role="alert" className="text-xs">{error}</p>}
  </section>;
}

export function WebAccountDialog({open,onOpenChange,trigger}:{open:boolean;onOpenChange:(v:boolean)=>void;trigger:ReactElement}) {
  const [tab,setTab]=useState<SettingsPage>('profile'), [account,setAccount]=useState<Account|null>(null), [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [projectBusy,setProjectBusy]=useState(false);
  const main=useRef<HTMLElement>(null);
  const [name,setName]=useState(''),[avatar,setAvatar]=useState(''),[prefs,setPrefs]=useState<Record<string,boolean>>({});
  const [users,setUsers]=useState<User[]>([]),[search,setSearch]=useState(''),[offset,setOffset]=useState(0),[hasMore,setHasMore]=useState(false);
  const [email,setEmail]=useState(''),[plan,setPlan]=useState('lifetime'),[expiry,setExpiry]=useState(''),[events,setEvents]=useState<{id:string;action:string;target:string;created_at:number;detail:string}[]>([]);
  const [licenseFeedback,setLicenseFeedback]=useState<{ok:boolean;message:string}|null>(null);
  const [licenseRevision,setLicenseRevision]=useState(0);
  const [accountAttempt,setAccountAttempt]=useState(0);
  const licenseForm=useRef<HTMLFormElement>(null);
  const books=useKachamak(s=>s.novels);
  const activeBook=useKachamak(s=>s.activeNovelId);
  const novel=books.find(book=>book.id===activeBook);
  const setAuthor=useKachamak(s=>s.setDefaultAuthor);
  const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');try{await fn();}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
  useEffect(() => {
    const url = new URL(window.location.href);
    const requested = url.searchParams.get('settings');
    if (requested !== 'account' && requested !== 'membership' && requested !== 'storage') return;
    url.searchParams.delete('settings');
    window.history.replaceState(window.history.state, '', url);
    setTab(requested === 'account' ? 'profile' : requested);
    onOpenChange(true);
  }, [onOpenChange]);
  useEffect(()=>{
    if (!open) return;
    let current = true;
    setAccount(null); setError('');
    void api('/api/account').then((loaded: Account) => {
      if (!current) return;
      setAccount(loaded); setName(loaded.displayName); setAvatar(loaded.avatar); setPrefs(loaded.preferences);
    }).catch((error: unknown) => {
      if (current) setError(error instanceof Error ? error.message : 'Could not load your account.');
    });
    return () => { current = false; };
  },[open, accountAttempt]);
  const loadUsers=async(page=offset,query=search)=>{const d=await api('/api/admin/users?search='+encodeURIComponent(query)+'&offset='+page);setUsers(d.users);setHasMore(d.hasMore);setOffset(page);};
  useEffect(()=>{if(open&&tab==='admin'&&account?.role==='admin')void run(async()=>{await loadUsers(0);const d=await api('/api/admin/audit');setEvents(d.events);});},[open,tab,account?.role]);
  const saveSettings=(page:'profile'|'appearance'|'notifications')=>run(async()=>{
    if (!account) return;
    const displayName=page==='profile'?name.trim():account.displayName;
    const photo=page==='profile'?avatar:account.avatar;
    const preferences={...account.preferences};
    const keys=page==='appearance'?appearanceKeys:page==='notifications'?notificationKeys:[];
    for (const key of keys) preferences[key]=prefs[key]??false;
    await api('/api/account','PATCH',{displayName,avatar:photo,preferences});
    setAccount({...account,displayName,avatar:photo,preferences});
    if (page==='profile') {
      useAccountPreferences.setState({displayName,photo:photo||null});
      setAuthor(displayName);
    }
    if (page==='appearance') useAppearancePreferences.setState({
      theme:preferences.lightTheme?'light':'dark',
      interfaceSize:preferences.smallInterface?'small':preferences.largeInterface?'large':'normal',
    });
    toast.success('Settings saved.');
  });
  const locked=busy||projectBusy;
  const changePage=(page:SettingsPage)=>{
    if (locked || tab===page) return;
    setError('');
    setTab(page);
    if (main.current) main.current.scrollTop=0;
  };
  const projectSection=tab==='project'||tab==='backups'?tab:'hidden';
  return <Dialog open={open} onOpenChange={next=>{
    if (locked) return;
    if (next) setTab('profile');
    onOpenChange(next);
  }}>
    <DialogTrigger asChild>{trigger}</DialogTrigger>
    <DialogContent placement="right" aria-describedby={undefined} className="draftopus-settings flex flex-col overflow-hidden border-border bg-background font-sans text-foreground sm:rounded-l-xl">
      <SettingsPanelResize/>
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-[var(--settings-header)] px-4 pr-12">
        <img src="/draftopus-logo.png" alt="" width={19} height={19} className="size-[19px] object-contain"/>
        <DialogTitle className="text-sm">Settings</DialogTitle>
      </header>
      <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_13rem] sm:grid-rows-[minmax(0,1fr)]">
        <SettingsNavigation page={tab} onSelect={changePage} project={!!novel} admin={account?.role==='admin'} busy={locked}/>
        <main ref={main} aria-label="Settings content" className="settings-content row-start-2 min-w-0 overflow-x-hidden overflow-y-auto p-4 sm:col-start-1 sm:row-start-1">
          <div className="space-y-4">
            {error&&<p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{error}</p>}
            {!account && projectSection==='hidden' && (error
              ? <button className={button} onClick={()=>setAccountAttempt(attempt=>attempt+1)}>Retry</button>
              : <p role="status" className="text-sm text-muted-foreground">Loading account…</p>)}
            {projectSection!=='hidden'&&<div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className={heading}>{tab==='project'?'Project settings':'Backups & export'}</h2>
              {tab==='project'&&novel&&<button type="button" className={button} disabled={locked} onClick={()=>changePage('developers')}>Developers</button>}
            </div>}
            {open && <ProjectSettings key={activeBook} open={open} onOpenChange={onOpenChange} section={projectSection} onBusyChange={setProjectBusy}/>}
            {account&&<>
              {open&&tab==='developers'&&novel&&<ProjectApiKeys key={account.id+':'+novel.id} accountId={account.id} projectId={novel.id} projectTitle={novel.title} onBusyChange={setProjectBusy}/>}
              {tab==='profile'&&<section aria-labelledby="personal-details-title">
                <h2 id="personal-details-title" className="text-base font-semibold">Personal details</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Manage your profile and author identity.</p>
                <form className="mt-3 rounded-xl border border-border bg-card/60 p-3 text-xs" onSubmit={event=>{event.preventDefault();void saveSettings('profile');}}>
                  <div className="flex items-center gap-1 border-b border-border pb-3">
                    <GalleryImagePicker novel={novel} books={books} onPick={(_,item)=>void run(async()=>setAvatar(await galleryAvatar(item.image)))}>
                      <button type="button" disabled={locked} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md text-left hover:bg-muted/70 disabled:opacity-50" aria-label="Choose avatar from Gallery">
                        {avatar?<img src={avatar} alt="" className="size-10 shrink-0 rounded-full object-cover"/>:
                          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted"><UserRound size={17}/></span>}
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5"><span className="text-sm font-semibold">Profile picture</span><span className="text-muted-foreground">Change your avatar</span></span>
                        <Pencil aria-hidden="true" className="mx-2 size-3.5 shrink-0 text-muted-foreground"/>
                      </button>
                    </GalleryImagePicker>
                    {avatar&&<button type="button" aria-label="Remove avatar" title="Remove avatar" className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50" disabled={locked} onClick={()=>setAvatar('')}><Trash2 aria-hidden="true" size={14}/></button>}
                  </div>
                  <div className="grid gap-3 py-3">
                    <label className="grid gap-1.5 font-medium">Display / author name
                      <Input value={name} maxLength={100} disabled={locked} onChange={e=>setName(e.target.value)} className="h-9 border-transparent bg-muted/70 px-2.5 text-sm shadow-none"/>
                    </label>
                    <label className="grid gap-1.5 font-medium">Sign-in email
                      <span className="relative">
                        <Input type="email" readOnly value={account.email} className="h-9 border-transparent bg-muted/70 px-2.5 pr-8 text-xs text-muted-foreground shadow-none"/>
                        <LockKeyhole aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground"/>
                      </span>
                    </label>
                  </div>
                  <div className="flex justify-end border-t border-border pt-3">
                    <button type="submit" disabled={locked||(name.trim()===account.displayName&&avatar===account.avatar)}
                      className="rounded-md bg-[var(--settings-action)] px-2.5 py-1.5 font-semibold text-[var(--settings-action-text)] hover:brightness-110 disabled:opacity-60">Save changes</button>
                  </div>
                </form>
                <AccountDangerZone accountId={account.id} email={account.email} available={account.accountDeletionAvailable===true}/>
              </section>}
              {tab==='appearance'&&<>
                <h2 className={heading}>Appearance</h2>
                <form className="text-sm" onSubmit={event=>{event.preventDefault();void saveSettings('appearance');}}>
                  <label className={row+' border-t border-border'}>Theme
                    <select disabled={locked} className={selectClass} value={prefs.lightTheme?'light':'dark'} onChange={e=>setPrefs({...prefs,lightTheme:e.target.value==='light'})}>
                      <option value="dark">Dark</option><option value="light">Light</option>
                    </select>
                  </label>
                  <label className={row+' border-y border-border'}>Interface size
                    <select disabled={locked} className={selectClass} value={prefs.smallInterface?'small':prefs.largeInterface?'large':'normal'} onChange={e=>setPrefs({...prefs,smallInterface:e.target.value==='small',largeInterface:e.target.value==='large'})}>
                      <option value="small">Small</option><option value="normal">Normal</option><option value="large">Large</option>
                    </select>
                  </label>
                  <div className="mt-3 flex justify-end"><button disabled={locked} className={primary}>Save appearance</button></div>
                </form>
              </>}
              {tab==='about'&&<>
                <h2 className={heading}>About Draftopus</h2>
                <div className={surface}>
                  <p>Version {packageInfo.version}</p>
                  <p className="text-sm text-muted-foreground">Draftopus is a private application. Third-party components retain their respective licenses.</p>
                  <button className={button} disabled={locked} onClick={()=>void run(async()=>{
                    const latest=await api('/api/app-version');
                    toast.info(latest.sourceTree===process.env.NEXT_PUBLIC_APPLICATION_SOURCE_TREE?'You are using the current application.':'Reload the application to load the latest published version.');
                  })}>Check for updates</button>
                </div>
              </>}
              {tab==='membership'&&<MembershipSettings key={account.id} accountId={account.id}/>}
              {tab==='security'&&<section aria-labelledby="signin-security-title" className="space-y-2.5">
                <header>
                  <h2 id="signin-security-title" className="text-base font-semibold">Sign-in &amp; security</h2>
                </header>
                <div className={securityCard}>
                  <h3 className="mb-2.5 font-semibold">Account credentials</h3>
                  <div className={securityRow}>
                    <div className="min-w-0">
                      <p className="font-medium">Email address</p>
                      <p className="mt-0.5 break-words text-muted-foreground">{account.email}</p>
                    </div>
                  </div>
                  {account.canChangePassword&&<div className={securityRow+' mt-3 border-t border-border pt-3'}>
                    <div className="min-w-0">
                      <p className="font-medium">Password</p>
                      <p className="mt-0.5 text-muted-foreground">Manage your account password.</p>
                    </div>
                    <a href="/auth/forgot-password" className="rounded-md border border-border px-2 py-1.5 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">Change password</a>
                  </div>}
                </div>
                <div className={securityCard}>
                  <h3 className="mb-2.5 font-semibold">Active sessions</h3>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Monitor aria-hidden="true" className="size-4 shrink-0 text-muted-foreground"/>
                    <div className="flex-1">
                      <p className="font-medium">This browser</p>
                      <p className="mt-0.5 text-muted-foreground">Signed in to Draftopus</p>
                    </div>
                    <span className="text-emerald-700 dark:text-emerald-400">Active</span>
                  </div>
                </div>
                <div className={securityCard}>
                  <h3 className="mb-2.5 font-semibold">Sign out</h3>
                  <div className={securityRow}>
                    <p className="text-muted-foreground">Save your work and end this session.</p>
                    <button type="button" disabled={locked} className="inline-flex items-center gap-1.5 rounded-md border border-red-500/40 px-2 py-1.5 font-medium text-red-700 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-300"
                      onClick={()=>void run(async()=>{await saveWebLibrary();window.location.assign(account.signOutUrl ?? '/signout-with-chatgpt?return_to=%2F');})}><LogOut aria-hidden="true" size={12}/>Sign out</button>
                  </div>
                </div>
              </section>}
              {tab==='notifications'&&<>
                <h2 className={heading}>Notifications</h2>
                <form className={surface} onSubmit={event=>{event.preventDefault();void saveSettings('notifications');}}>
                  <p className="text-sm text-muted-foreground">Save your preferences for when email delivery becomes available.</p>
                  <div className="divide-y divide-border border-y border-border">
                    {[[notificationKeys[0],'Writing and product tips'],[notificationKeys[1],'Product updates'],[notificationKeys[2],'Release notes']].map(([key,label])=>
                      <div key={key} className={row}>
                        <label htmlFor={`draftopus-notification-${key}`}>{label}</label>
                        <Switch id={`draftopus-notification-${key}`} type="button" disabled={locked} checked={prefs[key]??false} onCheckedChange={checked=>setPrefs({...prefs,[key]:checked})}/>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" disabled={locked} className={button} onClick={()=>setPrefs({...prefs,tips:false,updates:false,changelog:false})}>Unsubscribe from all</button>
                    <button className={primary} disabled={locked}>Save preferences</button>
                  </div>
                </form>
              </>}
              {tab==='storage'&&<>
                <h2 className={heading}>Cloud storage</h2>
                <div className={surface}><CloudStorageControls accountId={account.id}/></div>
                <LocalRecovery accountId={account.id}/>
              </>}
              {tab==='integrations'&&<>
                <h2 className={heading}>Connected services</h2>
                {account.role!=='admin'&&<p className="text-xs text-muted-foreground">No connected services.</p>}
                {account.role==='admin'&&<AdminMailConnection/>}
              </>}
  {tab==='admin'&&account.role==='admin'&&<>{process.env.NEXT_PUBLIC_KATCHAMAK_DESKTOP !== '1' && <AdminDemoProject onOpen={()=>onOpenChange(false)}/>}<AdminCloudCapacity/><h2 className={heading}>Users and licenses</h2><AdminLicenseList revision={licenseRevision} onEdit={license=>{setEmail(license.email);setPlan(license.plan);setExpiry(license.expires_at?new Date(license.expires_at-new Date(license.expires_at).getTimezoneOffset()*60000).toISOString().slice(0,10):'');setLicenseFeedback(null);licenseForm.current?.scrollIntoView({block:'start',behavior:'smooth'});}} onRevoked={()=>{void run(async()=>{await loadUsers();setEvents((await api('/api/admin/audit')).events);});}}/><h3 className="font-medium">Accounts and access</h3><form className="settings-inline-form flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();void run(()=>loadUsers(0));}}><Input aria-label="Search users" placeholder="Search name or email" value={search} onChange={e=>setSearch(e.target.value)}/><button disabled={busy} className={button}>Search</button></form><div className="max-h-64 overflow-auto rounded border border-white/10">{users.map(u=><div key={u.id??u.email} className="flex flex-wrap items-center gap-2 border-b border-white/10 p-3 text-xs"><div className="min-w-0 flex-1"><p className="break-all">{u.email}</p><p className="text-stone-400">{u.role} · {u.id?u.status:u.status==='suspended'?'Suspended before sign-in':'Awaiting first sign-in'}{u.source==='sites'?' · Sites invitation':''} · {u.plan||'No license'}{u.expires_at?' · '+new Date(u.expires_at).toLocaleDateString():''}</p></div>{u.id&&<AdminCloudUsage accountId={u.id}/>}{u.role!=='admin'&&<><button className={button} onClick={()=>{setEmail(u.email);setPlan(u.plan==='timed'?'timed':'lifetime');}}>License</button><button disabled={busy} className={button} onClick={()=>{if(window.confirm((u.status==='suspended'?'Restore':'Suspend')+' access for '+u.email+'?'))void run(async()=>{await api('/api/admin/status','POST',{email:u.email,status:u.status==='suspended'?'active':'suspended'});await loadUsers();toast.success('Access updated.');});}}>{u.status==='suspended'?'Restore':'Suspend'}</button></>}</div>)}{!users.length&&<p className="p-3 text-sm text-stone-400">No users or assigned licenses match.</p>}</div><div className="flex flex-wrap justify-between gap-2"><button className={button} disabled={busy||offset===0} onClick={()=>void run(()=>loadUsers(Math.max(0,offset-50)))}>Previous</button><button className={button} disabled={busy||!hasMore} onClick={()=>void run(()=>loadUsers(offset+50))}>Next</button></div><form ref={licenseForm} className="space-y-3 border-t border-border py-4" onSubmit={e=>{e.preventDefault();void run(async()=>{setLicenseFeedback(null);try{const result=await api('/api/admin/license','POST',{email:email.trim(),plan,expiresAt:plan==='timed'?new Date(expiry+'T23:59:59').getTime():undefined});const saved=result.license;const message=saved.plan==='none'?'License revoked for '+saved.email+'.':(saved.plan==='lifetime'?'Lifetime license saved for ':'Time-limited license saved for ')+saved.email+'.'+(!result.registered?' Ready for their first sign-in.':'');setLicenseFeedback({ok:true,message});setEmail(saved.email);setSearch(saved.email);setLicenseRevision(r=>r+1);toast.success(message);try{await loadUsers(0,saved.email);setEvents((await api('/api/admin/audit')).events);}catch{setLicenseFeedback({ok:true,message:message+' The list could not refresh. Search this email to check it.'});}}catch(error){setLicenseFeedback({ok:false,message:error instanceof Error?error.message:'License could not be saved.'});throw error;}});}}><h3>Assign or revoke a license</h3><p className="text-xs text-stone-400">You can assign a license before the user signs in for the first time. Use their Draftopus account email.</p><Input aria-label="License email" type="email" required placeholder="User email" maxLength={254} value={email} onChange={e=>{setEmail(e.target.value);setLicenseFeedback(null);}}/><select aria-label="License type" className="rounded border border-white/20 bg-background p-2 text-sm" value={plan} onChange={e=>{setPlan(e.target.value);setLicenseFeedback(null);}}><option value="lifetime">Lifetime</option><option value="timed">Time-limited</option><option value="none">Revoke license</option></select>{plan==='timed'&&<Input aria-label="Expiry date" type="date" required value={expiry} onChange={e=>{setExpiry(e.target.value);setLicenseFeedback(null);}}/>}<button disabled={busy} className={button}>{busy?'Saving…':'Apply license'}</button>{licenseFeedback&&<p role={licenseFeedback.ok?'status':'alert'} className={'rounded border p-3 text-sm '+(licenseFeedback.ok?'border-emerald-500/30 bg-emerald-500/10 text-emerald-200':'border-red-500/30 bg-red-950 text-red-200')}>{licenseFeedback.message}</p>}</form><details className="text-xs text-stone-400"><summary>Recent admin activity</summary>{events.map(e=><p key={e.id} className="mt-2 break-all">{new Date(e.created_at).toLocaleString()} · {e.action} · {e.target} · {e.detail}</p>)}</details></>}
            </>}
          </div>
        </main>
      </div>
    </DialogContent>
  </Dialog>;
}

