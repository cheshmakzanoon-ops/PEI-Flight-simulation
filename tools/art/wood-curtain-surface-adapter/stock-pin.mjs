import {pathToFileURL} from "node:url";
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const sha=x=>createHash('sha256').update(x).digest('hex');
export async function takeExactCurtainShaders(repo){
 const p=resolve(repo),w=readFileSync(resolve(p,'src/render/world.ts'),'utf8');
 const find=n=>{const t=new RegExp('const '+n+'=`([\\s\\S]+?)`;','g'),m=[...w.matchAll(t)];if(m.length!==1)throw new Error('changed world field '+n);return m[0][1];};
 const vertex=find('vertex'),fp=find('fp'),out=find('out');
 const h=w.indexOf('const cliffFrag='),e=w.indexOf('const landFrag=');
 if(!(h>=0&&e>h))throw new Error('changed curtain fragment generator');
 const split=w.slice(h,e),m=split.match(/\+\x60([\s\S]+)\x60\+out;\s*$/);
 if(!m)throw new Error('changed curtain template');
 // Remove exactly the five local conditional substitutions in its ordinary false/false/false/false mode.
 // Keep each closing interpolation brace consumed. A change to any old template is a refusal.
 const body=m[1].replace(/\$\{baywalk\?'[^']*':''\}|\$\{(?:east|basin|baywalk|tryonRock)\?`[^\x60]*`:''\}/g,'');
 if(body.includes('${')||!body.startsWith('\n \n void main()'))throw new Error('unreconciled template');
 const plain=fp+body+out;
 const from=resolve(p,'src/render/aerial-perspective-lab.ts');
 const {labAerialFragment}=await import(pathToFileURL(from).href);
 const air=labAerialFragment(plain);
 if(air?.role!=='surface')throw new Error('unknown atmosphere profile');
 return {vertex,plain,aerial:air.fragment,sha:{vertex:sha(vertex),plain:sha(plain),aerial:sha(air.fragment)}};
}
if(process.argv[1]===new URL(import.meta.url).pathname)console.log(JSON.stringify((await takeExactCurtainShaders(process.argv[2])).sha,null,2));
