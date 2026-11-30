import * as THREE from 'three';
import {Buildings} from './stock/render/buildings.ts';
import {forkLiveShaderUniforms} from './stock/render/live-shader-uniforms.ts';
import {geographic,project} from './stock/sim/geo.ts';
import {shellWallLane} from './wall-layout.ts';
import {attachWallV2} from './wall-art-v2.ts';

export const W=1080,H=700,FOV=53,NEAR=.08,FAR=350000;
const ORIGIN=[-12200,6200] as const;
const GRADE=[.010,-.013] as const;
export const grade=(x:number,z:number)=>(x-ORIGIN[0])*GRADE[0]+(z-ORIGIN[1])*GRADE[1];
type XYZ=readonly [number,number,number];
type Rect=readonly [number,number,number,number];
type Lens={eye:XYZ,target:XYZ,crop:Rect,midMpp:[number,number]};
export const views={
 near:{eye:[0,27,-86],target:[0,4,0],crop:[224,225,836,416],midMpp:[.10,.16]},
 middle:{eye:[19,60,-281],target:[0,4,0],crop:[403,294,677,411],midMpp:[.38,.44]},
 oblique:{eye:[-159,62,-164],target:[0,4,0],crop:[414,297,675,405],midMpp:[.29,.37]},
 wide:{eye:[44,128,-520],target:[0,4,0],crop:[458,317,625,392],midMpp:[.70,.83]},
} as const satisfies Record<string,{eye:XYZ,target:XYZ,crop:Rect,midMpp:readonly [number,number]}>;
export type View=keyof typeof views;
export const arms=['original','zero','inactive','active','repeat','restore'] as const;
export type Arm=typeof arms[number];
export const isView=(x:unknown):x is View=>typeof x==='string'&&Object.prototype.hasOwnProperty.call(views,x);
export const isArm=(x:unknown):x is Arm=>typeof x==='string'&&(arms as readonly string[]).includes(x);
export const gainOf=(x:Arm)=>x==='original'||x==='restore'?null:x==='zero'?0:1;

type Rows={footprint:[number,number][];height:number;minHeight?:number}[];
const house={key:'house',at:[-28,3],angle:-11,height:7.8,minHeight:5.7,
 outline:[[-5.8,-4.2],[5.8,-4.2],[5.8,4.2],[-5.8,4.2]]} as const;
const row={key:'row-mass',at:[-4,1],angle:4,height:8.1,minHeight:7.9,
 outline:[[-10.8,-4.6],[-3.6,-4.6],[-3.6,-3.85],[3.6,-3.85],[3.6,-4.6],[10.8,-4.6],[10.8,4.6],[-10.8,4.6]]} as const;
const block={key:'office-sized-block',at:[25,4],angle:11,height:15.8,minHeight:15.8,
 outline:[[-9.75,-6.9],[9.75,-6.9],[9.75,6.9],[-9.75,6.9]]} as const;
export const subjects=[house,row,block] as const;
const NAMES=['position','normal','uv','color','topFlag','facadeStyle'] as const;
const WIDTH=[3,3,2,3,1,1] as const;
const EXPECTED=[42,66,30];
type StockMesh=THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;
type Tile={id:string,bounds:[number,number,number,number],offset:number,bytes:number,x1:number,x2:number,z1:number,z2:number};
type Entry={mat:THREE.ShaderMaterial;generate:(r:Rows,t:Tile)=>StockMesh};
/** TS-private production methods are ordinary JS methods in this pinned checkout. The cast is
 * local lab glue, not a public app API. No runtime edits, source slicing or replacement emitter. */
