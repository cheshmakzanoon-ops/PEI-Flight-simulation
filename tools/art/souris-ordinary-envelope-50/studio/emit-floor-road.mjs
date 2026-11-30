/** Read the actual regular Standard mesh in a pure CPU render graph, not a fresh native capture. */
import * as T from 'three';
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync as gz} from 'node:zlib';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const [repo,out]=process.argv.slice(2).map(x=>resolve(x)),base=pathToFileURL(repo+'/src/').href;
const H=a=>createHash('sha256').update(a).digest('hex'),buf=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const raw=f=>read(join(repo,'public',f)),json=f=>JSON.parse(raw(f)),unzip=f=>gz(raw(f));
globalThis.fetch=async (p,opts)=>{
 const k=String(p).replace(/^\.?\//,'');assert(/^(world|art)\//.test(k)&&!k.split('/').includes('..'),k);
 const a=raw(k),v=new Headers(opts?.headers).get('range');
 if(v){const k=/^bytes=(\d+)-(\d+)$/.exec(v);assert(k);
  const b=+k[1],c=+k[2];assert(b>=0&&c>=b&&c<a.length);
  return new Response(a.subarray(b,c+1),{status:206,headers:{'Content-Type':'application/octet-stream','Content-Range':'bytes '+b+'-'+c+'/'+a.length,'Content-Length':String(c-b+1)}});
 }
 return new Response(a);
};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const ctx=new Proxy({}, {get:(x,n)=>x[n]??(()=>({addColorStop(){}})),set:(x,n,v)=>{x[n]=v;return true;}});
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext(){return ctx;}};}};
registerHooks({load(u,c,next){const r=next(u,c);if(!u.startsWith(base)||!r.source)return r;
 return {...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env',"({BASE_URL:'/'} )")};
}});
const I=p=>import(base+p+'.ts');
const [{World},{Terrain},{Cover},{loadCoastalSurveys,WORLD_COLS,WORLD_ROWS},{loadHarbourCover},{Roads}]=await Promise.all(
 ['render/world','sim/terrain','sim/cover','sim/coastal-terrain','sim/harbour-cover','render/roads'].map(I));
assert.equal(T.REVISION,'187');
const spec=json('world/terrain.json'),cs=json('world/cover.json'),ts=unzip('world/'+spec.file),cv=unzip('world/'+cs.file),
 rs=unzip('world/roads.bin.gz');
assert.equal(H(ts),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(H(cv),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
assert.equal(H(rs),'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1');
const tr=new Terrain(spec,new Int16Array(buf(ts)),await loadCoastalSurveys('/world/')),
 col=new Cover(cs.width,cs.height,new Uint8Array(buf(cv)),await loadHarbourCover('/world/'),cs.compressedSha256);
const source=JSON.parse(read(join(out,'ROWS.json'))),target=source.rows[50],points=target.sourcePlan;
const mid=points.reduce((p,q)=>[p[0]+q[0]/points.length,p[1]+q[1]/points.length],[0,0]),[x,z]=mid;
const pick=(x,z)=>{const [i,j]=tr.uv(x,z);return Math.floor(i*WORLD_COLS)+'-'+Math.floor(j*WORLD_ROWS);};
const id=pick(x,z);
assert(tr.surveyGrids.every(q=>q.spec.tileX+'-'+q.spec.tileZ!==id));
const scene=new T.Scene();scene.environment=new T.Texture();
const W=new World(scene,tr,new T.Texture(),{},col,new T.Texture());
W.request=()=>{}; // No non-geometry color texture fetch, and never submit.
const all=[];
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),save=(n,a)=>write(join(out,n),bytes(a),{flag:'wx'});
for(const eye of source.frames){
 const E=new T.Vector3(...eye.eye);W.update(E,.0);
 const pair=W.mappedFieldGround(new Map(),id,true);
 assert(pair?.length===1);
 const m=pair[0].mesh;m.updateMatrixWorld(true);
 const g=m.geometry,p=g.attributes.position,u=g.attributes.uv,e=g.index;
 assert(p.count===12769&&u.count===12769&&e.count===75264&&e.array instanceof Uint16Array);
 const pH=H(p.array),eH=H(e.array),uH=H(u.array),gs=W.byId.get(id);
 const dry=points.map(([x,z])=>{assert(pick(x,z)===id);return col.distance(tr,x,z);});
 const rim=Math.min(...points.flatMap(([x,z])=>[x-gs.x0,gs.x0+gs.w-x,z-gs.z0,gs.z0+gs.d-z]));
 assert(Math.min(...dry)>100&&rim>100);
 if(all.length===0){save('floor.position',p.array);save('floor.uv',u.array);save('floor.index',e.array);}
 else{assert(pH===all[0].P&&eH===all[0].E&&uH===all[0].UV);}
 all.push({cut:eye.cut,mode:'CPU regular Standard source',P:pH,E:eH,UV:uH,M:m.matrixWorld.toArray(),
  resident:gs.seams,reserveFromTileRimM:rim,minDatedDryDistanceM:Math.min(...dry)});
}
const roads=await Roads.create(scene,tr);
assert.equal(roads.sourceGeometrySha256,H(rs));
const rt=Math.floor(x/5000)+','+Math.floor(z/5000),t=roads.tiles.get(rt);
assert(t&&t.segments.length);
const m=roads.mesh(t);m.updateMatrixWorld(true);
const ga=m.geometry,p=ga.getAttribute('position'),lane=ga.getAttribute('roadSurface');
assert(!ga.index&&p.count>0&&p.count%3===0&&lane.itemSize===2);
save('road.position',p.array);save('road.surface',lane.array);
write(join(out,'FLOOR-ROAD.json'),JSON.stringify({
 scope:'No native Souris floor/road capture enrolled. Local old source-only virtual proof from the ordinary N112 and existing NRN generator, not as-built access.',
 sourceDem:H(ts),sourceCover:H(cv),terrainReceipt:all,floorTile:id,
 road:{id:rt,P:H(p.array),surface:H(lane.array),M:m.matrixWorld.toArray(),count:p.count,rawRoadInput:H(rs)},
 fullNativeRenders:false
},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({id,road:rt,pv:all.map(x=>x.resident),floor:all[0].P,roadVertices:p.count,roadSHA:H(p.array)}));
