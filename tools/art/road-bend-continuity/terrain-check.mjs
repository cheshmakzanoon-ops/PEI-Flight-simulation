/** Check only canonical available signed elevation receipts at wedge locations. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const root=resolve(process.argv[2]),out=resolve(process.argv[3]),data=resolve(root,'public/world');
const src=f=>import(pathToFileURL(resolve(root,'src/sim',f+'.ts')));
const {Terrain}=await src('terrain');
const {GROUND_LIFT,loadCoastalSurveys}=await src('coastal-terrain');
const {loadInlandSurveys}=await src('inland-terrain');
const {geographic}=await src('geo');
const hash=b=>createHash('sha256').update(b).digest('hex');
const info=JSON.parse(readFileSync(resolve(data,'terrain.json'))),raw=gunzipSync(readFileSync(resolve(data,info.file)));
assert.equal(hash(raw),info.sha256);
const bytes=Uint8Array.from(raw);
const stock=new Set();
const local=async request=>{
 const url=new URL(String(request));
 assert.equal(url.origin,'https://local.invalid');
 const path=resolve(data,url.pathname.slice(1));
 assert.ok(path.startsWith(data+'/'));
 try{const b=readFileSync(path);stock.add([url.pathname.slice(1),hash(b)].join('|'));return new Response(b);}
 catch(e){if(e.code==='ENOENT')return new Response(null,{status:404});throw e;}
};
const [coasts,inland]=await Promise.all([loadCoastalSurveys('https://local.invalid/',local),loadInlandSurveys('https://local.invalid/',local)]);
const T=new Terrain(info,new Int16Array(bytes.buffer),coasts,inland);
const proof=JSON.parse(readFileSync(resolve(dirname(out),'native-emitted-corner-segments.json')));
const items=[];
for(const row of proof.cases){
 const [tx,tz]=row.tile.map(x=>(x+.5)*5000),h=(x,z)=>inland.length?T.coastalGrids.find(g=>g.near(x,z))?.height(x,z)??T.atlasElevation(x,z):T.meshElevation(x,z);
 const input=[0,3,6].map(n=>[row.threeVertices[n]+tx,row.threeVertices[n+2]+tz]),[x,z]=input[0];
 const roadY=Math.fround(h(x,z)+.55),points=[];
 for(let a=0;a<=8;a++)for(let b=0;b<=8-a;b++){
  const [v,w]=[0,1].map(i=>input[0][i]*(1-(a+b)/8)+input[1][i]*a/8+input[2][i]*b/8);
  points.push([T.isLand(v,w),roadY-(T.meshElevation(v,w)+GROUND_LIFT)]);
 }
 items.push({place:row.place,row:row.row,point:row.point,tile:row.tile,atlasLandBarycentrics:points.filter(p=>p[0]).length,
  barycentrics:points.length,gradeClearanceRange:[Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[1]))],
  detailGridsAtCenter:T.surveyGrids.filter(g=>g.near(x,z)).map(g=>g.spec.id),sourceXY:geographic(x,z),
  assumedCompleteCanonicalRoadSurfaceY:roadY,
  scope:'Resource-complete CPU samples, not live drawn terrain, fog, wetness, collision or survey'});
}
writeFileSync(out,JSON.stringify({terrainSHA:info.sha256,packs:[...stock].sort(),grounds:{coastal:coasts.length,inland:inland.length},items},null,2)+'\n',{flag:'wx'});
console.log(items.filter(x=>x.row===23&&x.point===1));
