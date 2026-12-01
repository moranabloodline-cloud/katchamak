import {deviceFiles,deviceLibrary} from './device-library';
import {downloadProjectArchive} from './project-archive';
import {cloudStatus,restoreProject} from './project-sync';
import {requestJson} from './request-json';

export const deletionConsequences = [
  'Your account and profile will be removed. Your Lifetime license will end and cannot be transferred.',
  'Any active Cloud subscription will be canceled immediately. Account deletion does not issue a refund.',
  'Cloud projects, attachments and version history will be permanently removed. Payment records required for accounting or legal purposes may be retained.',
  'Projects and files on your devices will stay where they are. Export them first so you can open them without this account.',
];
export const deletionAccepted = 'Deletion requested. Your account is locked while Draftopus cancels Cloud billing and removes your data.';

export async function requestAccountDeletion(accountId:string, values:Record<string,string>) {
  const {response,data}=await requestJson('/api/account/deletion',{
    method:'POST',headers:{'X-Draftopus-Account':accountId},body:new URLSearchParams(values),
  });
  if (!response.ok) throw new Error(data.error || 'Could not continue with account deletion.');
  return data as {challenge?:string;accepted?:boolean};
}

export type DeletionExport = {key:string;label:string;download:()=>Promise<void>};
export async function accountDeletionExports(accountId:string, source:'device'|'cloud'):Promise<DeletionExport[]> {
  if (source==='device') {
    const local=await deviceLibrary(accountId);
    return (local?.snapshot.novels??[]).map(novel=>({
      key:novel.id,label:novel.title||'Untitled project',
      async download() {
        const library=await deviceLibrary(accountId);
        const current=library?.snapshot.novels.find(book=>book.id===novel.id);
        if (!library || !current) throw new Error('This project is no longer available on this device.');
        if (library.legacyFiles.includes(novel.id))
          throw new Error('Open the writing workspace to finish copying this project’s attachments, then export it.');
        downloadProjectArchive(current,await deviceFiles(accountId,novel.id),library.revision);
      },
    }));
  }
  const cloud=await cloudStatus(accountId,true);
  return cloud.projects.filter(project=>!project.deleted&&project.revision>0).map(project=>({
    key:project.projectId,label:project.title||'Untitled project',
    async download() {
      const {novel,files}=await restoreProject(accountId,project.projectId,project.revision,true);
      downloadProjectArchive(novel,files,project.revision);
    },
  }));
}
