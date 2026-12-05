import {build} from 'esbuild';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const js=await build({entryPoints:['tests/fixtures/ai-connections-ui.tsx'],bundle:true,write:false,format:'iife',platform:'browser',target:'es2022'});
const css=await postcss([tailwind()]).process(await readFile('src/app/globals.css','utf8'),{from:'src/app/globals.css'});
const page='<!doctype html><html lang="en" class="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Draftopus AI Connections — synthetic QA</title><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
if(process.argv[2]==='--static'){
  const directory=process.argv[3];if(!directory)throw new Error('Supply a temporary preview directory.');
  await mkdir(directory+'/out',{recursive:true});await mkdir(directory+'/.openai',{recursive:true});
  await writeFile(directory+'/out/index.html',page);await writeFile(directory+'/out/fixture.js',js.outputFiles[0].contents);await writeFile(directory+'/out/fixture.css',css.css);
  await writeFile(directory+'/.openai/hosting.json',JSON.stringify({static:{directory:'out'}}));
  console.log('Synthetic static preview prepared.');process.exit(0);
}
const server=Bun.serve({hostname:'0.0.0.0',port:4175,fetch(request){
  const path=new URL(request.url).pathname;
  if(path==='/fixture.js')return new Response(js.outputFiles[0].contents,{headers:{'Content-Type':'application/javascript'}});
  if(path==='/fixture.css')return new Response(css.css,{headers:{'Content-Type':'text/css'}});
  return new Response(page,{headers:{'Content-Type':'text/html'}});
}});
console.log('Synthetic AI Connections UI: '+server.url);
