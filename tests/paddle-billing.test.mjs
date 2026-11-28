import assert from 'node:assert/strict';
import {Database} from 'bun:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {accountApi} from '../scripts/accounts-runtime.mjs';

const sql=new Database(':memory:');
for(const file of readdirSync('drizzle').filter(name=>name.endsWith('.sql')).sort()){
  for(const statement of readFileSync('drizzle/'+file,'utf8').split('--> statement-breakpoint'))if(statement.trim())sql.exec(statement);
}
const DB={prepare(query){return {bind(...values){return {
  async first(){return sql.query(query).get(...values);},
  async run(){return {meta:{changes:sql.query(query).run(...values).changes}};},
};}};}};
const founderPrice='pri_'+'a'.repeat(26), standardPrice='pri_'+'b'.repeat(26);
const env={DB,KATCHAMAK_ADMIN_EMAIL:'owner@test.local',PADDLE_BILLING_ENABLED:'1',PADDLE_API_KEY:'test-only',PADDLE_CLIENT_TOKEN:'live_fixture',PADDLE_FOUNDER_PRICE_ID:founderPrice,PADDLE_STANDARD_PRICE_ID:standardPrice};
const call=(email,path='/api/account/billing',body)=>{
  const headers={'oai-authenticated-user-id':email,'oai-authenticated-user-email':email};
  if(body)Object.assign(headers,{Origin:'https://test.local','Content-Type':'application/json'});
  return accountApi(new Request('https://test.local'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined}),env);
};
const action=(email,action,edition)=>call(email,undefined,{action,edition});
const profile=async email=>(await (await call(email,'/api/account?include=membership')).json()).membership;
const transactions=new Map();
const lifetimeProduct='pro_'+'s'.repeat(26);
let nextId=0;
const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,options)=>{
  assert.equal(options.headers.Authorization,'Bearer test-only');
  const path=new URL(url).pathname;
  const price=id=>({id,status:'active',billing_cycle:null,unit_price:{currency_code:'EUR',amount:id===founderPrice?'1499':'2499'}});
  if(path.startsWith('/prices/'))return Response.json({data:price(path.split('/').at(-1))});
  if(path==='/transactions'){
    const body=JSON.parse(options.body),id='txn_'+String(++nextId).padStart(26,'0');
    const item=body.items[0];
    const customPrice=item.price;
    const total=customPrice?{subtotal:'2000',tax:'400',discount:'0',grand_total:'2400',currency_code:'EUR'}:
      {grand_total:'1689',currency_code:'EUR'};
    const tx={...body,id,status:'draft',items:[{price:customPrice?{...customPrice,id:'pri_'+'s'.repeat(26),type:'custom'}:price(item.price_id),quantity:1}],
      details:{totals:total},payments:[]};
    transactions.set(id,tx);return Response.json({data:tx});
  }
  const id=path.split('/')[2],tx=transactions.get(id);
  assert.ok(tx,'Requests address persistent server-created transactions');
  if(path.endsWith('/invoice'))return Response.json({data:{url:'https://invoice.test.local/'+id+'.pdf'}});
  if(options.method==='PATCH'){
    assert.equal(JSON.parse(options.body).status,'canceled');
    if(tx.status!=='draft')return new Response(null,{status:409});
    tx.status='canceled';
  }
  return Response.json({data:tx});
};
const seed=sql.query("INSERT INTO accounts (id,email,created_at,last_seen) VALUES (?,?,1,1)");
const licenseInsert=sql.query("INSERT INTO licenses (email,plan,expires_at,updated_at,updated_by) VALUES (?,'lifetime',NULL,1,'owner@test.local')");
const paid=sql.query("INSERT INTO membership_purchases (account_id,payment_ref,edition,founder_number,status,purchased_at,amount_minor,currency) VALUES (?,?,'founder',?,'paid',1,1499,'EUR')");
const markPaid=id=>{const tx=transactions.get(id);tx.status='completed';tx.payments=[{status:'captured',captured_at:'2026-11-28T10:00:00Z'}];};

try{
  const manual='legacy@test.local',owner='owner@test.local',buyer='buyer@test.local',other='second@test.local';
  licenseInsert.run(manual);
  const before=sql.query('SELECT * FROM licenses').all();
  assert.equal((await (await call(manual)).json()).state,'ineligible');
  assert.equal((await (await action(owner,'start','founder')).json()).state,'ineligible');
  assert.equal((await call(manual,'/api/account/billing?action=invoice')).status,404);
  for(let i=1;i<500;i++){seed.run('fixture-'+i,`fixture-${i}@test.local`);paid.run('fixture-'+i,'fixture-ref-'+i,i);}
  await call(buyer,'/api/account');
  await call(other,'/api/account');
  assert.equal((await (await action(buyer,'start','founder')).json()).state,'unavailable');
  async function oldCheckout(email,edition,priceId) {
    await call(email,'/api/account');
    const oldId=crypto.randomUUID();
    const custom=priceId===lifetimeProduct;
    const payload={custom_data:{draftopus_checkout:oldId},collection_mode:'automatic',currency_code:'EUR',
      items:[custom?{quantity:1,price:{name:'Lifetime',product_id:priceId,billing_cycle:null,trial_period:null,tax_mode:'external',unit_price:{currency_code:'EUR',amount:'2000'}}}:{price_id:priceId,quantity:1}]};
    const {data:t}=await (await fetch('https://api.paddle.com/transactions',{method:'POST',headers:{Authorization:'Bearer test-only'},body:JSON.stringify(payload)})).json();
    sql.query('INSERT INTO paddle_checkouts (id,account_id,edition,price_id,transaction_id,created_at) VALUES (?,?,?,?,?,?)').run(oldId,email,edition,priceId,t.id,Date.now());
    return t.id;
  }
  const founder=await oldCheckout(buyer,'founder',founderPrice);
  assert.equal((await profile(buyer)).status,'none');
  markPaid(founder);
  await Promise.all([action(buyer,'verify'),action(buyer,'verify')]);
  assert.equal((await profile(buyer)).founderNumber,500);
  assert.equal((await call(other,'/api/account/billing?action=invoice')).status,404);
  assert.equal((await call(buyer,'/api/account/billing?action=invoice')).status,303);
  assert.equal((await (await action(other,'start','standard')).json()).state,'unavailable');
  const oldLifetime=await oldCheckout(other,'standard',lifetimeProduct);
  markPaid(oldLifetime);
  await action(other,'verify');
  assert.equal((await profile(other)).purchase.amountMinor,2400);
  assert.deepEqual(sql.query('SELECT * FROM licenses').all(),before);
  env.PADDLE_BILLING_ENABLED='0';
  assert.equal((await profile(buyer)).status,'active');
  assert.equal((await call(buyer,'/api/account/billing?action=invoice')).status,303);
  assert.equal((await profile(manual)).edition,'manual');
} finally {globalThis.fetch=originalFetch;}
console.log('Paddle billing passed: €20 plus tax, prior Founder/Standard checkout, confirmed payments, receipt ownership, cancellation, and existing grants.');
