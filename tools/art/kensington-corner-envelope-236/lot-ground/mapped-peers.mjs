/** Read deployed peer packs using the app's original decoders, never
 * instantiate the World or infer a private path from a road edge. */
import {readFileSync as read}from'node:fs';
import{createHash}from'node:crypto';
import{gunzipSync}from'node:zlib';
import{pathToFileURL}from'node:url';
import{registerHooks}from'node:module';
import assert from'node:assert/strict';
const [repo,report]=process.argv.slice(2),root=pathToFileURL(repo+'/src/').href;
const r=JSON.parse(read(report)),fit=JSON.parse(read('FIT.json'));
const sha=x=>createHash('sha256').update(x).digest('hex');
assert.equal(sha(read(report)),fit.inputSHA256.V3);
registerHooks({load(u,c,n){
 const o=n(u,c);return !u.startsWith(root)||!o.source?o:
  {...o,source:Buffer.from(o.source).toString().replaceAll('import.meta.env',"({BASE_URL:'/'} )")};
}});
const [S,P,T,wd,pd,td]=await Promise.all(['sidewalks.generated','parking-surfaces.generated','confederation-trail.generated',
 'sidewalks','parking-surfaces','confederation-trail'].map(x=>import(root+'render/'+x+'.ts')));
const maskBounds=fit.roles.map(z=>z.supportBoundsXZ);
const bound=rows=>rows.reduce((a,[x,z])=>[Math.min(a[0],x),Math.min(a[1],z),Math.max(a[2],x),Math.max(a[3],z)],
 [Infinity,Infinity,-Infinity,-Infinity]);
const distance=(a,b)=>Math.hypot(Math.max(0,a[0]-b[2],b[0]-a[2]),Math.max(0,a[1]-b[3],b[1]-a[3]));
function open(s){
 const n='world/'+s.asset,a=read(repo+'/public/'+n),u=gunzipSync(a);
 const served=sha(a),raw=sha(u);
 assert.equal(r.served[n],served);assert.equal(raw,s.sha256);
 return {raw:u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength),input:{serve:served,decode:raw}};
}
const walk=open(S.SIDEWALKS),park=open(P.MAPPED_PARKING),trail=open(Object.values(T).find(s=>s?.asset&&s?.sha256));
const boxTracks={walk:[],park:[],trail:[]};
for(const tile of wd.decodeSidewalks(walk.raw))for(const [i,path] of tile.paths.entries()){
 const xy=wd.walkSections(path);
 for(let j=1;j<xy.length;j++){
  boxTracks.walk.push({id:tile.id+'/'+i+'/'+(j-1),bounds:bound(xy[j-1].concat(xy[j]).map(p=>[p.x,p.z]))});
 }
}
for(const tile of pd.decodeParkingSurfaces(park.raw))for(const [j,p]of tile.lots.entries()){
 for(const [code,list]of ['core','rim'].map((x,i)=>[x,p[i+1]]))for(const [i,g]of list.entries())
  boxTracks.park.push({id:tile.id+'/'+j+'/'+code+'/'+i,bounds:bound(g.flatMap(r=>r.map(([x,z])=>[tile.ox+x*.001,tile.oz+z*.001])))});
}
for(const tile of td.decodeConfederationTrail(trail.raw).values())for(const path of tile.paths){
 for(let i=1;i<path.cuts.length;i++){
  const b=bound(path.cuts.slice(i-1,i+1).map(x=>[x.x,x.z])),broad=path.width+.20;
  boxTracks.trail.push({id:tile.key+'/'+path.way+'/'+(i-1),bounds:b.map((q,j)=>q+(j>=2?broad:-broad))});
 }
}
const byKind={};
for(const [k,rows]of Object.entries(boxTracks)){
 const source={walk,park,trail}[k].input;
 const near=maskBounds.map(a=>rows.reduce((v,b)=>{
  const d=distance(a,b.bounds);return d<v.clearanceAtLeastM?{clearanceAtLeastM:d,moduleID:b.id}:v;
 },{clearanceAtLeastM:Infinity}));
 assert(near.every(x=>x.clearanceAtLeastM>2.));
 byKind[k]={source,sourceSegmentBounds:rows.length,perLot:near};
}
console.log(JSON.stringify({scope:'Original production decoded strips/park footprints & conservative trail width bound, not public access or native enrolment.',
 V3:fit.inputSHA256.V3,openingOrPrivatePathMapped:false,byKind},null,2));
