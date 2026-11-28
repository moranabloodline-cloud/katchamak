// Isolated browser storage on two devices; real Supabase Storage, local fixture sessions.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {randomUUID,createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,mkdir,readFile,readdir,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {build} from 'esbuild';
import {projectCloudApi} from './project-cloud-runtime.mjs';

const provider=process.env.SUPABASE_URL;
assert.ok(provider&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(provider),'Set the approved SUPABASE_URL.');
const chrome=[process.env.CHROME_BIN,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(path=>path&&existsSync(path));
assert.ok(chrome,'Set CHROME_BIN to an installed Chromium-based browser.');
const compiled=await build({entryPoints:['tests/fixtures/hosted-cloud-device.tsx'],bundle:true,write:false,platform:'browser',format:'esm',jsx:'automatic',
  define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_KATCHAMAK_DESKTOP':'"0"'}});
assert.ok(process.stdin.isTTY,'Use a terminal for the hidden, test-only token prompt.');
process.stdin.setRawMode(true);process.stdin.setEncoding('utf8');
console.log('Ready for protected Cloud gateway token.');
const key=await new Promise(resolveKey=>{
  let value='';
  function receive(input){
    if(input.includes('\u0003'))process.exit(1);
    value+=input;if(!/[\r\n]/.test(value))return;
    process.stdin.off('data',receive);process.stdin.pause();process.stdin.setRawMode(false);resolveKey(value.trim());value='';
  }
  process.stdin.on('data',receive);
});
assert.ok(/^dcw_[a-f0-9]{64}$/.test(key),'Invalid Cloud-only token format.');
const env={SUPABASE_URL:provider,DRAFTOPUS_CLOUD_GATEWAY_KEY:key,DRAFTOPUS_CLOUD_STORAGE_ENABLED:'1',DRAFTOPUS_CLOUD_HISTORY_VERSIONS:'10'};
const account='qa-browser-'+randomUUID();
const actor={accountId:account,applicationAccess:true,cloudAccess:true,recoveryAccess:true};
const start='/start/'+randomUUID(), sessions=new Set(),dir=await mkdtemp(join(tmpdir(),'draftopus-browser-smoke-'));
const downloads=join(dir,'downloads');await mkdir(downloads);
let origin,cdp,child,project;
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,origin).pathname;
    if(path===start){
      const id=randomUUID();sessions.add(id);
      res.writeHead(303,{'Set-Cookie':'fixture='+id+'; HttpOnly; SameSite=Strict; Path=/','Location':'/'});res.end();return;
    }
    if(!sessions.has((req.headers.cookie||'').match(/(?:^|; *)fixture=([a-f0-9-]+)/)?.[1])){res.writeHead(401).end();return;}
    if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'}).end('<main id="panel"></main><script type="module">import { launch } from "/bundle.js";window.fixture=await launch('+JSON.stringify(account)+');</script>');return;}
    if(path==='/bundle.js'){res.writeHead(200,{'Content-Type':'text/javascript'}).end(compiled.outputFiles[0].contents);return;}
    let response;
    if(path==='/api/account')response=Response.json({id:account,email:'fixture@example.invalid',license:{active:true},libraryPersistence:'local'});
    else if(path==='/api/library'&&req.method==='GET')response=Response.json({revision:0,snapshot:{novels:[],collections:[]}});
    else if(path.startsWith('/api/project-cloud')){
      const parts=[];for await(const chunk of req)parts.push(chunk);
      response=await projectCloudApi(new Request(origin+req.url,{method:req.method,headers:req.headers,...(parts.length?{body:Buffer.concat(parts)}:{})}),env,actor);
    }else response=new Response(null,{status:404});
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500).end();}
});
async function waitFor(read,description,timeout=75000,interval=350){
  const until=Date.now()+timeout;
  do{const value=await read();if(value)return value;await delay(interval);}while(Date.now()<until);
  throw new Error('Timed out waiting for '+description);
}
function connect(url){
  const socket=new WebSocket(url),pending=new Map();let serial=0;
  socket.onmessage=event=>{
    const data=JSON.parse(event.data),wait=pending.get(data.id);if(!wait)return;
    pending.delete(data.id);if(data.error)wait.reject(new Error(data.error.message));else wait.resolve(data.result);
  };
  return new Promise((accept,reject)=>{
    socket.onerror=reject;
    socket.onopen=()=>accept({close:()=>socket.close(),call(method,params={},sessionId){
      const id=++serial;
      return new Promise((resolveCall,rejectCall)=>{
        pending.set(id,{resolve:resolveCall,reject:rejectCall});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));
      });
    }});
  });
}
async function device(){
  const {browserContextId}=await cdp.call('Target.createBrowserContext');
  const {targetId}=await cdp.call('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp.call('Target.attachToTarget',{targetId,flatten:true});
  const call=(method,params={})=>cdp.call(method,params,sessionId);
  const js=async expression=>{
    const data=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if(data.exceptionDetails)throw new Error(data.exceptionDetails.exception?.description||'Browser script failed.');
    return data.result.value;
  };
  await cdp.call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads,browserContextId});
  await call('Network.enable');await call('Page.navigate',{url:origin+start});
  await waitFor(()=>js('Boolean(window.fixture)'),'signed-in device initialization');
  return {call,js,click:label=>waitFor(()=>js(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>!b.disabled&&b.textContent===${JSON.stringify(label)});if(!b)return false;b.click();return true})()`),label)};
}
const online=(browser,enabled)=>browser.call('Network.emulateNetworkConditions',{offline:!enabled,latency:0,downloadThroughput:-1,uploadThroughput:-1});
try{
  await new Promise(done=>server.listen(0,'127.0.0.1',done));origin='http://127.0.0.1:'+server.address().port;
  child=spawn(chrome,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--disable-dev-shm-usage',
    '--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore',windowsHide:true});
  const endpoint=await waitFor(()=>readFile(join(dir,'DevToolsActivePort'),'utf8').catch(()=>null),'new isolated browser');
  const [port,path]=endpoint.trim().split(/\r?\n/);
  cdp=await connect('ws://127.0.0.1:'+port+path);
  const a=await device();project=await a.js('fixture.create()');
  await a.click('Sync project');
  await waitFor(async()=>await a.js('fixture.revision()')===1,'first hosted revision');
  const b=await device();
  assert.equal(await b.js('fixture.state()'),null);
  await b.click('Download to this device');
  const initial=await waitFor(()=>b.js('fixture.state()'),'second device download');
  const expectedHash=createHash('sha256').update('Draftopus isolated browser attachment.\n').digest('hex');
  assert.equal(initial.id,project);assert.equal(initial.content,'<p>First device</p>');assert.equal(initial.synopsis,'Fixture metadata');
  assert.match(initial.cover,/^data:image\/png;base64,/);assert.equal(initial.hash,expectedHash);
  console.log('Two independent Chrome contexts restored text, metadata, image and attachment from hosted Storage.');
  await online(a,false);
  await a.js("fixture.edit('Written offline')");
  assert.equal((await a.js('fixture.state()')).content,'<p>Written offline</p>');
  assert.equal(await b.js('fixture.revision()'),1);
  await online(a,true);
  await a.call('Page.bringToFront');
  await waitFor(async()=>await a.js('fixture.revision()')===2,'automatic reconnected hosted revision',90000,2000);
  await b.call('Page.bringToFront');
  await waitFor(async()=>(await b.js('fixture.state()'))?.content==='<p>Written offline</p>','automatic second-device pull',90000);
  const fresh=await b.js('fixture.state()');
  assert.equal(fresh.content,'<p>Written offline</p>');assert.equal(fresh.hash,expectedHash);assert.equal(fresh.cover,initial.cover);
  // Reopen the storage panel so the export button refers to the new server head.
  await b.call('Page.reload',{ignoreCache:true});await waitFor(()=>b.js('Boolean(window.fixture)'),'reopened second device');
  await b.click('Export project and files');
  const archive=await waitFor(async()=>(await readdir(downloads)).find(name=>name.endsWith('-v2.tar')),'native browser archive download');
  const tar=join(downloads,archive);
  const exported=JSON.parse(execFileSync('tar',['-xOf',tar,'project.json']).toString());
  const [attachment]=JSON.parse(execFileSync('tar',['-xOf',tar,'files.json']).toString());
  assert.equal(exported.sections.binder[0].content,fresh.content);assert.equal(exported.cover.image,fresh.cover);
  assert.equal(createHash('sha256').update(execFileSync('tar',['-xOf',tar,attachment.path])).digest('hex'),expectedHash);
  console.log('Offline IndexedDB save, restored connection, second-device pull, reload and native TAR export passed. Attachment SHA-256 '+expectedHash);
}finally{
  cdp?.close();
  if(child){const exited=new Promise(r=>child.once('exit',r));child.kill();await Promise.race([exited,delay(2000)]);}
  if(project&&origin){
    const fixed={'X-Draftopus-Account':account,Origin:origin,'Content-Type':'application/json'};
    const status=await projectCloudApi(new Request(origin+'/api/project-cloud',{headers:fixed}),env,actor);
    const current=(await status.json()).projects?.find(p=>p.projectId===project&&!p.deleted);
    if(current){
      const removed=await projectCloudApi(new Request(origin+'/api/project-cloud/projects/'+project,{method:'DELETE',headers:fixed,body:JSON.stringify({baseRevision:current.revision})}),env,actor);
      assert.equal(removed.status,200,'Isolated test Cloud copy cleanup failed.');
    }
  }
  server.closeAllConnections();server.close();
  if(dirname(resolve(dir))===resolve(tmpdir())&&dir.includes('draftopus-browser-smoke-'))await rm(dir,{force:true,recursive:true,maxRetries:5,retryDelay:300});
}
