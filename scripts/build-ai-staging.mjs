import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
import {stagingOrigin} from './ai-staging.mjs';

const manifest=JSON.parse(await readFile('.openai/hosting.json','utf8'));
if(manifest.project_id!=='appgprj_6b145d9ec56c819185af06b372cbee69')throw new Error('Refusing to package staging under another Site identity.');
const check=await build({entryPoints:['scripts/ai-staging-check.mjs'],bundle:true,write:false,format:'esm',platform:'browser',target:'es2022',minify:true});
const wrapper=await build({stdin:{contents:'export {createAIStagingWorker} from "./scripts/ai-staging.mjs";',resolveDir:process.cwd()},bundle:true,write:false,format:'iife',globalName:'aiStaging',platform:'browser',target:'es2022'});
const worker=await readFile('dist/server/index.js','utf8');
if(!worker.includes('export default sitesWorker;'))throw new Error('Expected the existing Draftopus Worker packaging.');
await writeFile('dist/server/index.js',worker.replace('export default sitesWorker;',()=>wrapper.outputFiles[0].text+'\nexport default aiStaging.createAIStagingWorker(sitesWorker,{sourceVersion:SOURCE_VERSION,checkJs:'+JSON.stringify(check.outputFiles[0].text)+'});\n'));
const syntax=spawnSync('node',['--check','dist/server/index.js'],{encoding:'utf8',maxBuffer:128000,timeout:30000});
if(syntax.status!==0)throw new Error('Staging Worker syntax validation failed: '+(syntax.stderr??'').slice(0,300));
await mkdir('dist/.openai',{recursive:true});await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Isolated synthetic staging packaged for '+stagingOrigin);
