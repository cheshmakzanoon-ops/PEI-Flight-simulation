import * as T from 'three';
type Program={program:WebGLProgram;isReady():boolean};
type Direct=T.WebGLRenderer['renderBufferDirect'];
type PBR=T.MeshStandardMaterial|T.MeshPhysicalMaterial;
type Properties={currentProgram?:Program;uniforms?:Record<string,{value:unknown}>};
export type NorthCapeLightPrograms=Readonly<{
 still:()=>boolean;
 frame:()=>boolean;
 before:(direct:Direct)=>boolean;
}>;

const side=T.Material.prototype;
const object=T.Object3D.prototype;
const fixedSun=new T.Vector3(-.60,.74,-.31).normalize().multiplyScalar(40000);
const lightColors=[new T.Color(0xe3eeff),new T.Color(0x78654c),new T.Color(0xffedda)] as const;
function lightRoster(s:T.Scene,c:T.Camera){
 const found:T.Object3D[]=[];
 s.traverseVisible(o=>{if((o as T.Light).isLight&&o.layers.test(c.layers))found.push(o);});
 return found;
}
/** The two existing World lamps and panorama only. Capture-time identities
 * are recycled neither for a layout variant nor for a new texture source. */
function worldLight(s:T.Scene,c:T.Camera){
 const [a,b,...other]=lightRoster(s,c);
 if(a?.constructor!==T.HemisphereLight||b?.constructor!==T.DirectionalLight||other.length)return;
 const hemi=a as T.HemisphereLight,sun=b as T.DirectionalLight,env=s.environment;
 if(!env||env.mapping!==T.EquirectangularReflectionMapping)return;
 const source=env.source,version=env.version,sourceVersion=source.version,image=env.image,target=sun.target;
 const environmentInput=()=>[env.type,env.format,env.colorSpace,env.isRenderTargetTexture,env.generateMipmaps,
  env.minFilter,env.magFilter,env.wrapS,env.wrapT,env.flipY,env.premultiplyAlpha];
 const envInputs=environmentInput();
 const still=()=>s.visible&&s.environment===env&&s.fog===null&&s.environmentIntensity===.77&&
  s.environmentRotation.x===0&&s.environmentRotation.y===-.512*Math.PI*2&&s.environmentRotation.z===0&&s.environmentRotation.order==='XYZ'&&
  s.onBeforeRender===object.onBeforeRender&&s.onAfterRender===object.onAfterRender&&
  env.mapping===T.EquirectangularReflectionMapping&&env.source===source&&env.version===version&&source.version===sourceVersion&&
  env.image===image&&environmentInput().every((vv,i)=>vv===envInputs[i])&&
  hemi.parent===s&&sun.parent===s&&hemi.visible&&sun.visible&&hemi.layers.mask===1&&sun.layers.mask===1&&
  hemi.isLight&&sun.isLight&&hemi.isHemisphereLight&&sun.isDirectionalLight&&!hemi.castShadow&&!sun.castShadow&&
  hemi.color.equals(lightColors[0])&&hemi.groundColor.equals(lightColors[1])&&sun.color.equals(lightColors[2])&&
  hemi.intensity===1.48&&hemi.position.x===0&&hemi.position.y===1&&hemi.position.z===0&&
  sun.intensity===2.2&&sun.position.equals(fixedSun)&&sun.target===target&&target.parent===null&&target.position.lengthSq()===0;
 if(!still())return;
 const roster=()=>{const current=lightRoster(s,c);return current.length===2&&current[0]===hemi&&current[1]===sun;};
 return {still,roster};
}
function materialProof(m:PBR){
 // Exactly the private built-in PBR inputs of the immutable art. No shader
 // surgery. Three's sole mutable listener slot is renderer-managed.
 if(m.onBeforeCompile!==side.onBeforeCompile||m.onBeforeRender!==side.onBeforeRender||m.customProgramCacheKey!==side.customProgramCacheKey)return;
 const raw=m as unknown as Record<string,unknown>;
 const skip=(k:string)=>k==='_listeners'||k==='userData';
 const entries=Object.keys(raw).filter(k=>!skip(k)).map(k=>{
  const source=raw[k];
  const vec=source instanceof T.Color?[source.r,source.g,source.b]:
   source instanceof T.Vector2?[source.x,source.y]:source instanceof T.Euler?[source.x,source.y,source.z,source.order]:undefined;
  if(vec){
   const label=source instanceof T.Color?['r','g','b']:source instanceof T.Vector2?['x','y']:['x','y','z','order'];
   return ()=>raw[k]===source&&label.every((f,i)=>(source as unknown as Record<string,unknown>)[f]===vec[i]);
  }
  if(k==='defines'){
   const defs=source as Record<string,unknown>,keys=Object.keys(defs);
   const values=keys.map(f=>defs[f]);
   return ()=>raw[k]===defs&&Object.keys(defs).length===keys.length&&keys.every((f,i)=>defs[f]===values[i]);
  }
  return ()=>raw[k]===source;
 });
 return ()=>Object.keys(raw).filter(k=>!skip(k)).length===entries.length&&entries.every(probe=>probe())&&
  m.onBeforeCompile===side.onBeforeCompile&&m.onBeforeRender===side.onBeforeRender&&m.customProgramCacheKey===side.customProgramCacheKey;
}
function materials(groups:readonly [T.Group,T.Group]){
 const entries:PBR[][]=[];
 for(const g of groups){
  if(g.parent||g.children.length!==2)return;
  const [solid,pane]=g.children;
  if(!(solid instanceof T.Mesh)||!(pane instanceof T.Mesh)||!(solid.material instanceof T.MeshStandardMaterial)||
     !(pane.material instanceof T.MeshPhysicalMaterial)||solid.material.constructor!==T.MeshStandardMaterial||
     pane.material.constructor!==T.MeshPhysicalMaterial||solid.material.transparent||!pane.material.transparent||
     pane.material.side!==T.FrontSide||pane.material.depthWrite||pane.material.opacity!==.49||pane.material.transmission!==0)return;
  entries.push([solid.material,pane.material]);
 }
 return new Set(entries.flat()).size===4?entries:undefined;
}
// r187 links these arrays into the currently owned WebGLLights state. A lamp
// added before this submission mutates the array lengths during setupLights,
// before setProgram can select a different branch. Zero-power probes/grids
// additionally require the exact pre-paint structural census above.
const lamps={
 ambientLightColor:3,lightProbe:9,sunLights:0,sunLightShadows:0,sunShadowMatrix:0,sunShadowCascade:0,
 directionalLights:1,directionalLightShadows:0,directionalShadowMatrix:0,
 spotLights:0,spotLightShadows:0,spotLightMap:0,spotLightMatrix:0,
 rectAreaLights:0,pointLights:0,pointLightShadows:0,pointShadowMatrix:0,hemisphereLights:1,
} as const;
function linkedLamps(props:Properties){
 const u=props.uniforms;if(!u)return;
 const pins=Object.entries(lamps).map(([k,count])=>[k,u[k]?.value,count] as const);
 if(!pins.every(([,a,n])=>Array.isArray(a)&&a.length===n))return;
 const known=pins.map(([k,a])=>k==='directionalLights'||k==='hemisphereLights'?(a as unknown[])[0]:undefined);
 return (current:Properties)=>current.uniforms===u&&pins.every(([k,a,n],i)=>
  u[k]?.value===a&&(a as unknown[]).length===n&&(known[i]===undefined||(a as unknown[])[0]===known[i]))&&
  (u.ambientLightColor.value as number[]).every(x=>x===0)&&
  (u.lightProbe.value as T.Vector3[]).every(v=>v.x===0&&v.y===0&&v.z===0);
}

