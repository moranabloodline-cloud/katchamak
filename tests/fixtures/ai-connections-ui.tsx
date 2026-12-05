import {createRoot} from 'react-dom/client';
import {AIConnections} from '../../src/components/kachamak/AIConnections';

// Isolated visual fixture. No real account, production requests, credentials or manuscripts.
let revoked=false;
window.fetch=async input=>{
  const url=String(input);
  if(url.startsWith('/api/ai-connections?id=')){revoked=true;return Response.json({revoked:true});}
  if(url.startsWith('/api/ai-connections'))return Response.json({enabled:true,endpoint:'https://app.draftopus.com/api/mcp',connections:[
    {id:'synthetic-connection',name:'Synthetic test assistant',scope:'projects:read projects:write',expires:Date.now()+86400000,revokedAt:revoked?Date.now():null,lastUsed:Date.now()},
  ],activity:[]});
  if(url.startsWith('/api/projects/'))return Response.json({keys:[],endpoint:'https://app.draftopus.com/api/v1/projects/synthetic',canCreate:false,reason:'This is an isolated visual test.'});
  return new Response(null,{status:404});
};
createRoot(document.getElementById('root')!).render(<main className="mx-auto max-w-3xl p-4 sm:p-8"><AIConnections accountId="synthetic" projectId="synthetic" projectTitle="Draftopus — AI Agent Integration Demo" onBusyChange={()=>{}}/></main>);
