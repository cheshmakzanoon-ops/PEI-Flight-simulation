import {olearyLinkPrograms,type OlearyProgramProof} from './oleary-railway/program-gate.ts';
import * as T from 'three';
import {woodSkyQueue,woodContextAllows,type ExpectedSky,type SkyRow} from './wood-sky-owner-guards.ts';
import {rigidWoodBlendDisjoint,woodAperture,type DeviceAperture} from './wood-blend-disjoint.ts';
import type {woodStockClosure} from '../sim/wood-coast-curtain-study.ts';
const LAND_P='b0113e1548bdd5248538754b71e1888ae673d99d5f15a5e90697b063d85e902b';
const OLD_CURTAIN_P='3e848215861b27b541d5dadec127a88ab66b1d420a7e785041902dbe76cf8107';
const SEA_Y=-.055;
const CURTAIN_V='a71f9476607f8cb5313693f8558281963fdffa6ec6cbc0c8591010505eba9496';
const CURTAIN_F='0e92b2fc24304ed5f47942b9581459391582224ee0dc96400a2caa1d98b92c66';
const LAND_F='73cab7e333f8ac218b2f12b826ec06f10fcba6a8ed0ceaa827aa2108ddbbfce0';
const WATER_F='80f33170de0baf3fc548e494c3138387a84b47830ec84bf046d148b42df3c1a5';
const SKY_V='f65c08a3dd783f22adb0a2facbe33fd6ea52aaf36a6d2b8422b0b9fe0c83d36a';
const SKY_F='8135647a5a8cc183683f2a217b78bb0419fe2a4ada60967035655ddcf9e06750';
const CURTAIN_UV='8ecfbc50d734ea0d66c8bac336cb4844e4892f080db44dc718a759cbbf59fbd6';
const CURTAIN_UNIFORMS='airport atmosphericLabGain clock coverMap detailBox detailCardinal detailClock detailDiagonal detailMap detailReady detailSize eastRockBounds extent hasDetail imageMap paintMap rippleMap skyMap stripSize sun'.split(' ');
const OCEAN_P='1a3730461fd2401778c8c4c8afe58566a73741a1918472c37b06228691c7f8a5',
 OCEAN_E='c8bc7022c99a652ee0d790ae4f228c5b6306e5c10b29fbe8efcdb3678c88ea7a',
 REGULAR_E='33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa',
 SEAL_P='332254efcc9fc2dd25d755b755f64706548824a3864a4e4865e62b1274da7247';
const I=Array.from(new T.Matrix4().elements);
const bankM=I,groundM=[...I];groundM[12]=33511.66796875;groundM[14]=59319.59765625;
const seaM=[1,0,0,0,0,2.220446049250313e-16,-1,0,0,1,2.220446049250313e-16,0,0,Math.fround(SEA_Y),0,1];
const op='woodOldCoastSupportsOnlySky';
const stageAnchor='void main(){';
type Arc=NonNullable<ReturnType<typeof woodStockClosure>>;
type Source=Readonly<{curtain:ExpectedSky;ground:ExpectedSky;sky:ExpectedSky;water:ExpectedSky;geomP:readonly T.BufferAttribute[];serial:readonly unknown[]}>;
const isSolid=(b:ExpectedSky)=>b.object.geometry===b.geometry&&b.object.material===b.material;
const identical=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const solidPosition=(geometry:T.BufferGeometry,n:number)=>{
 const p=geometry.getAttribute('position');
 return p instanceof T.BufferAttribute&&p.array instanceof Float32Array&&!p.normalized&&p.itemSize===3&&p.count===n?p:undefined;
};
const hex=async(src:Uint8Array<ArrayBuffer>)=>{
 if(!globalThis.crypto?.subtle)return;
 const z=await crypto.subtle.digest('SHA-256',src);
 return Array.from(new Uint8Array(z),i=>i.toString(16).padStart(2,'0')).join('');
};
const textDigest=(s:string)=>hex(new TextEncoder().encode(s));
const plainMaterial=(m:T.Material):m is T.ShaderMaterial=>
 m instanceof T.ShaderMaterial&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&
 m.customProgramCacheKey===T.Material.prototype.customProgramCacheKey&&Object.getPrototypeOf(m)===T.ShaderMaterial.prototype;
