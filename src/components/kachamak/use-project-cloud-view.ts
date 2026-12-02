'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {projectCloudView, useWebLibrary} from '@/lib/kachamak/cloud-library';
import {useLocalRecovery} from '@/lib/kachamak/local-recovery';
import {CLOUD_STATUS_REFRESH_MS, cloudStatusRefreshDelay} from '@/lib/kachamak/project-sync';

type CloudView = Awaited<ReturnType<typeof projectCloudView>>;
const gbFormat = new Intl.NumberFormat(undefined, {maximumFractionDigits:3});
export const formatCloudGb = (bytes:number) => gbFormat.format(bytes/1e9)+' GB';

export function useProjectCloudView(accountId:string, includeJobs=false) {
  const ready=useWebLibrary(s=>s.ready);
  const owner=useLocalRecovery(s=>s.owner);
  const enabled=ready&&owner===accountId;
  const [result,setResult]=useState<{owner:string; view:CloudView|null; error:string|null}|null>(null);
  if(!enabled&&result)setResult(null);
  const latest=useRef(0);
  const refresh=useCallback(async ()=>{
    if(!enabled)return;
    const request=++latest.current;
    try {
      const view=await projectCloudView(accountId,includeJobs);
      if(request===latest.current)setResult({owner:accountId,view,error:null});
    } catch(error) {
      if(request===latest.current)setResult({owner:accountId,view:null,error:error instanceof Error?error.message:'Cloud status unavailable.'});
    }
  },[accountId,enabled,includeJobs]);

  useEffect(()=>{
    if(!enabled)return;
    let stopped=false;
    let timer:ReturnType<typeof setTimeout>;
    async function poll(initial=false){
      const visible=initial||document.visibilityState==='visible';
      if(visible)await refresh();
      if(!stopped)timer=setTimeout(poll,visible?cloudStatusRefreshDelay(accountId):CLOUD_STATUS_REFRESH_MS);
    }
    void poll(true);
    return ()=>{stopped=true;clearTimeout(timer);latest.current++;};
  },[accountId,enabled,refresh]);

  const current=enabled&&result?.owner===accountId?result:null;
  return {view:current?.view,error:current?.error,refresh};
}
