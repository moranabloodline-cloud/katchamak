import {accountDeletionExports,deletionAccepted,deletionConsequences,requestAccountDeletion} from './account-deletion-client';

const section=document.querySelector<HTMLElement>('[data-account-deletion]');
if(section) {
  const id=section.dataset.accountDeletion!;
  const form=section.querySelector<HTMLFormElement>('form')!;
  const exports=section.querySelector('details')!;
  const confirm=section.querySelector<HTMLInputElement>('[name=confirmation]')!;
  const code=section.querySelector<HTMLInputElement>('[name=code]')!;
  const codeField=section.querySelector<HTMLElement>('[data-code]')!;
  const submit=section.querySelector<HTMLButtonElement>('[type=submit]')!;
  const resend=section.querySelector<HTMLButtonElement>('[data-resend]')!;
  const feedback=section.querySelector<HTMLElement>('[role=status]')!;
  const consequences=section.querySelector<HTMLUListElement>('[data-consequences]')!;
  let challenge='', busy=false;
  for(const wording of deletionConsequences){
    const item=document.createElement('li');item.textContent=wording;consequences.append(item);
  }
  function update(){
    submit.disabled=busy||confirm.value!=='DELETE'||(!!challenge&&!/^\d{6,10}$/.test(code.value.trim()));
    confirm.readOnly=!!challenge;
    codeField.hidden=!challenge;
    resend.disabled=busy;
    submit.textContent=challenge?'Delete permanently':'Send verification code';
  }
  async function send(action:'start'|'confirm'){
    if(busy)return;
    busy=true;update();feedback.textContent='';
    try{
      const data=await requestAccountDeletion(id,{action,confirmation:confirm.value,challenge,code:code.value});
      if(data.accepted){
        form.hidden=true;
        exports.hidden=true;
        feedback.textContent=deletionAccepted;
        return;
      }
      challenge=data.challenge??'';
      code.value='';
      feedback.textContent='Verification code sent.';
      codeField.hidden=false;
      code.focus();
    }catch(error){feedback.textContent=error instanceof Error?error.message:'Try again shortly.';}
    finally{busy=false;update();}
  }
  form.addEventListener('input',update);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!submit.disabled)void send(challenge?'confirm':'start');
  });
  resend.addEventListener('click',()=>void send('start'));
  for(const source of ['device','cloud'] as const){
    const list=section.querySelector<HTMLUListElement>('[data-export-'+source+']')!;
    void accountDeletionExports(id,source).then(projects=>{
      list.replaceChildren();
      if(!projects.length)list.textContent='No projects available for export.';
      for(const project of projects){
        const item=document.createElement('li'), button=document.createElement('button');
        button.className='action';button.type='button';button.textContent='Export '+project.label;
        button.addEventListener('click',async()=>{
          if(busy)return;
          busy=true;button.disabled=true;update();
          try{await project.download();feedback.textContent='Download started.';}
          catch(error){feedback.textContent=error instanceof Error?error.message:'Could not start download.';}
          finally{busy=false;button.disabled=false;update();}
        });
        item.append(button);list.append(item);
      }
    }).catch(()=>{list.textContent='Could not list these projects. Refresh this page to try again.';});
  }
  update();
}
