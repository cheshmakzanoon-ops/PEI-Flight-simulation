import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [repo,art,out]=process.argv.slice(2),asset=repo+'/public/world/woodland/crown-v1/';
const sha=(x:Uint8Array)=>createHash('sha256').update(x).digest('hex');
const pin=read(asset+'index.json');
assert.equal(sha(pin),'54e8689b87a9dc0009ca79e92635460afb459813100d95f634af4be8cf86655a');
const cat=JSON.parse(pin.toString()), exact=cat.tiles.find((t:{id:string})=>t.id==='7-8');
assert.equal(exact.sha256,'79efbae308ef7e00a0417ab530b7225942ce229cc563bfd5ec2604858592e126');
const each=new Map(cat.packs.map((x:{file:string;bytes:number;sha256:string})=>{
 const raw=read(asset+x.file);assert.equal(sha(raw),x.sha256);assert.equal(raw.byteLength,x.bytes);
 return [x.file,raw] as const;
}));
const request:typeof fetch=async(url,init)=>{
 const p=new URL(String(url)).pathname.split('/').at(-1)!;
 if(p==='index.json')return new Response(pin);
 const raw=each.get(p) as Buffer|undefined;
 const m=new Headers(init?.headers).get('Range')?.match(/^bytes=(\d+)-(\d+)$/);
 if(!m||!raw)return new Response(null,{status:404});
 const a=Number(m[1]),b=Number(m[2]);assert(a>=0&&b<raw.length&&b>=a);
 return new Response(raw.subarray(a,b+1),{status:206,headers:{'Content-Range':`bytes ${a}-${b}/${raw.length}`}});
};
const {ForestStream}=await import(pathToFileURL(repo+'/src/sim/forest-stream.ts').href);
const q=new ForestStream('http://offline.invalid/',request,'crown');
const src=JSON.parse(read(art+'/source.json','utf8'));
await q.warm((src.focus[0]+src.focus[2])/2,(src.focus[1]+src.focus[3])/2);
const all=src.roots.filter((r:{eligible:boolean})=>r.eligible).map((r:{key:string;row:number[]})=>{
 const z=q.ratio(r.row[0],r.row[2]);return {key:r.key,category:r.row[5]>=2?'conifer-like':'broadleaf-like',height:r.row[3],ratio:z||null,standBase:z?r.row[3]*z:null};
});
assert.equal(all.length,191);
function quant(a:number[]){a.sort((x,y)=>x-y);return [.0,.1,.5,.9,1].map(v=>+(a[Math.round(v*(a.length-1))]?.toFixed(4)??'0'))}
function row(a:typeof all){const yes=a.filter((x:{ratio:number|null})=>x.ratio!==null);return {total:a.length,supported:yes.length,
 ratioMinP10MedianP90Max:quant(yes.map((r:{ratio:number})=>r.ratio)),
 heightMMinP10MedianP90Max:quant(a.map((r:{height:number})=>r.height)),
 nativeEstimateScaledBaseMMinP10MedianP90Max:quant(yes.map((r:{standBase:number})=>r.standBase))}}
const report={scope:'Existing published EFI2020 stand base-to-live-crown ratio sampled using ordinary crown streamer; no individual tree survey, optical visibility, new design or field inference. A positive ratio is interpolation through same dated 20 m dominant/co-dominant stand estimates. Applied to virtual row width/height only for shape planning.',
 sha:sha(pin),tile:exact.sha256,all:row(all),
 broadleafLike:row(all.filter((x:{category:string})=>x.category==='broadleaf-like')),
 coniferLike:row(all.filter((x:{category:string})=>x.category==='conifer-like')),samples:all};
writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({all:report.all,broadleafLike:report.broadleafLike,coniferLike:report.coniferLike}));
