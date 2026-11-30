'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {requestJson} from '@/lib/kachamak/request-json';

type Edition = 'founder'|'standard'|'lifetime'|'cloud';
type Checkout =
  | {state:'offer'; edition:Edition; amountMinor:number;cloudPolicyVersion?:string;liveTest?:true}
  | {state:'pending'; edition:Edition; transactionId:string; clientToken:string;environment?:'sandbox'|'live';paymentUrl?:string;liveTest?:true}
  | {state:'unavailable'|'ineligible'|'complete'|'recorded'|'reserved'|'settling'|'preparing'|'canceled'|'available'|'requires-license'|'subscribed'|'review'};
type PaddleClient = {
  Environment:{set:(value:'sandbox')=>void};
  Initialize: (options:{token:string;eventCallback:(event:{name:string})=>void})=>void;
  Checkout: {open: (options:{transactionId:string;settings:{allowLogout:false;showAddDiscounts?:false}})=>void};
};

let paddleScript:Promise<PaddleClient>|undefined;
let paddleInitialized=false;
let checkoutEvent:((name:string)=>void)|undefined;

function loadPaddle() {
  if(paddleScript)return paddleScript;
  paddleScript=new Promise<PaddleClient>((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdn.paddle.com/paddle/v2/paddle.js';
    script.onload=()=>{
      const sdk=(window as Window&{Paddle?:PaddleClient}).Paddle;
      if(sdk)resolve(sdk);
      else {script.remove();paddleScript=undefined;reject(new Error('Paddle Checkout could not load.'));}
    };
    script.onerror=()=>{script.remove();paddleScript=undefined;reject(new Error('Paddle Checkout could not load.'));};
    document.head.append(script);
  });
  return paddleScript;
}

const editionName=(edition:Edition)=>edition==='cloud'?'Draftopus Cloud':edition==='lifetime'?'Draftopus Lifetime':edition==='founder'?"Founder's Edition":'Standard Edition';
const button='rounded-md border border-white/20 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-50';
const descriptions:Record<Exclude<Checkout['state'],'offer'|'pending'>,string> = {
  unavailable:'Purchases are currently unavailable.',
  ineligible:'Your account already has access to Draftopus.',
  complete:'Your account already has access. Open Membership & License for details.',
  recorded:'This payment has already been recorded. See Membership & License for your current access.',
  reserved:'The remaining Founder places are reserved by open checkouts. Check availability again shortly.',
  settling:'Paddle is processing your payment. Your license will appear once it is confirmed.',
  preparing:'Your checkout is being prepared.',
  canceled:'Your Paddle checkout was canceled.',
  available:'Check the current offer to begin a new checkout.',
  'requires-license':'Cloud requires an existing Draftopus license or application access grant.',
  subscribed:'Your account already has a Cloud subscription. Manage billing in Membership & License.',
  review:'Your payment request needs reconciliation. Please contact Draftopus support before trying another checkout.',
};

