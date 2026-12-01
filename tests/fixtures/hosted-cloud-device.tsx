import {createRoot} from 'react-dom/client';
import * as library from '../../src/lib/kachamak/cloud-library';
import {deviceFiles,deviceLibrary} from '../../src/lib/kachamak/device-library';
import {useKachamak} from '../../src/lib/kachamak/store';
import {projectImageSrc} from '../../src/lib/kachamak/project-image';
import {ProjectCloudPanel} from '../../src/components/kachamak/ProjectCloudPanel';
import {WebLibraryStorage} from '../../src/components/kachamak/WebLibraryStorage';
import {cloudStatus} from '../../src/lib/kachamak/project-sync';

const textFile='Draftopus isolated browser attachment.\n';
export async function launch(owner:string){
  await library.initializeWebLibrary();
  createRoot(document.querySelector('#panel')!).render(<WebLibraryStorage><ProjectCloudPanel accountId={owner}/></WebLibraryStorage>);
  const select=()=>useKachamak.getState().novels[0];
  async function edit(words:string){
    const novel=select();useKachamak.setState({activeNovelId:novel.id});
    useKachamak.getState().updateNode('binder','opening',{content:'<p>'+words+'</p>'});
    await library.saveWebLibrary();
  }
  return {
    async create(){
      const id=await library.createWebProject('Two-device cloud fixture','Isolated writer',null);
      useKachamak.setState(s=>({novels:s.novels.map(n=>n.id===id?{...n,
        cover:{...n.cover,image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMwdW0HAAG0AQIxPO6aAAAAAElFTkSuQmCC'},
        sections:{...n.sections,binder:[{id:'opening',kind:'doc',title:'Chapter',synopsis:'Fixture metadata',content:'<p>First device</p>',notes:'Evidence',status:'',label:'',children:[],createdAt:1,updatedAt:2}]}}:n)}));
      await library.saveWebLibrary();await library.addProjectAttachment(new File([textFile],'research.txt',{type:'text/plain'}),id);
      return id;
    },
    edit,
    async state(){
      const lib=await deviceLibrary(owner),novel=lib?.snapshot.novels[0];
      if(!novel)return null;
      const files=await deviceFiles(owner,novel.id);
      const hash=files.length?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await files[0].blob.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join(''):null;
      return {id:novel.id,content:novel.sections.binder[0]?.content,synopsis:novel.sections.binder[0]?.synopsis,
        cover:projectImageSrc(novel.gallery,novel.cover.image),hash,name:files[0]?.name};
    },
    async revision(){const status=await cloudStatus(owner);return status.projects.find(p=>!p.deleted)?.revision||0;},
  };
}
