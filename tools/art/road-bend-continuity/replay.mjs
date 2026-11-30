/** Read the real renderer's stock boundary words through its existing CPU mesh emitter. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {originalRoadBevel} from './bevel.ts';
const repo=resolve(process.argv[2]),out=resolve(process.argv[3]);
const {Roads,decodeRoads}=await import(pathToFileURL(resolve(repo,'src/render/roads.ts')));
const raw=gunzipSync(readFileSync(resolve(repo,'public/world/roads.bin.gz')));
const h=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(h(raw),'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1');
const rows=decodeRoads(Uint8Array.from(raw).buffer);
const nominal=JSON.parse(readFileSync(resolve(dirname(out),'native-plan.json')));
const uncovered=JSON.parse(readFileSync(resolve(dirname(out),'native-residue.json'))).places;
const cases=[];
const roadScale=5000;
function endChunk(a,b,tail) {
 const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/500);
 const i=tail?n-1:0, at=i/n, bt=(i+1)/n;
 return [a.x+at*dx,a.z+at*dz,a.x+bt*dx,a.z+bt*dz];
}
function tile([x,z,u,v]){
 return [Math.floor((x+u)/2/roadScale),Math.floor((z+v)/2/roadScale)];
}
for(const [place,sites] of Object.entries(nominal.shortlist)){
 for(const item of sites){
  const r=uncovered[place].find(o=>o.row===item.row&&o.point===item.point);
  if(r.occludingProjectedChords.length)continue;
  const {flags,points}=rows[item.row],cur=item.point;
  const a=points[cur-1],b=points[cur],c=points[cur+1],u=endChunk(a,b,true),v=endChunk(b,c,false);
  const [tx,tz]=tile(u);if(tile(v).join()!==[tx,tz].join())continue;
  // The dry replay does not claim the route's true land, surface height or
  // special clipping. Its 43.5m test ground forces stock geometry submission.
  const ground={inlandGrids:[],isLand:()=>true,meshElevation:()=>43.5};
  const base={terrain:ground,tileMaterial:()=>undefined,meshSteps:Roads.prototype.meshSteps};
  const cx=(tx+.5)*roadScale,cz=(tz+.5)*roadScale;
  const extract=segment=>Roads.prototype.mesh.call(base,{x:cx,z:cz,segments:[...segment,flags]}).geometry;
  const U=extract(u),V=extract(v),up=U.getAttribute('position'),vp=V.getAttribute('position');
  const dir=Math.sign(item.turnDegrees),iu=up.count-(dir>0?4:1),iv=dir>0?0:1;
  const aX=up.getX(iu),bX=vp.getX(iv),aZ=up.getZ(iu),bZ=vp.getZ(iv);
  const p=Math.fround;
  assert.equal(U.getAttribute('roadSurface').array[2*iu],dir*127);
  assert.equal(V.getAttribute('roadSurface').array[2*iv],dir*127);
  assert.equal(U.getAttribute('roadSurface').array[2*iu+1],64);
  assert.equal(V.getAttribute('roadSurface').array[2*iv+1],64);
  const center=[p(b.x-cx),p(b.z-cz)],rawShape=originalRoadBevel({center,outer:[aX,aZ],side:dir,endY:up.getY(iu)},{center,outer:[bX,bZ],side:dir,endY:vp.getY(iv)});
  assert.ok(rawShape,'exact emitted corners allowed '+item.row);
  assert.ok(Math.abs(rawShape.area-item.area)<.005);
  const actualEdges=[[aX,aZ],[bX,bZ]];
  assert.ok(actualEdges.every(([x,z])=>[3,6].some(i=>rawShape.positions[i]===x&&rawShape.positions[i+2]===z)));
  const stockPiece=(g,tail)=>{
    const p=g.getAttribute('position'),c=g.getAttribute('color'),s=g.getAttribute('roadSurface');
    const i=tail?p.count-6:0;
    return {positions:[...p.array.slice(i*3,(i+6)*3)],colors:[...c.array.slice(i*3,(i+6)*3)],
      roadSurface:[...s.array.slice(i*2,(i+6)*2)]};
  };
  cases.push({place,row:item.row,point:cur,tile:[tx,tz],areaM2:rawShape.area,edgeOpeningM:item.edgeOpening,
    sourceShapeXZ:center,exactStockEdges:actualEdges,illustrativeY:up.getY(iu),threeVertices:[...rawShape.positions],
    edgeAndMaterial:[...rawShape.roadSurface],stockLast:stockPiece(U,true),stockFirst:stockPiece(V,false)});
  U.dispose();V.dispose();
 }
}
assert.ok(cases.length);
writeFileSync(out,JSON.stringify({sourceSHA:h(raw),rendererSHA:h(readFileSync(resolve(repo,'src/render/roads.ts'))),scope:'Actual CPU stock Float32 emitted boundary; constant illustrative grade, no WebGL, terrain, surveyed road edge or runtime change.',cases},null,2)+'\n',{flag:'wx'});
console.log(cases.length+' matched stock road corners in '+new Set(cases.map(x=>x.place)).size+' local areas');
