import {Database} from 'bun:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {accountApi} from '../../scripts/accounts-runtime.mjs';
import {cloudLibraryApi} from '../../scripts/cloud-library-runtime.mjs';
import {aiAgentDemo} from './ai-agent-demo.ts';
export function aiEnvironment(t){
  const sql=new Database(':memory:');sql.exec('PRAGMA foreign_keys=ON');
  for(const file of readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+file,'utf8'));
  const DB={prepare(query){const stmt=sql.query(query);const bound=(values=[])=>({statement:query,params:values,bind:(...args)=>bound(args),first:()=>stmt.get(...values),all:()=>({results:stmt.all(...values)}),run:()=>({meta:{changes:stmt.run(...values).changes}})});return bound();},batch:statements=>sql.transaction(()=>statements.map(s=>s.run()))()};
  const objects=new Map();
  const BUCKET={async get(key){return objects.has(key)?new Response(objects.get(key)):null;},async put(key,value){objects.set(key,new Uint8Array(await new Response(value).arrayBuffer()));return {};},async delete(key){objects.delete(key);}};
  const owners=['author-a','author-b'].map(id=>({id,email:id+'@example.invalid'}));
  for(const owner of owners){
    sql.query('INSERT INTO accounts(id,email,created_at,last_seen) VALUES(?,?,1,?)').run(owner.id,owner.email,Date.now());
    sql.query("INSERT INTO licenses(email,plan,updated_at,updated_by) VALUES(?,'lifetime',1,'fixture')").run(owner.email);
    const novel=aiAgentDemo();if(owner.id==='author-b')novel.sections.binder[0].content='OTHER ACCOUNT PRIVATE TEXT';
    const key='accounts/'+createHash('sha256').update(owner.id).digest('hex')+'/library/fixture.json';
    objects.set(key,new TextEncoder().encode(JSON.stringify({novels:[novel],collections:[]})));
    sql.query('INSERT INTO cloud_libraries(account_id,revision,snapshot_key,updated_at) VALUES(?,1,?,1)').run(owner.id,key);
  }
  const env={DB,BUCKET,DRAFTOPUS_AI_CONNECTIONS:'preview',DRAFTOPUS_LEGACY_EMAILS:JSON.stringify(owners.map(o=>o.email))};
  const previous={accountApi:globalThis.accountApi,cloudLibraryApi:globalThis.cloudLibraryApi};
  globalThis.accountApi=accountApi;globalThis.cloudLibraryApi=cloudLibraryApi;
  t.after(()=>{Object.assign(globalThis,previous);sql.close();});
  return {sql,env,objects,owners};
}