const Factory=Buildings as unknown as new(s:THREE.Scene,t:{meshElevation:typeof grade},a:Tile[],p:undefined,h:undefined)=>Entry;
function makeRow(s:typeof subjects[number]){
 const a=s.angle*Math.PI/180, c=Math.cos(a),q=Math.sin(a);
 // CCW in the stock X,Z chart; the actual stock emitter controls normals and UV.
 const footprint=s.outline.map(([x,z])=>{
  const ll=geographic(ORIGIN[0]+s.at[0]+x*c-z*q,ORIGIN[1]+s.at[1]+x*q+z*c);
  return [ll.lon,ll.lat] as [number,number];
 });
 return {footprint,height:s.height,minHeight:s.minHeight};
}
function auditStockMesh(mesh:StockMesh,stock:THREE.ShaderMaterial,count:number){
 const g=mesh.geometry, a=g.attributes;
 if(mesh.material!==stock||g.index!==null||g.groups.length!==0||
    Object.keys(a).sort().join()!==[...NAMES].sort().join())throw Error('Production generic geometry ABI changed');
 for(let i=0;i<NAMES.length;i++){
  const t=g.getAttribute(NAMES[i]);
  if(t.count!==count||t.itemSize!==WIDTH[i]||t.normalized||
     !(i===5?t.array instanceof Uint8Array:t.array instanceof Float32Array))throw Error('Production stock lane changed: '+NAMES[i]);
 }
 if(Array.from(a.facadeStyle.array).some(x=>x!==0)||!Array.from(a.topFlag.array).some(x=>x===1)||
    Array.from(a.topFlag.array).some(x=>x!==0&&x!==1))throw Error('Subject is not original style-zero wall + roof');
}
export function context(scene:THREE.Scene){
 const g=new THREE.PlaneGeometry(10000,10000);
 // Analytic neutral context only, not mapped land/road. All arms use the same object.
 for(let i=0;i<g.attributes.position.count;i++){
  const p=g.attributes.position,x=p.getX(i),z=p.getY(i);
  p.setXYZ(i,x,grade(ORIGIN[0]+x,ORIGIN[1]+z),z);
 }
 g.computeBoundingSphere();
 const land=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x69715e,side:THREE.DoubleSide}));
 land.position.set(ORIGIN[0],0,ORIGIN[1]);scene.add(land);
 const road=new THREE.PlaneGeometry(10000,7.3);
 for(let i=0;i<road.attributes.position.count;i++){
  const p=road.attributes.position,x=p.getX(i),z=p.getY(i)-9.3;
  p.setXYZ(i,x,grade(ORIGIN[0]+x,ORIGIN[1]+z)+.016,z);
 }
 road.computeBoundingSphere();
 const ribbon=new THREE.Mesh(road,new THREE.MeshBasicMaterial({color:0x626364,side:THREE.DoubleSide}));
 ribbon.position.copy(land.position);ribbon.renderOrder=1;scene.add(ribbon);
 scene.background=new THREE.Color(0xb0c3cd);
 return [land,ribbon] as const;
}
export function makeLab(scene=new THREE.Scene()){
 const low=geographic(ORIGIN[0]-128,ORIGIN[1]+128),high=geographic(ORIGIN[0]+128,ORIGIN[1]-128);
 const tile={id:'detached-ordinary-wall-lab',bounds:[low.lon,low.lat,high.lon,high.lat] as Tile['bounds'],
  offset:0,bytes:0,x1:ORIGIN[0]-128,x2:ORIGIN[0]+128,z1:ORIGIN[1]-128,z2:ORIGIN[1]+128};
 const stockGenerator=new Factory(scene,{meshElevation:grade},[],undefined,undefined);
 const stock=stockGenerator.mat;
 if(!stock.vertexColors||stock.side!==THREE.DoubleSide||!stock.toneMapped||
    stock.transparent||!stock.depthTest||!stock.depthWrite||Object.keys(stock.uniforms).length!==0)
  throw Error('Production default building material differs');
 const applied=attachWallV2(stock.vertexShader,stock.fragmentShader);
 if(!applied||applied.fragmentShader===stock.fragmentShader)throw Error('Exact ordinary V2 rejected this production shader');
 const coat=forkLiveShaderUniforms(stock,{peiEnvelopeLook:{value:0}});
 coat.vertexShader=applied.vertexShader;coat.fragmentShader=applied.fragmentShader;
 let start=0;
 const probes=subjects.map((s,i)=>{
  const row=makeRow(s),thisOne=stockGenerator.generate([row],tile);
  auditStockMesh(thisOne,stock,EXPECTED[i]);
  const bounds=thisOne.geometry.boundingBox??(thisOne.geometry.computeBoundingBox(),thisOne.geometry.boundingBox!);
  const count=thisOne.geometry.attributes.position.count,first=start;start+=count;
  thisOne.geometry.dispose();
  return {key:s.key,row,count,first,bounds:[bounds.min.toArray(),bounds.max.toArray()]};
 });
 const owner=stockGenerator.generate(probes.map(x=>x.row),tile);
 auditStockMesh(owner,stock,start);
 const roles=shellWallLane(owner.geometry,probes.map(p=>({start:p.first,end:p.first+p.count})),owner.position.x,owner.position.z,[0,-1]);
 if(!roles||roles.summary.map(s=>s.shape).join()!=='1,2,3'||roles.summary.some(s=>!s.accepted))
  throw Error('V2 lab shape roles refused');
 const deny=new THREE.Float32BufferAttribute(new Float32Array(start*4),4,false);
 owner.geometry.setAttribute('owShellLane',roles.attribute);
 owner.renderOrder=2;scene.add(owner);
 const surfaces=context(scene);
 return {scene,owner,stock,coat,surfaces,probes,roles,deny};
}
export type Lab=ReturnType<typeof makeLab>;
export function fixedCamera(view:View){
 const lens=views[view],camera=new THREE.PerspectiveCamera(FOV,W/H,NEAR,FAR);
 const world=([x,y,z]:XYZ)=>new THREE.Vector3(ORIGIN[0]+x,y,ORIGIN[1]+z);
 const target=world(lens.target);camera.position.copy(world(lens.eye));camera.lookAt(target);camera.updateMatrixWorld(true);
 return {camera,crop:[...lens.crop] as Rect,mpp:camera.position.distanceTo(target)*2*Math.tan(FOV*Math.PI/360)/H};
}
export function screenFootprint(lab:Lab,camera:THREE.PerspectiveCamera){
 const a=lab.owner.geometry.attributes.position,w=lab.owner.matrixWorld;
 lab.owner.updateMatrixWorld(true);
 return lab.probes.map(p=>{
  const points=Array.from({length:p.count},(_,i)=>{
   const v=new THREE.Vector3().fromBufferAttribute(a,i+p.first).applyMatrix4(w).project(camera);
   if(!Number.isFinite(v.x+v.y+v.z)||v.z<=-1||v.z>=1)throw Error('Bad planar projection');
   return [(v.x*.5+.5)*W,(.5-v.y*.5)*H] as const;
  });
  return {key:p.key,triangles:p.count/3,rect:[
   Math.min(...points.map(v=>v[0])),Math.min(...points.map(v=>v[1])),
   Math.max(...points.map(v=>v[0])),Math.max(...points.map(v=>v[1])),
  ] as Rect};
 });
}

/** Conservative check source for the lab verifier, not native sample ownership. */
export function screenEligible(lab:Lab,camera:THREE.PerspectiveCamera){
 const p=lab.owner.geometry.attributes.position,m=lab.owner.matrixWorld,n=lab.roles.attribute;
 const one=(i:number)=>{
  const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(m).project(camera);
  return [(.5+.5*v.x)*W,(.5-.5*v.y)*H] as const;
 };
 lab.owner.updateMatrixWorld(true);
 const regions=[];
 for(let i=0;i<p.count;i+=3)if(n.getZ(i)>0)regions.push([one(i),one(i+1),one(i+2)] as const);
 return regions;
}
