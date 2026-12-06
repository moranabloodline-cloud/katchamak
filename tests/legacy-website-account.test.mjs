import assert from 'node:assert/strict';
import {Database} from 'bun:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {accountApi} from '../scripts/accounts-runtime.mjs';
import {independentDraftopusAccount} from '../scripts/draftopus-identities.mjs';
const sql=new Database(':memory:');
for(const f of readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())for(const s of readFileSync('drizzle/'+f,'utf8').split('--> statement-breakpoint'))if(s.trim())sql.exec(s);
const DB={prepare(q){let v=[];const s={bind(...a){v=a;return s;},async first(){return sql.query(q).get(...v);},async run(){return sql.query(q).run(...v);}};return s;},async batch(ss){return sql.transaction(()=>ss.map(s=>s.run()))();}};
const issuer='https://test.supabase.co',email='owner@example.test',reserved=new Set([email]);
const user={id:crypto.randomUUID(),email,emailVerified:true};
const add=(id,email,status='active')=>sql.query('INSERT INTO accounts (id,email,status,created_at,last_seen) VALUES (?,?,?,?,?)').run(id,email,status,Date.now(),Date.now());
add('canonical',email);sql.query("INSERT INTO licenses(email,plan,updated_at,updated_by) VALUES (?,'lifetime',?,?)").run(email,Date.now(),'owner');
sql.query('INSERT INTO cloud_libraries(account_id,revision,snapshot_key) VALUES (?,?,?)').run('canonical',7,'preserved-private-snapshot');
assert.equal(await independentDraftopusAccount(DB,issuer,user,reserved),null,'Default legacy protection remains');
assert.equal(await independentDraftopusAccount(DB,issuer,{...user,emailVerified:false},reserved,false,true),null,'Unverified email cannot link');
assert.deepEqual(await independentDraftopusAccount(DB,issuer,user,reserved,false,true),{id:'canonical',email,independent:true,legacyLibrary:true});
assert.equal(sql.query('SELECT COUNT(*) n FROM accounts').get().n,1,'No duplicate account created');
assert.equal(sql.query('SELECT plan FROM licenses WHERE email=?').get(email).plan,'lifetime');
assert.equal(sql.query('SELECT snapshot_key FROM cloud_libraries WHERE account_id=?').get('canonical').snapshot_key,'preserved-private-snapshot');
assert.equal(sql.query("SELECT COUNT(*) n FROM account_audit WHERE action='identity.website_linked'").get().n,1);
assert.equal(await independentDraftopusAccount(DB,issuer,{...user,id:crypto.randomUUID()},reserved,false,true),null,'A second subject cannot take a linked account');
for(const [address,status] of [['suspended@example.test','suspended'],['deleting@example.test','deleting'],['deleted@example.test','deleted']]){
 add(crypto.randomUUID(),address,status);assert.equal(await independentDraftopusAccount(DB,issuer,{...user,id:crypto.randomUUID(),email:address},new Set([address]),true,true),null);
}
add('duplicate-a','ambiguous@example.test');add('duplicate-b','ambiguous@example.test');
assert.equal(await independentDraftopusAccount(DB,issuer,{...user,id:crypto.randomUUID(),email:'ambiguous@example.test'},new Set(['ambiguous@example.test']),false,true),null,'Ambiguous accounts require support');
console.log('Verified-email website migration preserves canonical license/projects and rejects unverified, suspended, deleted, ambiguous and conflicting identities.');

const principal=await independentDraftopusAccount(DB,issuer,user,reserved);
const profile=await (await accountApi(new Request('https://app.draftopus.com/api/account'),{DB,KATCHAMAK_ADMIN_EMAIL:email},undefined,principal)).json();
assert.equal(profile.libraryPersistence,'legacy','Linked legacy users keep their original server library');
assert.equal(profile.license.active,true);
console.log('Existing licensed library persistence remains unchanged after website identity linking.');
