import assert from 'node:assert/strict';
import {CLOUD_STATUS_REFRESH_MS, acknowledgeCloudRecoveryNotice, cloudStatus, cloudStatusRefreshDelay, readCloudStatus} from '../src/lib/kachamak/project-sync.ts';

const quotaBytes=10_000_000_000;
const usage=(usedBytes)=>Response.json({usedBytes,quotaBytes,remainingBytes:quotaBytes-usedBytes,projects:[],canRead:true});
const reads=[];
let now=1000;
let used=2_340_000_000;
let delayRead;
const clock=Date.now;
const fetchBeforeTest=globalThis.fetch;
Date.now=()=>now;
globalThis.fetch=async (path,{headers,method})=>{
  if(method==='POST'){
    assert.equal(path,'/api/project-cloud/recovery-notice');
    used=3_000_000_000;
    return Response.json({});
  }
  const owner=headers.get('X-Draftopus-Account');
  reads.push({owner,path});
  const response=usage(owner==='writer-b'?125_000_000:used);
  if(delayRead){
    const pause=delayRead;
    delayRead=undefined;
    await pause;
  }
  return response;
};

try {
  const sync=cloudStatus('writer-a');
  const membership=readCloudStatus('writer-a');
  const storage=readCloudStatus('writer-a');
  const [confirmed,memberView,storageView]=await Promise.all([sync,membership,storage]);
  assert.equal(confirmed.usedBytes,2_340_000_000);
  assert.equal(confirmed.remainingBytes,7_660_000_000);
  assert.strictEqual(memberView,confirmed);
  assert.strictEqual(storageView,confirmed);
  assert.equal(reads.length,1,'Concurrent status readers share one request');
  now+=CLOUD_STATUS_REFRESH_MS-1;
  assert.equal(cloudStatusRefreshDelay('writer-a'),1);
  assert.strictEqual(await readCloudStatus('writer-a'),confirmed);
  assert.equal(reads.length,1,'Switching views uses the confirmed result until refresh');

  now++;
  assert.equal(cloudStatusRefreshDelay('writer-a'),0);
  let release;
  delayRead=new Promise(resolve=>{release=resolve;});
  const beforeChange=readCloudStatus('writer-a');
  await acknowledgeCloudRecoveryNotice('writer-a','order',1000);
  const afterChange=await readCloudStatus('writer-a');
  assert.equal(afterChange.usedBytes,3_000_000_000);
  release();
  assert.equal((await beforeChange).usedBytes,2_340_000_000);
  assert.strictEqual(await readCloudStatus('writer-a'),afterChange,'Stale reads cannot replace a post-mutation snapshot');
  assert.equal(reads.length,3);

  const accountExport=await cloudStatus('writer-a',true);
  assert.equal(reads.at(-1).path,'/api/project-cloud?download=account-deletion');
  assert.notStrictEqual(accountExport,afterChange);
  assert.strictEqual(await readCloudStatus('writer-a'),afterChange,'Account deletion exports use their own request');
  assert.equal((await readCloudStatus('writer-b')).usedBytes,125_000_000);
  assert.equal(reads.at(-1).owner,'writer-b');
  assert.equal((await readCloudStatus('writer-a')).usedBytes,3_000_000_000);
  assert.equal(reads.at(-1).owner,'writer-a');
} finally {
  Date.now=clock;
  globalThis.fetch=fetchBeforeTest;
}
console.log('Cloud status cache shares reads across settings, refreshes after changes, and isolates accounts and exports.');