export default function CheckoutPage() {
  const [checkout,setCheckout]=useState<Checkout|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [poll,setPoll]=useState(false);
  const [cloud,setCloud]=useState(false);
  const [acceptedPolicy,setAcceptedPolicy]=useState(false);
  const overlayOpen=useRef(false);
  useEffect(()=>()=>{checkoutEvent=undefined;},[]);
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    setCloud(params.get('offer')==='cloud');
    if(params.get('returned')==='1'&&params.has('_ptxn'))setPoll(true);
  },[]);

  const query=useCallback(async (action?:'start'|'verify'|'cancel',edition?:Edition,acceptedCloudPolicy?:string)=>{
    const params=new URLSearchParams(window.location.search);
    const query=new URLSearchParams({offer:params.get('offer')==='cloud'?'cloud':'lifetime'});
    if(params.has('_ptxn'))query.set('transaction',params.get('_ptxn')!);
    const result=await requestJson('/api/account/billing?'+query,action?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,edition,acceptedCloudPolicy})}:undefined,25000);
    if(!result.response.ok||!result.data.state)throw new Error(result.data.error||'Could not reach checkout. Please retry.');
    if(result.data.edition==='cloud')setCloud(true);
    return result.data as Checkout;
  },[]);
  const run=useCallback(async (work:()=>Promise<void>)=>{
    setBusy(true);setError('');
    try{await work();}
    catch(err){setError(err instanceof Error?err.message:'Checkout could not continue.');}
    finally{setBusy(false);}
  },[]);
  const refresh=useCallback(async ()=>{
    const current=await query();
    setCheckout(['pending','review','preparing'].includes(current.state)?await query('verify'):current);
  },[query]);
  useEffect(()=>{void run(refresh);},[run,refresh]);

  useEffect(()=>{
    if(!poll&&checkout?.state!=='settling')return;
    if(!checkout)return;
    if(['complete','recorded','subscribed','canceled'].includes(checkout.state)){setPoll(false);return;}
    let stopped=false, attempts=0, timer:ReturnType<typeof setTimeout>;
    async function check(){
      try{
        const next=await query('verify');
        if(stopped)return;
        setCheckout(next);
        if(['complete','recorded','subscribed','canceled','available'].includes(next.state)){setPoll(false);return;}
      }catch{/* Transient provider errors can recover on the next poll. */}
      if(!stopped&&++attempts<15)timer=setTimeout(check,3500);
    }
    timer=setTimeout(check,1500);
    return ()=>{stopped=true;clearTimeout(timer);};
  },[poll,checkout?.state,query]);

  async function openPayment(state:Extract<Checkout,{state:'pending'}>) {
    if(overlayOpen.current)return;
    if(state.paymentUrl){
      const expected='https://draftopus.com/checkout?_ptxn='+state.transactionId+'&draftopus_purchase=1';
      if(state.environment!=='live'||!/^txn_[a-z0-9]{26}$/.test(state.transactionId)||state.paymentUrl!==expected)
        throw new Error('The checkout payment link is invalid.');
      window.location.assign(expected);
      return;
    }
    const entry=new URL(window.location.href);
    if(entry.searchParams.has('_ptxn')){
      // The server resolved this owned transaction. Paddle.js would also open it automatically on initialization.
      entry.searchParams.delete('_ptxn');
      entry.searchParams.set('offer',state.edition==='cloud'?'cloud':'lifetime');
      window.history.replaceState(window.history.state,'',entry);
    }
    const sdk=await loadPaddle();
    checkoutEvent=name=>{
      if(name==='checkout.completed'){
        overlayOpen.current=false;
        setPoll(true);void run(async()=>setCheckout(await query('verify')));
      }else if(name==='checkout.closed'){
        overlayOpen.current=false;
      }else if(name==='checkout.error'||name==='checkout.payment.failed'){
        overlayOpen.current=false;
        setError('Paddle could not confirm payment. Check its status before retrying.');
      }
    };
    if(!paddleInitialized){
      if(state.environment==='sandbox')sdk.Environment.set('sandbox');
      sdk.Initialize({token:state.clientToken,eventCallback:event=>checkoutEvent?.(event.name)});
      paddleInitialized=true;
    }
    overlayOpen.current=true;
    try {
      sdk.Checkout.open({transactionId:state.transactionId,settings:{allowLogout:false,showAddDiscounts:false}});
    } catch(error){overlayOpen.current=false;throw error;}
  }

  return <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 bg-[#131314] p-5 font-sans text-stone-100">
    <header>
      <a href="/" className="text-sm text-amber-300 underline-offset-4 hover:underline">← Back to Draftopus</a>
      <h1 className="mt-3 text-xl font-semibold">{cloud?'Cloud subscription':'Draftopus lifetime license'}</h1>
    </header>
    <section className="space-y-3 rounded-xl border border-white/15 bg-white/5 p-4">
      {error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}
      {!checkout&&<p role="status">{busy?'Loading checkout…':'Checkout is unavailable.'}</p>}
      {checkout?.state==='offer'&&<>
        <h2 className="font-semibold">{editionName(checkout.edition)}</h2>
        <p className="text-lg font-semibold">{new Intl.NumberFormat(undefined,{style:'currency',currency:'EUR'}).format(checkout.amountMinor/100)}
          {checkout.edition==='cloud'&&'/month'}
          {!checkout.liveTest&&<span className="ml-1 text-sm font-normal text-stone-300">+ applicable tax</span>}
        </p>
        <p className="text-sm text-stone-300">{checkout.liveTest
          ? (checkout.edition==='cloud'?'Paddle Live test with a 100% discount on the first month and every renewal.':'Paddle Live test with a 100% discount.')
          : (checkout.edition==='cloud'?'Renews monthly. Cancel renewal in your account. Paddle shows your total before payment.':'One-time purchase. Paddle shows your total before payment.')}</p>
        {checkout.edition==='cloud'&&<div className="space-y-3 border-t border-white/15 pt-3 text-sm text-stone-300">
          <p>10 GB shared across your synced projects. Changes sync while Draftopus is open and online. Up to 10 recent versions are available within the history storage limit.</p>
          <p>Cancel anytime. Sync continues through the paid period. After it ends, you have at least 30 days to download your projects and attachments. Cloud copies may be removed after that date and at least 7 days after a confirmed warning. You keep your local projects and application license.</p>
          <label className="flex items-start gap-2 text-stone-100"><input className="mt-1" type="checkbox" checked={acceptedPolicy} onChange={event=>setAcceptedPolicy(event.target.checked)}/>I accept the monthly renewal and Cloud recovery terms.</label>
        </div>}
        <button className={button} disabled={busy || checkout.edition==='cloud'&&(!acceptedPolicy || checkout.cloudPolicyVersion!=='cloud-2026-11-v1')} onClick={()=>void run(async()=>{
          const next=await query('start',checkout.edition,checkout.edition==='cloud'&&acceptedPolicy?checkout.cloudPolicyVersion:undefined);setCheckout(next);
          if(next.state==='pending')await openPayment(next);
        })}>Continue to Paddle</button>
      </>}
      {checkout?.state==='pending'&&<>
        <h2 className="font-semibold">{editionName(checkout.edition)}</h2>
        <p className="text-sm text-stone-300">{checkout.liveTest?'Awaiting confirmation of the €0 Paddle Live test.':'Awaiting payment confirmation.'}</p>
        <div className="flex flex-wrap gap-2">
          <button className={button} disabled={busy} onClick={()=>void run(async()=>{
            const next=await query('verify');setCheckout(next);
            if(next.state==='pending')await openPayment(next);
          })}>Open Paddle checkout</button>
          <button className={button} disabled={busy} onClick={()=>void run(refresh)}>Check payment</button>
          <button className={button} disabled={busy} onClick={()=>void run(async()=>setCheckout(await query('cancel')))}>Cancel checkout</button>
        </div>
      </>}
      {checkout&&checkout.state!=='offer'&&checkout.state!=='pending'&&<p role="status" className="text-sm">{descriptions[checkout.state]}</p>}
      {checkout?.state==='requires-license'&&<a className="inline-block text-sm underline" href="/checkout?offer=lifetime">View Lifetime license</a>}
      {checkout&&['complete','recorded','subscribed'].includes(checkout.state)&&<a className="inline-block text-sm underline" href="/?settings=membership">Open Membership &amp; License</a>}
      {(!checkout||['settling','reserved','preparing','review','canceled','available'].includes(checkout.state))&&
        <button className={button} disabled={busy} onClick={()=>void run(refresh)}>Refresh status</button>}
    </section>
  </main>;
}