/** Detached link of exactly the original opaque and single-pass transparent
 * programs in both LODs. No geometry or shader is run merely to discover
 * admission. The active sorted fence follows the real r187 native path. */
export function northCapeLightPrograms(r:T.WebGLRenderer,s:T.Scene,c:T.Camera,ordinary:(expected?:Direct)=>boolean){
 return async(groups:readonly [T.Group,T.Group],signal:AbortSignal):Promise<NorthCapeLightPrograms|undefined>=>{
  try{
   if(T.REVISION!=='187'||signal.aborted||!ordinary())return;
   const gl=r.getContext(),l=worldLight(s,c),owners=materials(groups),shadowType=r.shadowMap.type;
   if(!l||!owners||!('DRAW_FRAMEBUFFER_BINDING' in gl))return;
   const props=(m:T.Material)=>r.properties.get(m) as Properties;
   const programs:{m:PBR;p:Program;inputs:()=>boolean;lamps:NonNullable<ReturnType<typeof linkedLamps>>}[]=[];
   for(let i=0;i<groups.length;i++){
    if(signal.aborted||!ordinary())return;
    const out=r.compile(groups[i],c,s);
    if(out.size!==2||owners[i].some(m=>!out.has(m)))return;
    for(const m of owners[i]){
     const a=props(m),p=a.currentProgram,inputs=materialProof(m),lamps=linkedLamps(a);
     if(!p?.program||typeof p.isReady!=='function'||!inputs||!lamps)return;
     programs.push({m,p,inputs,lamps});
    }
   }
   const same=(expected?:Direct)=>!signal.aborted&&ordinary(expected)&&r.getContext()===gl&&r.shadowMap.type===shadowType&&l.still()&&
    programs.every(({m,p})=>props(m).currentProgram===p);
   const inputs=()=>programs.every(({m,inputs,lamps})=>inputs()&&lamps(props(m)));
   const end=performance.now()+7400;
   for(let tries=0;tries<463&&performance.now()<end;tries++){
    if(!same())return;
    if(programs.some(({p})=>!p.isReady())){await new Promise(r=>setTimeout(r,16));continue;}
    if(programs.some(({p})=>!gl.isProgram(p.program)||gl.getProgramParameter(p.program,gl.LINK_STATUS)!==true))return;
    if(!l.roster()||!inputs()||!same())return;
    return Object.freeze({
     still:()=>same()&&inputs(),
     frame:()=>same()&&inputs()&&l.roster(),
     before:(direct:Direct)=>same(direct)&&inputs()&&gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null,
    });
   }
  }catch{/* Old scene wins on any unsupported/detached link path. */}
 };
}