const curtainUniforms=(m:T.ShaderMaterial)=>{
 const u=m.uniforms;
 if(!identical(CURTAIN_UNIFORMS,Object.keys(u).sort())||Object.keys(m.defines).length||
    !CURTAIN_UNIFORMS.every(k=>u[k]&&Object.keys(u[k]).length===1&&Object.hasOwn(u[k],'value')))return;
 return [u,...CURTAIN_UNIFORMS.map(k=>u[k])];
};
const digest=async(a:T.BufferAttribute)=>{
 if(!(a.array.buffer instanceof ArrayBuffer)||!globalThis.crypto?.subtle)return;
 const src=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
 return hex(src);
};
/** The physical single-cell model is the same 32 knot prospect as the native
 * test. No global palette, depth, shoreline signs, or vertex owners are replaced.
 * Mounting this optional actor on a route needs a separately verified runtime gate. */
export function makeWoodSkyGeometry(plan:Arc,actualHeight:(x:number,z:number)=>number){
 if(plan.arcs.length!==32)return;
 const o:number[]=[];
 for(const a of plan.arcs){
  const al=actualHeight(a.ax,a.az),bl=actualHeight(a.bx,a.bz);
  if(![al,bl].every(v=>Number.isFinite(v)&&v>.14975&&v<13.99975))return;
  const ay=al+.00025,by=bl+.00025,cy=SEA_Y-.00025;
  o.push(a.ax,cy,a.az,a.bx,cy,a.bz,a.ax,ay,a.az,a.ax,ay,a.az,a.bx,cy,a.bz,a.bx,by,a.bz);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(o,3));
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(192*2),2));
 g.computeBoundingSphere();return g;
}
export class WoodSkyUnderlay{
 private camera?:T.PerspectiveCamera;
 private active=false;
 private pass={value:0};
 private mesh?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
 private attempted?:readonly unknown[];
 private pinned?:readonly unknown[];
 private program?:OlearyProgramProof;
 private linkAbort?:AbortController;
 private phase='stock-viewport';
 get state(){return this.phase;}
 private context:ReturnType<T.WebGLRenderer['getContext']>;
 constructor(private readonly r:T.WebGLRenderer,private readonly scene:T.Scene,
  private readonly get:()=>{sky:ExpectedSky;curtain:ExpectedSky;ground:ExpectedSky;water:ExpectedSky}|undefined,
  private readonly confirmCover:()=>Promise<boolean>,
  private readonly plan:Arc,private readonly currentHeight:(x:number,z:number)=>number,
  private readonly proveSpecialBlend?:(row:SkyRow,camera:T.PerspectiveCamera,ap:DeviceAperture)=>boolean){
  this.context=r.getContext();
 }
 private source():Source|undefined{
  const a=this.get();if(!a)return;
  const {curtain,ground,sky,water}=a;
  if(![curtain,ground,sky,water].every(b=>isSolid(b)&&b.object.parent===this.scene&&b.object.visible))return;
  const m=(o:T.Mesh)=>o.matrixWorld.elements.map(Math.fround);
  if(!identical(bankM,m(curtain.object))||!identical(groundM,m(ground.object))||!identical(seaM,m(water.object)))return;
  if(![curtain.geometry,ground.geometry,water.geometry].every(g=>g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity)||
     curtain.geometry.index!==null)return;
  const cp=solidPosition(curtain.geometry,1338),gp=solidPosition(ground.geometry,12769),index=ground.geometry.index;
  const wp=solidPosition(water.geometry,25921),we=water.geometry.index,wMat=water.material;
  const c=curtain.material,s=sky.material,l=ground.material,cu=curtain.geometry.getAttribute('uv');
  if(!plainMaterial(c)||!plainMaterial(s)||!plainMaterial(wMat)||!plainMaterial(l)||
     !(cu instanceof T.BufferAttribute)||cu.constructor!==T.BufferAttribute||!(cu.array instanceof Float32Array)||cu.itemSize!==2||
     cu.normalized||cu.count!==1338||cu.gpuType!==T.FloatType||cu.usage!==T.StaticDrawUsage||
     s.uniforms.skyDiagnostic?.value!==0||Object.keys(s.defines).length!==0||s.depthTest||s.depthWrite||
     !identical(Object.keys(s.uniforms).sort(),['atmosphericLabGain','skyDiagnostic','skyEyeToWorld','skyInverseProjection','skyMap'])||
     s.uniforms.atmosphericLabGain!==c.uniforms.atmosphericLabGain||l.uniforms.atmosphericLabGain!==c.uniforms.atmosphericLabGain||
     wMat.uniforms.atmosphericLabGain!==c.uniforms.atmosphericLabGain||l.vertexShader!==c.vertexShader||wMat.vertexShader!==c.vertexShader)return;
  const uw=curtainUniforms(c);if(!uw)return;
  if(!wp||!we||!(we.array instanceof Uint16Array)||we.count!==153600||
   !(wMat instanceof T.ShaderMaterial)||wMat.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
   wMat.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey)return;
  if(!cp||!gp||!index||!(index.array instanceof Uint16Array)||index.count!==75264||
    !(c instanceof T.ShaderMaterial)||c.side!==T.DoubleSide||c.fragmentShader.split(stageAnchor).length!==2||
    c.onBeforeCompile!==T.Material.prototype.onBeforeCompile||c.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey)return;
  return {...a,geomP:[cp,gp,index,wp,we,cu],serial:[curtain.object,curtain.geometry,cp,cp.array,cp.version,cu,cu.array,cu.version,c,c.vertexShader,c.fragmentShader,...uw,
   ground.object,ground.geometry,gp,gp.array,gp.version,l,l.vertexShader,l.fragmentShader,l.uniforms.atmosphericLabGain,index,index.array,index.version,
   sky.object,sky.geometry,s,s.vertexShader,s.fragmentShader,s.uniforms,s.uniforms.skyMap,s.uniforms.skyDiagnostic,s.uniforms.skyEyeToWorld,s.uniforms.skyInverseProjection,s.uniforms.atmosphericLabGain,water.object,water.geometry,water.material,wp,wp.array,wp.version,we,we.array,we.version,wMat.vertexShader,wMat.fragmentShader,wMat.uniforms.atmosphericLabGain]};
 }
 begin(camera:T.PerspectiveCamera){
  if(this.active)return;
  if(this.r.getContext()!==this.context||!woodContextAllows(this.r,this.scene,camera)||
     this.context.getParameter(this.context.SAMPLES)!==4||this.context.getParameter(this.context.DEPTH_BITS)!==24||
     this.context.getParameter(this.context.ALPHA_BITS)!==8){this.phase='stock-viewport';return;}
  const c=this.source();if(!c){this.phase='stock-source';return;}
  const [l,t,right,b]=this.plan.provedCell,x=camera.position.x,z=camera.position.z;
  if(Math.hypot(x-(l+right)/2,z-(t+b)/2)>1400||camera.position.y>420){this.phase='stock-distance';return;}
  if(!this.pinned||!identical(this.pinned,c.serial)){
   if(!this.attempted||!identical(this.attempted,c.serial)){
    this.linkAbort?.abort();this.attempted=c.serial;this.phase='pending-source';void this.prepare(c,camera);
   }
   return;
  }
  const m=this.mesh;if(!m||!this.program?.()){this.phase='stock-program';return;}
  this.pass.value=0;this.phase='stock-compatible-render';
  this.active=true;this.camera=camera;m.geometry.setDrawRange(0,-1);m.visible=true;
  const r=this.r,send=r.renderBufferDirect;
  const guard:typeof send=(...args)=>{
   // An unsupported sorted underlay may be refused before Three touches
   // its program/material state. Never catch, redirect, or retry old draws.
   if(args[4]===m&&(this.pass.value!==1||args[0]!==camera||args[1]!==this.scene||
      args[2]!==m.geometry||args[3]!==m.material||args[5]!==null))return;
   return send.call(r,...args);
  };
  r.renderBufferDirect=guard;
  return ()=>{
   if(r.renderBufferDirect===guard)r.renderBufferDirect=send;
   this.active=false;this.pass.value=0;this.camera=undefined;m.visible=false;m.geometry.setDrawRange(0,-1);
  };
 }
 private async prepare(c:Source,camera:T.PerspectiveCamera){
  const ctl=new AbortController();this.linkAbort=ctl;
  let produced:T.Mesh<T.BufferGeometry,T.ShaderMaterial>|undefined;
  try{
   const bankMat=c.curtain.material as T.ShaderMaterial,skyMat=c.sky.material as T.ShaderMaterial;
   const landMat=c.ground.material as T.ShaderMaterial,waterMat=c.water.material as T.ShaderMaterial;
   const [allowed,bank,land,landE,water,waterE,bankUV,bv,bf,sv,sf,lf,wf]=await Promise.all([this.confirmCover(),...c.geomP.map(digest),
    ...[bankMat.vertexShader,bankMat.fragmentShader,skyMat.vertexShader,skyMat.fragmentShader,landMat.fragmentShader,waterMat.fragmentShader].map(textDigest)]);
   if(ctl.signal.aborted||this.attempted!==c.serial)return;
   if(!allowed||bank!==OLD_CURTAIN_P||land!==LAND_P||landE!==REGULAR_E||water!==OCEAN_P||waterE!==OCEAN_E||bankUV!==CURTAIN_UV||
      bv!==CURTAIN_V||bf!==CURTAIN_F||sv!==SKY_V||sf!==SKY_F||lf!==LAND_F||wf!==WATER_F||!identical(c.serial,this.source()?.serial??[])){
    this.phase='stock-source-fingerprint';return;
   }
   const g=makeWoodSkyGeometry(this.plan,this.currentHeight);if(!g)return;
   const sp=solidPosition(g,192);if(!sp||await digest(sp)!==SEAL_P||this.attempted!==c.serial||
      !identical(c.serial,this.source()?.serial??[])){g.dispose();return;}
   const m=c.curtain.material as T.ShaderMaterial;
   const vp=m.vertexShader,fp=m.fragmentShader;
   const overlay=new T.ShaderMaterial({uniforms:{...m.uniforms,[op]:this.pass},defines:{...m.defines},side:T.DoubleSide,
    vertexShader:vp,fragmentShader:'uniform float '+op+';\n'+fp.replace(stageAnchor,stageAnchor+'if('+op+'<.5)discard;'),
    toneMapped:m.toneMapped,blending:T.NoBlending,transparent:false,colorWrite:true,depthTest:false,depthWrite:false});
   overlay.allowOverride=false;
   const layer=new T.Mesh(g,overlay);produced=layer;layer.renderOrder=-9;layer.name='Wood Islands one-cell sky underlay';
   const isolated=new T.Group();isolated.add(layer);
   const proof=await olearyLinkPrograms(this.r,camera,this.scene,1,true,4600)(isolated,ctl.signal);
   layer.removeFromParent();
   if(ctl.signal.aborted||!proof?.()||!identical(c.serial,this.source()?.serial??[])){
    if(!ctl.signal.aborted)this.phase='stock-program';return;
   }
   layer.visible=false;g.setDrawRange(0,-1);
   layer.onBeforeRender=(renderer,scene,camera,geometry,material,group)=>{
    this.pass.value=0;g.setDrawRange(0,-1);overlay.uniformsNeedUpdate=true;
    let yes=false;
    try{
     const now=this.source(),ap=this.camera?woodAperture(g,this.camera,this.r.domElement.width,this.r.domElement.height):undefined;
     yes=!!ap&&this.active&&!!proof()&&this.camera===camera&&renderer===this.r&&scene===this.scene&&geometry===g&&material===overlay&&group===null&&
     layer.parent===scene&&layer.geometry===g&&layer.material===overlay&&this.pinned===c.serial&&!!now&&identical(c.serial,now.serial)&&
     !overlay.allowOverride&&overlay.uniforms[op]===this.pass&&CURTAIN_UNIFORMS.every(k=>overlay.uniforms[k]===m.uniforms[k])&&woodContextAllows(this.r,this.scene,this.camera)&&woodSkyQueue(
      this.r.renderLists.get(this.scene,0),{...now,underlay:{object:layer,geometry:g,material:overlay}},
      row=>!!row.geometry&&(rigidWoodBlendDisjoint(row.object,row.geometry,row.material,camera as T.PerspectiveCamera,ap)||
            !!this.proveSpecialBlend?.(row,camera as T.PerspectiveCamera,ap)));
    }catch{/** Only this new layer can be refused. */}
    this.phase=yes?'mounted':'stock-compatible-render';
    g.setDrawRange(0,yes?192:-1);this.pass.value=Number(yes);

   };
   const before=this.mesh;
   if(before){this.scene.remove(before);before.geometry.dispose();before.material.dispose();}
   this.mesh=layer;this.pinned=c.serial;this.program=proof;this.phase='ready';this.scene.add(layer);
  }catch{/** Keep the original scenery on every unsupported profile. */}
  finally{
   if(produced&&produced!==this.mesh){produced.removeFromParent();produced.geometry.dispose();produced.material.dispose();}
  }
 }
}
