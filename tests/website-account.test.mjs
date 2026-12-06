import assert from 'node:assert/strict';
import {websiteAccountApi} from '../scripts/website-account.mjs';
import {handleDraftopusAuth} from '../scripts/draftopus-auth-session.mjs';
import {readAuthDestination, draftopusAuthPage} from '../scripts/draftopus-auth-ui.mjs';
const origin='https://draftopus.com';
const user={id:'fixture',email:'writer@example.test'};
let calls=0,signedOut=false;
const services={session:{withCookies:r=>r,signOut:async()=>{signedOut=true;}},readAccount:async()=>{calls++;return {user,account:{id:'private-id'},profile:{email:user.email,displayName:'Writer',applicationAccess:true,license:{plan:'lifetime',active:true},preferences:{private:true},avatar:'private'}};},
 membership:async()=>Response.json({membership:{plan:'lifetime',status:'active'},cloud:{active:true,status:'active',accessType:'owner',quotaBytes:10*1024**3},billingAvailable:false}),
 billing:async(_account,action)=>action==='invoice'?new Response(null,{status:303,headers:{Location:'https://invoices.paddle.com/fixture'}}):Response.json({url:'https://customer-portal.paddle.com/fixture'})};
const call=(path='',method='GET',source=origin,override={})=>websiteAccountApi(new Request('https://app.draftopus.com/api/website-account'+path,{method,headers:source?{Origin:source}:undefined}),{...services,...override});
for(const source of [null,'https://evil.test','https://draftopus.com.evil.test','null','http://draftopus.com']){
 const r=await call('','GET',source);assert.equal(r.status,403);assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);
}
assert.equal(calls,0,'Untrusted origins cannot even resolve an account');
for(const source of [origin,'https://www.draftopus.com']){
 const r=await call('','GET',source);assert.equal(r.status,200);assert.equal(r.headers.get('Access-Control-Allow-Origin'),source);
 assert.equal(r.headers.get('Access-Control-Allow-Credentials'),'true');assert.match(r.headers.get('Cache-Control'),/no-store/);
 const data=await r.json();assert.equal(data.account.license.plan,'lifetime');assert.equal(data.cloud.quotaBytes,10*1024**3);
 assert.equal(data.account.id,undefined);assert.equal(data.account.preferences,undefined);assert.equal(data.account.avatar,undefined);
}
assert.equal((await call('','OPTIONS')).status,204);
assert.equal((await call('','POST')).status,405);
assert.equal((await call('/admin','GET')).status,404);
assert.equal((await call('','GET',origin,{session:null})).status,503);
assert.equal((await call('','GET',origin,{readAccount:async()=>null})).status,401);
assert.equal((await (await call('','GET',origin,{readAccount:async()=>({user,account:null})})).json()).linkingRequired,true);
assert.equal((await call('','GET',origin,{readAccount:async()=>({user,account:{},error:{status:403}})})).status,403);
assert.equal((await call('','GET',origin,{membership:async()=>new Response(null,{status:503})})).status,503);
assert.equal((await call('/logout','GET')).status,405);assert.equal(signedOut,false);
assert.equal((await call('/logout','POST','https://evil.test')).status,403);assert.equal(signedOut,false);
assert.equal((await call('/logout','POST')).status,200);assert.equal(signedOut,true);
assert.equal((await (await call('/billing?action=invoice')).json()).url,'https://invoices.paddle.com/fixture');
assert.equal((await (await call('/billing','POST')).json()).url,'https://customer-portal.paddle.com/fixture');
assert.equal((await call('/billing','GET')).status,400);
const session={config:{origin:'https://app.draftopus.com'},client:{},getVerifiedUser:async()=>user};
assert.equal(readAuthDestination('website'),'website');assert.equal(readAuthDestination('https://evil.test'),'');
const r=await handleDraftopusAuth(new Request('https://app.draftopus.com/auth/continue?next=website'),session,{signedInDestination:next=>{assert.equal(next,'website');return new Response(null,{status:303,headers:{Location:'https://draftopus.com/account'}});}});
assert.equal(r.headers.get('Location'),'https://draftopus.com/account');
const form=await draftopusAuthPage({mode:'sign-up',next:'website',googleEnabled:true}).text();
for(const fragment of ['/auth/sign-up?next=website','/auth/google?next=website','/auth/sign-in?next=website'])assert.ok(form.includes(fragment));
console.log('Website account: verified data, origin isolation, private caching, error states, billing, sign-out and fixed post-auth destination passed.');

// Website entry always presents a real form, even for the signed-in owner.
for (const mode of ['sign-in','sign-up']) {
 const response=await handleDraftopusAuth(new Request('https://app.draftopus.com/auth/'+mode+'?next=website'),{...session,config:{...session.config,googleEnabled:true,providerOrigin:'https://test.supabase.co'}});
 assert.equal(response.status,200);
 const html=await response.text();
 assert.match(html,/type="email"/);assert.match(html,/type="password"/);assert.match(html,/Continue with Google/);
 assert.equal(response.headers.get('Location'),null);
}
let oauthOptions;
const google=await handleDraftopusAuth(new Request('https://app.draftopus.com/auth/google?next=website',{method:'POST',headers:{Origin:'https://app.draftopus.com'}}),{...session,config:{...session.config,googleEnabled:true,providerOrigin:'https://test.supabase.co'},client:{auth:{signInWithOAuth:async options=>{oauthOptions=options;return {data:{url:'https://test.supabase.co/auth/v1/authorize?provider=google'}};}}}});
assert.equal(google.status,303);
assert.equal(oauthOptions.options.queryParams.prompt,'select_account');
assert.equal(oauthOptions.options.redirectTo,'https://app.draftopus.com/auth/callback?next=website');
console.log('Website Sign in and Create account always show the form; Google opens account selection and keeps the website destination.');
