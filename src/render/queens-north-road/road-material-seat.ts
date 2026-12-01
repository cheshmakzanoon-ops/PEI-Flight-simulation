import {BufferAttribute,Mesh,MeshStandardMaterial,Material,ShaderLib,REVISION,type IUniform,
 type BufferGeometry,type Scene,type PerspectiveCamera,type WebGLRenderer} from 'three';
import {SOURCE} from '../queens-road-finish/source.ts';
import {giveRoadWearingCourse,NORTH_WEAR_GAIN} from './road-wearing-course.ts';
type S=Readonly<{mesh:Mesh<BufferGeometry,MeshStandardMaterial>;current:()=>boolean;tile:string;network:string}>;
type Macro=Parameters<typeof giveRoadWearingCourse>[1];
type Props={currentProgram?:{program:WebGLProgram;isReady:()=>boolean};uniforms?:Record<string,IUniform>};
type Painter=()=>void;
const equal=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const enc=new TextEncoder();
const validGeometry=(g:BufferGeometry)=>g.index===null&&g.getIndirect()===null&&!g.groups.length&&!Object.keys(g.morphAttributes).length&&
 !g.morphTargetsRelative&&g.drawRange.start===0&&g.drawRange.count===Infinity;
const sha=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),
 v=>v.toString(16).padStart(2,'0')).join('');
const is=async(a:BufferAttribute,ref:string)=>await sha(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength).slice())===ref;
const narrow=(r:()=>boolean)=>{try{return r();}catch{return false;}};

