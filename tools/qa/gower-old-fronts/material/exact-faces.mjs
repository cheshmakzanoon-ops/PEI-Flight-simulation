import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync as gz} from 'node:zlib';
import {registerHooks} from 'node:module';
import * as T from 'three';
const [repo,src,out]=process.argv.slice(2).map(x=>resolve(x));
const PROTO=JSON.parse(read(new URL('../GOWER-PROTOCOL.json',import.meta.url)));
const scope=JSON.parse(read(src)),rows=scope.rows.filter(x=>PROTO.eligibleOriginal.includes(x.tile+'/'+x.ordinal));
assert.equal(rows.length,8);
const base=url(repo+'/src/').href, H=b=>createHash('sha256').update(b).digest('hex');
registerHooks({load(u,c,n){const r=n(u,c);return u.startsWith(base)&&r.source?{...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")}:r;}});
const asset=p=>read(resolve(repo,'public/world',p)),j=p=>JSON.parse(asset(p)),imp=p=>import(url(resolve(repo,'src',p)).href);
const [{Terrain},{Cover},{Buildings},{CAPITAL_NORTH_ROOFS_DEPARTURE:site},{spawn,step,neutral,FIXED_STEP},
 {TOWN_WALL_CORE_AREAS}]=await Promise.all(
 ['sim/terrain.ts','sim/cover.ts','render/buildings.ts','sim/places.ts','sim/flight.ts','render/town-wall-optics.ts'].map(imp));
assert(site.id===PROTO.route);
const m=j('terrain.json'),d=gz(asset(m.file)),mask0=j('cover.json'),mask=gz(asset(mask0.file));
assert.equal(H(d),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(H(mask),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const t=new Terrain(m,new Int16Array(Uint8Array.from(d).buffer)),cover=new Cover(mask0.width,mask0.height,Uint8Array.from(mask));
const surf=(x,z)=>{const land=cover.legacyDistance(t,x,z)>=0;return {land,runway:false,height:t.contactHeight(x,z,land)};};
const atlas=j('buildings/index.json'),pack=asset('buildings/tiles.pack');
assert.equal(H(pack),atlas.sha256);
const tiles=atlas.tiles.filter(x=>x.id==='q1200031'),scene=new T.Scene(),sky=new T.Texture();scene.environment=sky;
const owner=Reflect.construct(Buildings,[scene,t,tiles,{read(){throw Error('No fetch');}},atlas.sha256,...new Array(13).fill(undefined),
 {panorama:sky,gain:{value:1},mode:'core',areas:TOWN_WALL_CORE_AREAS}]);
const selected=[];
const exact=new Set([74,123,145,200,237,346]),facePlan=[];
const buffers=[];
for(const q of owner.tiles){
 const wire=pack.subarray(q.offset,q.offset+q.bytes);assert.equal(H(wire),q.sha256);
 const f=JSON.parse(gz(wire)).features;
 const full=owner.generate(f,q,false,undefined,false,q.sha256);
 full.updateMatrixWorld(true);
 const g=full.geometry,baseP=g.attributes.position.array,o=full.position.toArray();
 const slots=f.map(_=>({height:0,footprint:[]})),stockSpans=[];
 let at=0;
 for(let i=0;i<f.length;i++){
  const blank=slots[i];slots[i]=f[i];
  const m=owner.generate(slots,q,false,undefined,false,q.sha256),a=m.geometry.attributes,count=a.position.count;
  const ndx=rows.find(z=>z.ordinal===i&&z.tile===q.id);
  slots[i]=blank;
  for(const [lane,l]of Object.entries(a)){
   const old=g.attributes[lane];
   assert.equal(H(l.array),H(old.array.subarray(l.itemSize*at,l.itemSize*(at+count))),i+' '+lane);
  }
  if(ndx){
   assert.deepEqual(f[i],ndx.stock);
   const types=[...new Set(a.facadeStyle.array)],nativeStyle=a.townWall?.array??a.townFace?.array;
   const chosen={id:q.id+'/'+i,osm:ndx.osm,exactSpan:[at,at+count],centre:ndx.centre,extent:ndx.iou,
    pitched:crownShape(a),facadeStyles:types,wallTriIDs:[],typed:Object.fromEntries(Object.entries(a).map(([k,v])=>[k,H(v.array)])),source:ndx.stock};
   for(let k=0;k<count;k+=3)if(a.topFlag.getX(k)===0&&a.topFlag.getX(k+1)===0&&a.topFlag.getX(k+2)===0)
    chosen.wallTriIDs.push((at+k)/3);
   assert(types.length===1&&types[0]===0&&chosen.wallTriIDs.length>=6,'stock generic only');
   selected.push(chosen);
   if(exact.has(i)){
    const U=a.uv,P=a.position,N=a.normal,V=a.topFlag;
    const pos=(j)=>[P.getX(j),P.getY(j),P.getZ(j)];
    const sh=(j,k)=>pos(j).every((x,i)=>Object.is(x,pos(k)[i]));
    let k=0,added=0;
    for(;k+6<=count;k+=6){
     if(!Array.from({length:6},(_,j)=>V.getX(k+j)).every(v=>v===0))break;
     const p=Array.from({length:6},(_,j)=>pos(k+j));
     if(!(sh(k,k+3)&&sh(k+2,k+4)&&
      [0,2].every(pd=>p[0][pd]===p[1][pd]&&p[2][pd]===p[5][pd])&&
      U.getX(k)===0&&U.getX(k+1)===0&&U.getX(k+2)===U.getX(k+5)&&
      U.getY(k)===0&&U.getY(k+5)===0&&N.getY(k)===0&&N.getY(k+2)===0))break;
     const W=U.getX(k+2),toeA=p[0][1],topA=p[1][1],toeB=p[5][1],topB=p[2][1];
     if(!(W>1.4&&Math.min(topA-toeA,topB-toeB)>2.8))continue;
     facePlan.push({ordinal:i,sourceId:ndx.osm,start:at+k,end:at+k+6,
      metric:[W,toeA,topA,toeB,topB], normal:[N.getX(k),N.getY(k),N.getZ(k)], wallTypedSHA256:H(a.position.array.subarray((k+0)*3,(k+6)*3))});
     added++;
    }
    assert(added>=3,'usable full source spans per house: '+i);
   }
  }
  stockSpans.push([at,at+count]);at+=count;m.geometry.dispose();
 }
 assert.equal(at,g.attributes.position.count);
 buffers.push({baseP,o,p:g.attributes.position,local:q.id,g,o,shader:full.material,stats:{triangles:g.attributes.position.count/3,wire:q.sha256,
  typed:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,H(v.array)]))}});
}
function crownShape(a){
 const by=new Map();
 for(let k=0;k<a.position.count;k++)if(a.topFlag.getX(k)===1){
  const v=a.position.getY(k);by.set(v,(by.get(v)??0)+1);
 }
 return [...by.keys()].sort((a,b)=>a-b);
}
const q=buffers[0];
const prep={atlas:atlas.sha256,tile:'q1200031',wire:q.stats.wire,centre:q.o,n:q.p.count,
 whole:q.stats.typed,stockShader:{vertexSHA256:H(q.shader.vertexShader),fragmentSHA256:H(q.shader.fragmentShader)},
 houses:selected.filter(x=>exact.has(+x.id.split('/')[1])),faces:facePlan};
assert.equal(prep.houses.length,6);
assert.equal(facePlan.length,new Set(facePlan.map(a=>a.start)).size);
write(out,JSON.stringify(prep,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({vertex:prep.n,frontRoles:prep.faces.length,H:prep.stockShader,groups:prep.houses.map(r=>[r.id,r.exactSpan])}));
