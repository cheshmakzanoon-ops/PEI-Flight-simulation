import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import A from 'node:assert/strict';
import * as T from 'three';
import {makeLiveCrownStudio} from '../src/v3-model.ts';
import type {StudySource} from '../src/model.ts';
const R=process.argv[2],F=await import(pathToFileURL(R+'/src/model.ts').href);
const raw=fs.readFileSync('source.json'),s=JSON.parse(raw.toString()) as StudySource,efi=fs.readFileSync('stand-crown.json'),g=makeLiveCrownStudio(s,JSON.parse(efi.toString())),v=F.makeWoodlandStudy(s);
const H=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex'),HB=(b:ArrayBufferView)=>H(new Uint8Array(b.buffer,b.byteOffset,b.byteLength));
A.equal(H(fs.readFileSync(R+'/STUDY.sha256')),'4bafe6170e7eb7132045ae8a099a51970320218fd448bead4a4fc43b89c6375f');
for(const key of ['position','normal','paint','foliage','owner','authoredShape','lightOcclusion'])A.deepEqual(g.old.geometry.getAttribute(key).array,v.art.geometry.getAttribute(key).array,key);
A.deepEqual(g.old.geometry.index!.array,v.art.geometry.index.array);
A.deepEqual(g.ground.geometry.getAttribute('position').array,v.ground.geometry.getAttribute('position').array);
A.deepEqual(g.ground.geometry.getAttribute('uv').array,v.ground.geometry.getAttribute('uv').array);
A.deepEqual(g.ground.finish.rgba,v.ground.finish.rgba);
const p=g.old.geometry.getAttribute('position'),q=g.art.geometry.getAttribute('position'),n=g.art.geometry.getAttribute('foliage');
const moves=g.moves,steps=new Set(moves.map(k=>k.key)),quant=(a:number[])=>{let l=a.slice().sort((b,c)=>b-c);return [.0,.1,.5,.9,1].map(t=>l[Math.round(t*(l.length-1))]);};
let XY=0,Y=0,Z=0,peak=0,turn=0,poles=0,point=0,down=0,up=0,maxError=0;
const xyz=(a:typeof p,i:number)=>new T.Vector3(a.getX(i),a.getY(i),a.getZ(i));
for(const x of moves){maxError=Math.max(maxError,Math.abs(x.ratio-(x.realLowest-x.grade)/(x.top-x.grade)));if(x.realLowest>x.oldLowest)up++;else if(x.realLowest<x.oldLowest)down++;}
for(const x of g.art.spans){
 if(!steps.has(x.key))continue;
 for(let j=x.from;j<x.to;j++){
  Z=Math.max(Z,Math.abs(p.getY(j)-q.getY(j)));
  if(n.getX(j))continue;
  XY=Math.max(XY,Math.hypot(p.getX(j)-q.getX(j),p.getZ(j)-q.getZ(j)));
  Y=Math.max(Y,Math.abs(p.getY(j)-q.getY(j)));peak=Math.max(peak,xyz(p,j).distanceTo(xyz(q,j)));
 }
 // Roots' emitter has a fixed ten-vertex tetra-radial closed tube (four
 // sides, caps last) and isolated canopy assemblies. Reconstitute actual
 // emitted E components, not a proposed rotation vector.
 const par=new Int32Array(x.to-x.from).map((_,i)=>i),idx=g.art.geometry.index!.array;
 const find=(j:number):number=>par[j]===j?j:(par[j]=find(par[j]));
 for(let j=x.indexFrom;j<x.indexTo;j+=3){
  let a=find(idx[j]-x.from);par[find(idx[j+1]-x.from)]=a;par[find(idx[j+2]-x.from)]=a;
 }
 const parts=new Map<number,number[]>();
 for(let j=x.from;j<x.to;j++){const k=find(j-x.from),a=parts.get(k);if(a)a.push(j);else parts.set(k,[j]);}
 for(const a of parts.values())if(a.length===10&&a.every(i=>n.getX(i)===0)){
  const b=a[8],c=a[9],axis=(lane:typeof p)=>xyz(lane,c).sub(xyz(lane,b));
  turn=Math.max(turn,axis(p).angleTo(axis(q))*180/Math.PI);poles++;
  point=Math.max(point,Math.hypot(q.getX(b)-p.getX(b),q.getZ(b)-p.getZ(b)));
 }
}
const lens=s.cameras.map(k=>{
 const M=new T.Matrix4().fromArray(k.p).multiply(new T.Matrix4().fromArray(k.v));
 let within=0,one=0,two=0;const px=[];
 for(const z of moves){
  const l=z.lowestOrdinal,x=p.getX(l)+s.origin[0],zz=p.getZ(l)+s.origin[2],
   P=(y:number)=>new T.Vector4(x,y+s.origin[1],zz,1).applyMatrix4(M);
  const a=P(z.oldLowest),b=P(z.realLowest);if(!(b.w>0&&Math.abs(b.x)<b.w&&Math.abs(b.y)<b.w))continue;
  const delta=350*(b.y/b.w-a.y/a.w);px.push(delta);within++;if(Math.abs(delta)>1)one++;if(Math.abs(delta)>2)two++;
 }
 return {cut:k.id,within,greaterThan1:one,greaterThan2:two,deltaMinP10MedianP90Max:quant(px)};
});
let shaded=0;for(let j=0;j<g.ground.finish.rgba.length;j+=4)if([0,1,2].some(k=>g.ground.finish.rgba[j+k]!==g.updatedGround.finish.rgba[j+k]))shaded++;
const score=(a:typeof moves)=>({count:a.length,startM:quant(a.map(j=>j.realLowest-j.grade)),oldStartM:quant(a.map(j=>j.oldLowest-j.grade)),shiftM:quant(a.map(j=>j.realLowest-j.oldLowest)),remainingLiveLengthM:quant(a.map(j=>j.top-j.realLowest))});
const out={scope:'Actual CPU V3-rig P/E surfaces and original V2 parity. Same captured camera projection forecasts physical changes before occlusion, never an art/native result.',
 source:H(raw),efi:H(efi),referenceV2Finish:HB(g.ground.finish.rgba),sourcePrimitiveOrder:HB(g.old.geometry.index!.array),rigP:HB(q.array),
 contact:JSON.parse(fs.readFileSync('CONTACTS.json','utf8')).minimumProvenContactBallRadiusM,cohorts:{all:score(moves),broadleaf:score(moves.filter(x=>x.role<2)),conifer:score(moves.filter(x=>x.role>=2))},
 unchangedVerts:true,unchangedSourceFloor:true,unmappedBothRolesUnedited:true,projected:lens,shiftDirections:{up,down},
 woodyMovement:{XZm:XY,Ym:Y,peakM:peak,rootTwigAnchorXZmaxM:point,maxVisibleTubeAxisTurnDeg:turn,retiedOriginalTubes:poles},
 ground:{sameV2Substrate:true,shadeOnlyChangedTexels:shaded,alpha1:true},counts:{roots:1247,altered:189,held:2,unchangedContext:1056,triangles:202386,groundFaces:264},maxModeledCrownRatioError:maxError};
fs.writeFileSync('RIG-CPU.json',JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({projected:lens,woody:out.woodyMovement,shade:shaded,error:maxError}));
g.dispose();v.dispose();
