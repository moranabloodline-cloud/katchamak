import { downloadProjectArchive } from './project-archive';
import { cloudStatus, restoreProject } from './project-sync';

async function showCloudDownloads(accountId: string, list: HTMLUListElement, status: HTMLElement) {
  try {
    const cloud = await cloudStatus(accountId);
    const projects = cloud.canRead ? cloud.projects.filter(project => !project.deleted && project.revision > 0) : [];
    status.textContent = projects.length ? '' : 'No Cloud projects are available to download.';
    for (const project of projects) {
      const row = document.createElement('li');
      const title = document.createElement('span');
      title.textContent = project.title || 'Untitled project';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'action';
      button.textContent = 'Download project';
      button.setAttribute('aria-label', 'Download project: ' + title.textContent);
      button.addEventListener('click', async () => {
        const buttons = list.querySelectorAll('button');
        buttons.forEach(control => { control.disabled = true; });
        status.textContent = 'Preparing ' + title.textContent + '…';
        try {
          const { novel, files } = await restoreProject(accountId, project.projectId, project.revision);
          downloadProjectArchive(novel, files, project.revision);
          status.textContent = 'Download started for ' + title.textContent + '.';
        } catch {
          status.textContent = 'Could not download ' + title.textContent + '. Try again or contact support.';
        } finally {
          buttons.forEach(control => { control.disabled = false; });
        }
      });
      row.append(title, button);
      list.append(row);
    }
  } catch {
    status.textContent = 'Could not load Cloud projects. Refresh this page to try again.';
  }
}

const recovery = document.querySelector<HTMLElement>('[data-recovery-account]');
const accountId = recovery?.dataset.recoveryAccount;
const list = recovery?.querySelector<HTMLUListElement>('[data-recovery-projects]');
const status = recovery?.querySelector<HTMLElement>('[data-recovery-status]');
if (accountId && list && status) void showCloudDownloads(accountId, list, status);