export async function prepareNorthernRoadMaterials(r:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,
 source:S,s:AbortSignal,permit:()=>boolean,plan:Macro){
 const {mesh}=source,g=mesh.geometry,stock=mesh.material,gl=r.getContext(),cfg=SOURCE.road;
 const prop=(m:Material)=>r.properties.get(m)as Props;
 const original=prop(stock).currentProgram,U=prop(stock).uniforms,box=g.boundingBox,sphere=g.boundingSphere;
 if(REVISION!=='187'||!(gl instanceof WebGL2RenderingContext)||!original||!U||!original.isReady()||
   !gl.getProgramParameter(original.program,gl.LINK_STATUS)||r.getRenderTarget()!==null||
   stock.constructor!==MeshStandardMaterial||stock.customProgramCacheKey()!==cfg.sourceKey||
   source.tile!==SOURCE.tile||source.network!==SOURCE.network||!sphere||!mesh.parent||
   mesh.parent.name!==cfg.group||mesh.parent.parent!==scene||
   plan.rows!==cfg.rows||!validGeometry(g))return;
 const p0=mesh.parent,version=stock.version,key=stock.customProgramCacheKey,hook=stock.onBeforeCompile;
 const materialIntact=(m:MeshStandardMaterial)=>Object.entries(cfg.sourceState).every(([k,v])=>(m as unknown as Record<string,unknown>)[k]===v)&&
  m.onBeforeRender===Material.prototype.onBeforeRender&&m.roughness===.98&&m.metalness===0&&m.opacity===1;
 if(!materialIntact(stock))return;
 const watched=[...plan.legs.map(x=>x.span),...plan.protected];
 const indexKeys=Object.keys(cfg.attributes)as (keyof typeof cfg.attributes)[];
 if(Object.keys(g.attributes).length!==indexKeys.length||!indexKeys.every(n=>g.getAttribute(n) instanceof BufferAttribute))return;
 const pin=indexKeys.map(n=>{
  const a=g.getAttribute(n) as BufferAttribute,q=cfg.attributes[n];
  if(a.itemSize!==q.size||a.count!==cfg.rows||a.normalized!==q.normalized||
      a.array.constructor.name!==q.type||a.array.byteLength!==q.bytes)return;
  const bytes=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength),step=a.itemSize*a.array.BYTES_PER_ELEMENT;
  const sent=watched.map(([a,b])=>[a*step,bytes.slice(a*step,b*step)]as const);
  return {n,a,buffer:a.array,version:a.version,q,bytes,sent};
 });
 if(pin.some(x=>!x))return;
 const ok=()=>narrow(()=>!s.aborted&&!gl.isContextLost()&&r.getContext()===gl&&r.getRenderTarget()===null&&
   materialIntact(stock)&&stock.version===version&&stock.customProgramCacheKey===key&&stock.onBeforeCompile===hook&&key.call(stock)===cfg.sourceKey&&
   permit()&&source.current()&&source.mesh===mesh&&mesh.parent===p0&&p0.parent===scene&&mesh.geometry===g&&mesh.material===stock&&
   equal(mesh.matrixWorld.elements,cfg.matrix)&&sphere===g.boundingSphere&&box===g.boundingBox&&
   prop(stock).currentProgram===original&&prop(stock).uniforms===U&&validGeometry(g)&&
   pin.every(x=>!!x&&g.getAttribute(x.n)===x.a&&x.a.version===x.version&&x.a.array===x.buffer&&x.sent.every(([at,words])=>words.every((v,i)=>v===x.bytes[at+i]))));
 if(!ok()||!(await Promise.all(pin.map(x=>is(x!.a,x!.q.sha)))).every(Boolean)||!ok())return;
 const cross=g.getAttribute('crossingSlot'),surface=g.getAttribute('roadSurface');
 for(const l of plan.legs)for(let j=l.span[0];j<l.span[1];j++)if(cross.getX(j)!==0||surface.array[j*2+1]!==64)return;
 const clean={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}as Record<string,IUniform>};
 hook.call(stock,clean as Parameters<MeshStandardMaterial["onBeforeCompile"]>[0],r);
 if(await sha(enc.encode(clean.vertexShader+'\0'+clean.fragmentShader))!==cfg.shaderSha||!ok())return;
 const tuned=giveRoadWearingCourse(clean,plan);
 if(!tuned||!cfg.sourceUniforms.every(x=>U[x]&&Object.is(U[x].value,clean.uniforms[x]?.value)))return;
 const art=stock.clone(),amount={value:1},roadUniforms=Object.fromEntries(cfg.sourceUniforms.map(x=>[x,U[x]]));
 const l=r.renderLists.get(scene,0),sort=l.sort;
 let comp=false,fault=false,live=false,dead=false,busy=false;
 art.name='Northern Charlottetown asphalt surface';
 art.customProgramCacheKey=()=>cfg.sourceKey+'|north-r1538-mineral-weather-v1';
 art.onBeforeCompile=(q,rr)=>{
  hook.call(stock,q,rr);
  if(q.vertexShader!==clean.vertexShader||q.fragmentShader!==clean.fragmentShader||
   !cfg.sourceUniforms.every(x=>q.uniforms[x]&&Object.is(q.uniforms[x].value,U[x].value))){fault=true;return;}
  q.vertexShader=tuned.vertexShader;q.fragmentShader=tuned.fragmentShader;Object.assign(q.uniforms,roadUniforms,{[NORTH_WEAR_GAIN]:amount});comp=true;
 };
 const dispose=()=>{if(!dead){dead=true;if(!busy)art.dispose();}};
 try{
  const m=new Mesh(g,art);m.receiveShadow=mesh.receiveShadow;m.castShadow=mesh.castShadow;
  const compiled=r.compile(m,camera,scene),q=prop(art).currentProgram;
  if(fault||!comp||compiled.size!==1||!compiled.has(art)||!q||!gl.isProgram(q.program))return;
  const limit=performance.now()+8000;
  while(!q.isReady()){
   if(!ok()||prop(art).currentProgram!==q||performance.now()>=limit)return;
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  if(!ok()||fault||!gl.getProgramParameter(q.program,gl.LINK_STATUS)||gl.getUniformLocation(q.program,NORTH_WEAR_GAIN)===null||
    prop(art).uniforms?.[NORTH_WEAR_GAIN]!==amount||!cfg.sourceUniforms.every(k=>prop(art).uniforms?.[k]===U[k]))return;
  const alive=()=>!dead&&!fault&&ok()&&materialIntact(art)&&amount.value===1&&prop(art).uniforms?.[NORTH_WEAR_GAIN]===amount&&prop(art).currentProgram===q&&r.renderLists.get(scene,0)===l;
  const ready=()=>!busy&&alive()&&l.sort===sort;
  type Row=typeof l.opaque[number];
  const draw=(body:Painter)=>{
   const pre=Object.getOwnPropertyDescriptor(l,'sort');
   if(!ready()||!pre?.configurable||!pre.writable||pre.value!==sort){body();return 'stock' as const;}
   const epoch=r.info.render.frame;
   let row:Row|undefined,restored=false,wrong=false,passes=0;
   function wrapper(this:typeof l,...args:Parameters<typeof sort>){
    Reflect.apply(sort,this,args);
    if(++passes!==1||this!==l||l.sort!==wrapper||r.info.render.frame!==epoch+1||!alive()){wrong=true;return;}
    const q=l.opaque.filter(a=>a.object===mesh);
    if(!q.length)return; // natural culling cannot cause a second draw
    const x=q[0],md=Object.getOwnPropertyDescriptor(x,'material');
    if(q.length!==1||x.geometry!==g||x.material!==stock||x.group!==null||!md?.writable||
       l.transparent.some(a=>a.object===mesh)||l.transmissive.some(a=>a.object===mesh)){wrong=true;return;}
    row=x;x.material=art;
   }
   if(!Reflect.defineProperty(l,'sort',{...pre,value:wrapper})){body();return 'stock' as const;}
   busy=true;
   try{body();}
   finally{
    if(row?.material===art&&row.object===mesh)row.material=stock;
    else if(row&&row.material!==stock)wrong=true;
    if(l.sort===wrapper)restored=Reflect.defineProperty(l,'sort',pre);
    busy=false;if(dead)art.dispose();
   }
   if(wrong||!restored||passes!==1||r.info.render.frame!==epoch+1||!alive())return 'stock' as const;
   return row?'authored' as const:'not-visible' as const;
  };
  live=true;return {ready,paint:draw,dispose};
 }finally{if(!live)dispose();}
}
