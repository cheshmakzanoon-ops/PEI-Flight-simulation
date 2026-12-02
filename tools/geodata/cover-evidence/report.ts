import {readFileSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {screen,type Cell,type Window} from './screen.ts';
const [, ,input,output]=process.argv;
if(!input||!output||process.argv.length!==4)throw Error('Usage: report.ts registered-input.json new-report.json');
if(statSync(input).size>128*1024*1024)throw Error('Window file exceeds 128 MiB');
const raw=readFileSync(input),r=JSON.parse(raw.toString()) as {window:Window;inputCitations:string[];rows:readonly Cell[]};
if(!Array.isArray(r.inputCitations)||r.inputCitations.length<3||r.inputCitations.length>25)
 throw Error('Three to 25 registered source citations are required');
const ids=r.inputCitations.map(raw=>{
 if(typeof raw!=='string'||raw.length>2048||raw.trim()!==raw||!raw.startsWith('https://'))throw Error('Invalid source citation');
 const url=new URL(raw);
 if(url.protocol!=='https:'||!url.hostname||url.username||url.password)throw Error('HTTPS source citations must not contain credentials');
 url.hash='';
 return url.href;
});
if(new Set(ids).size!==ids.length)throw Error('Duplicate source citations');
const cells=screen(r.window,r.rows),counts={'retained':0,'low-vegetation-context':0,'potential-vegetation-mass':0};
for(const cell of cells)counts[cell.kind]++;
writeFileSync(output,JSON.stringify({
 scope:'Detached source screening; no land-use, individual tree, street or runtime placement claim.',
 inputSHA256:createHash('sha256').update(raw).digest('hex'),observationDates:[r.window.earlyDate,r.window.lateDate],window:r.window,
 counts,sourceCitations:r.inputCitations,cells
},null,2)+'\n',{flag:'wx'});
