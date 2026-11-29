/** Generates the literal compact independent LOD from the accepted old Three geometry. No web/GL. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {passesFacets} from './facet-predicates.mjs';
import {makeChurchForged} from './church-source/forged-tower/forged-finial.ts';
const A=makeChurchForged(), g=A.geometry, P=g.getAttribute('position');
const byName={
 'socket':[0,80],'shaft':[80,160],
 'lower-left volute':[160,736],'upper-left volute':[1360,1936],
 'lower-right volute':[2560,3136],'upper-right volute':[3824,4400],
 'left primary blade':[5088,6224],'right primary blade':[6980,8036],
 'single crown cylinder':[8812,12080],
};
const SHA={position:'9cb9546ad1ebe6c72b78fc47abc5f927d611b6f6aa0adfdec85eb93d6d29e9c8',normal:'8383fce6e7a9411212389788b2ad126868d1c06f74c0654618fcfeaac7e51f99',uv:'2bf0f32c8448ae3dbc8f51002ecf8c343abacb764cc2a6195e398122658cdf8b',churchRole:'810c701e60cec19c7a43390eca5823f64b22e933f94064aae8204a87b69f790d'};
const H=x=>createHash('sha256').update(x).digest('hex');
const equal=(a,b)=>a.every((v,j)=>Object.is(v,b[j]));
const vec=(...t)=>new T.Vector3(...t);
const trip=i=>[P.getX(i),P.getY(i),P.getZ(i)];
const tri=i=>Array.from({length:3},(_,k)=>trip(A.retained+3*i+k));
const mix=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t);
const d2=(a,b)=>a.reduce((x,y,k)=>x+(y-b[k])**2,0);
const avg=Q=>Q.reduce((p,s)=>p.map((x,i)=>x+s[i]/Q.length),[0,0,0]);
const bbox=arr=>[0,1,2].map(k=>arr.reduce(([lo,hi],q)=>[Math.min(q[k],lo),Math.max(q[k],hi)],[Infinity,-Infinity]));
const bytes=(a,start=0,count=a.count)=>new Uint8Array(a.array.buffer,a.array.byteOffset+start*a.itemSize*4,count*a.itemSize*4);
assert.equal(T.REVISION,'187');
assert.equal(A.retained,15072);assert.equal(A.added,36240);assert.equal(P.count,51312);
assert.equal(g.index,null);assert.equal(g.groups.length,0);
assert.equal(H(A.material.vertexShader),'2d3b67b48bb9d3efb8ca91a728589865369f1c58be92c02914ba92ddbc89b8d7');
assert.equal(H(A.material.fragmentShader),'69190b729211196e718259ad2690e4a0af114325213c8d43d156489591a91e43');
for(const [k,h]of Object.entries(SHA)){
 const a=g.getAttribute(k);assert(a.array instanceof Float32Array);assert.equal(a.normalized,false); assert.equal(H(bytes(a)),h,k);
}
// The second triangle in each inherited quad starts at a too, then the shared c.
// The old Iron.face may independently flip b/c, so recover by equality, not slot guessing.
function quad(i){
 const U=tri(i),V=tri(i+1),a=U[0];assert(equal(a,V[0]));
 const [b,c]=[U[1],U[2]].reduce((p,q)=>(p[V.slice(1).some(v=>equal(v,q))?1:0]=q,p),[]);
 const d=V.slice(1).find(v=>!equal(v,c));
 assert(a&&b&&c&&d&&new Set([a,b,c,d].map(u=>u.join(','))).size===4);
 return [a,b,c,d];
}
function regular([a,b],n,sides){
 assert(b-a===2*sides*n+2*sides);
 const X=[];
 for(let t=0;t<n;t++){
  const pieces=Array.from({length:sides},(_,j)=>quad(a+2*(t*sides+j)));
  const made=pieces.map(q=>q[0]), next=pieces.map(q=>q[3]);
  for(const [j,p]of pieces.entries()){
   assert(equal(p[1],made[(j+1)%sides]));
   assert(equal(p[2],next[(j+1)%sides]));
  }
  if(X.length!==0)assert.deepEqual(X.at(-1),made);
  else X.push(made);
  X.push(next);
 }
 return X;
}
// Leaf centerline sections have two thin sides with three actual named dish rows retained.
function leaves([a,b]){
 const count=(b-a-16)/20;
 assert(Number.isInteger(count)&&count>=50);
 const arr=[];
 for(let t=0;t<count;t++){
  const cross=j=>{const i=a+t*20+j;return quad(i);};
  const f=[cross(0),cross(8),cross(12)],r=[cross(14),cross(10),cross(2)];
  const old=[f[0][0],f[1][0],f[2][3],r[0][3],r[1][0],r[2][0]];
  const next=[f[0][1],f[1][1],f[2][2],r[0][2],r[1][1],r[2][1]];
  if(arr.length)assert.deepEqual(arr.at(-1),old);else arr.push(old);
  arr.push(next);
 }
 return arr;
}
// Greedy compression of arch sections, locked independently before any viewing.
function selectStations(rings,k,mandatory){
 const arc=[0];const centres=rings.map(avg);
 for(let i=1;i<rings.length;i++)arc.push(arc.at(-1)+Math.sqrt(d2(centres[i-1],centres[i])));
 const keep=new Set([0,rings.length-1,...mandatory]);
 while(keep.size<k){
  const ord=[...keep].sort((i,j)=>i-j);let pick=-1,score=-1;
  for(let j=1;j<ord.length;j++){
   const a=ord[j-1],b=ord[j],h=arc[b]-arc[a];
   assert(b===a+1||h>0);
   for(let i=a+1;i<b;i++){
    const t=(arc[i]-arc[a])/h;
    const e=Math.max(...rings[i].map((v,j)=>d2(v,mix(rings[a][j],rings[b][j],t))));
    if(e>score){pick=i;score=e;}
   }
  }
  assert(pick>=0);keep.add(pick);
 }
 return [...keep].sort((a,b)=>a-b);
}
const fExt=(rings,k,sign)=>{
 let best=-Infinity,last=null;
 for(const [r,pts]of rings.entries())for(const [j,p]of pts.entries())if(sign*p[k]>best){best=sign*p[k];last=[r,j,p];}
 return last;
};
const shell=(name,rings,ids,corners,leaf=false)=>{
 const n=corners.length,X=ids.flatMap(i=>corners.map(k=>rings[i][k]));
 const E=[];
 for(let i=1;i<ids.length;i++)for(let j=0;j<n;j++){
  const k=(j+1)%n,a=(i-1)*n+j,b=(i-1)*n+k,c=i*n+k,d=i*n+j;
  if(leaf&&(j===3||j===4))
   E.push([a,b,d],[b,c,d]); // use the same physical front/back diagonal, not the same oriented ordinal
  else E.push([a,b,c],[a,c,d]);
 }
 // Concave folded blade caps explicitly join matching front/back original edges.
 const cap=leaf?[[0,1,4],[0,4,5],[1,2,3],[1,3,4]]:Array.from({length:n-2},(_,i)=>[0,i+1,i+2]);
 for(const i of [0,ids.length-1]){
  const v=i===0?cap.map(([a,b,c])=>[a,c,b]):cap;
  for(const r of v)E.push(r.map(t=>t+i*n));
 }
 const V=X.map(p=>vec(...p).sub(vec(...X[0])));let volume=0;
 for(const [a,b,c]of E)volume+=V[a].dot(V[b].clone().cross(V[c]))/6;
 assert.notEqual(volume,0,name); if(volume<0)for(const e of E)[e[1],e[2]]=[e[2],e[1]];
 const seatFrom=avg(X.slice(0,n)),seatTo=avg(X.slice(n,2*n));
 return {name,sourceRelativeTriangles:byName[name],rings:ids,corners,extents:bbox(X),seatFrom,seatTo,positions:X.flat(),indices:E.flat()};
};
function constrainedRoll(name,rings,base,corner,pin){
 const arc=[0],center=rings.map(avg);
 for(let i=1;i<rings.length;i++)arc.push(arc.at(-1)+Math.sqrt(d2(center[i-1],center[i])));
 function err(ids){
  let worst=0,sum=0;
  for(let j=1;j<ids.length;j++){
   const a=ids[j-1],b=ids[j];
   for(let i=a+1;i<b;i++)for(let k=0;k<8;k++){
    const q=d2(rings[i][k],mix(rings[a][k],rings[b][k],(arc[i]-arc[a])/(arc[b]-arc[a])));
    worst=Math.max(worst,q);sum+=q;
   }
  }
  return [worst,sum];
 }
 function grow(J,i,j){
  if(i===base.length){all.push([...J]);return;}
  const z=base[i];
  if(z>J.at(-1)||J.length===0)grow([...J,z],i+1,j);
  if(i===0||i===base.length-1||z===pin||j===2)return;
  for(const s of [-2,-1,1,2]){
   if(z+s>J.at(-1)&&z+s<rings.length-1)grow([...J,z+s],i+1,j+1);
  }
 }
 const all=[];grow([],0,0);
 const order=(a,b)=>{for(let i=0;i<a.length;i++){if(a[i]!==b[i])return a[i]-b[i];}return 0;};
 const rank=all.map(ids=>({ids,score:err(ids)})).sort((a,b)=>order(a.score,b.score)||order(a.ids,b.ids));
 for(const [i,rec]of rank.entries()){
  const m=shell(name,rings,rec.ids,corner);
  const seq=(row,d)=>Array.from({length:row.length/d},(_,i)=>row.slice(i*d,(i+1)*d));
  if(passesFacets(seq(m.positions,3),seq(m.indices,3)))
   return {...m,topologyOnly:{originalV1Stations:base,candidates:rank.length,firstSafeGeometryRank:i+1,worstAndSumSquaredError:rec.score}};
 }
 throw Error('No topology-preserving one-shot V2 for '+name);
}
const parts=[];
for(const name of ['lower-left volute','upper-left volute','lower-right volute','upper-right volute']){
 const rings=regular(byName[name],35,8),pin=name.startsWith('lower')?fExt(rings,0,name.includes('left')?-1:1):null;
 const parity=pin?pin[1]%2:0,corners=[parity,parity+2,parity+4,parity+6],ids=selectStations(rings,9,pin?[pin[0]]:[]);
 parts.push(name.includes('right')?constrainedRoll(name,rings,ids,corners,pin?.[0]):shell(name,rings,ids,corners));
}
for(const name of ['left primary blade','right primary blade']){
 const rings=leaves(byName[name]),corner=[0,1,2,3,4,5],pin=fExt(rings,0,name.startsWith('left')?-1:1);
 parts.push(shell(name,rings,selectStations(rings,7,[pin[0]]),corner,true));
}
{
 const name='single crown cylinder',rings=regular(byName[name],37,43),mid=rings.map(avg);
 const near=[12.008,12.058,12.108,12.128,12.151,12.181,12.206,12.224];
 const ids=near.map(y=>mid.map((p,i)=>[Math.abs(y-p[1]),i]).sort(([a,i],[b,j])=>a-b||i-j)[0][1]);
 assert(ids.every((i,j)=>!j||i>ids[j-1]));assert.equal(ids[0],0);assert.equal(ids.at(-1),rings.length-1);
 parts.push(shell(name,rings,ids,[0,5,11,16,21,27,32,38]));
}
const names=Object.keys(SHA);
const seat=Object.fromEntries(names.map(k=>[k,Buffer.from(bytes(g.getAttribute(k),A.retained,480)).toString('base64')]));
const ext=bbox(Array.from({length:A.added},(_,i)=>trip(A.retained+i)));
const calc=bbox([...Array.from({length:480},(_,i)=>trip(A.retained+i)),...parts.flatMap(p=>Array.from({length:p.positions.length/3},(_,i)=>p.positions.slice(3*i,3*i+3)))]);
assert.deepEqual(ext,calc);
assert.equal(parts.reduce((n,p)=>n+p.indices.length/3,160),716);
const bodyAttributeSha256=Object.fromEntries(names.map(k=>[k,H(bytes(g.getAttribute(k),0,A.retained))]));
const retainedSocketAndShaftAttributeSha256=Object.fromEntries(names.map(k=>[k,H(Buffer.from(seat[k],'base64'))]));
const r={schema:1,revision:T.REVISION,scope:'Detached relative authored church. No surveyed position, optics or game mount.',bodyWords:A.retained,seatWords:480,ornamentTriangles:716,exactBounds:ext,bodyAttributeSha256,retainedSocketAndShaftAttributeSha256,source:SHA,seat,parts,exactCloseFragment:A.material.fragmentShader};
console.log(JSON.stringify(r));
A.dispose();
