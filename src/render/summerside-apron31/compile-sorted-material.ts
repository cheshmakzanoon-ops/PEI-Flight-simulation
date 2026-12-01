import {BufferAttribute,BufferGeometry,Mesh,Object3D,REVISION,ShaderMaterial,Vector3} from 'three';
import type {PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import {forkLiveShaderUniforms} from './live-shader-uniforms.ts';
import {lendSortedParkingMaterial, type SortLoan} from './sorted-material.ts';
import {PARK31} from './source-pin.ts';
type Fields=keyof typeof PARK31.fields;
type T={vertexShader:string;fragmentShader:string};
type Source={mesh:Mesh;current:()=>boolean};
type Compile=Readonly<{
 r:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;source:Source;
 permit:()=>boolean;signal:AbortSignal;draft:(vertex:string,fragment:string)=>T|undefined;
}>;
type Linked={program:WebGLProgram;isReady:()=>boolean};
const same=(a:ArrayLike<unknown>,b:ArrayLike<unknown>)=>a.length===b.length&&Array.from(a).every((x,i)=>x===b[i]);
const yes=(g:()=>boolean)=>{try{return g()===true;}catch{return false;}};
const link=(r:WebGLRenderer,m:ShaderMaterial)=>(r.properties.get(m)as {currentProgram?:Linked}).currentProgram;
const hex=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),
 n=>n.toString(16).padStart(2,'0')).join('');
const own=(g:BufferGeometry)=>g.index===null&&!g.getIndirect()&&g.groups.length===0&&Object.keys(g.morphAttributes).length===0&&
 g.drawRange.start===0&&g.drawRange.count===Infinity;
const fieldNames=Object.keys(PARK31.fields)as Fields[];
/** Prepare the source-identical parking geometry with a distinct prelinked
 * shader. Static CPU word hashes and current version/parent guards are required;
 * current viewport/mode belongs to the caller's guard. No new attributes/VBO. */
export async function prepareK31(x:Compile){
 const {r,scene,camera,source,signal}=x,mesh=source.mesh,geometry=mesh.geometry,stock=mesh.material,gl=r.getContext();
 if(REVISION!=='187'||!(stock instanceof ShaderMaterial)||!(geometry instanceof BufferGeometry)||
    !(gl instanceof WebGL2RenderingContext)||!globalThis.crypto?.subtle||!own(geometry)||!geometry.boundingSphere)return;
 const group=mesh.parent,geomSphere=geometry.boundingSphere,stockVersion=stock.version,environ=scene.environment;
 const currentRaster=()=>r.getRenderTarget()===null&&r.sortObjects&&!r.xr.enabled&&!r.shadowMap.enabled&&!scene.overrideMaterial&&
   gl.getParameter(gl.SAMPLES)===4&&gl.getParameter(gl.ALPHA_BITS)===8&&gl.getParameter(gl.DEPTH_BITS)===24&&
   gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null;
 if(!group||group.name!==PARK31.group||mesh.name!==PARK31.name||group.parent!==scene)return;
 const uniforms=stock.uniforms,alt=uniforms.parkAltitude,light=uniforms.parkSun,vs=stock.vertexShader,fs=stock.fragmentShader;
 if(!same(Object.keys(uniforms).sort(),['parkAltitude','parkSun'])||!alt||!(light?.value instanceof Vector3)||
    !stock.visible||stock.transparent||!stock.depthTest||!stock.depthWrite||!stock.alphaToCoverage)return;
 const original=link(r,stock),geometryKeys=Object.keys(geometry.attributes).sort(),order=mesh.renderOrder;
 if(!original?.isReady()||!gl.isProgram(original.program)||!same(geometryKeys,[...fieldNames].sort()))return;
 const attribute=fieldNames.flatMap(k=>{
  const size=PARK31.fields[k],a=geometry.getAttribute(k);
  if(!(a instanceof BufferAttribute)||!(a.array instanceof Float32Array)||a.itemSize!==size||a.normalized||
     a.count!==PARK31.rows||a.array.byteLength!==4*size*PARK31.rows)return [];
  return [{k,a,size,buffer:a.array,version:a.version,bytes:new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength)}];
 });
 if(attribute.length!==3)return;
 const sphere=[...geomSphere.center.toArray(),geomSphere.radius];
 const still=()=>!signal.aborted&&yes(x.permit)&&yes(source.current)&&r.getContext()===gl&&!gl.isContextLost()&&currentRaster()&&
   scene.environment===environ&&mesh.parent===group&&group.parent===scene&&group.visible&&mesh.visible&&mesh.layers.test(camera.layers)&&
   mesh.geometry===geometry&&mesh.material===stock&&mesh.renderOrder===order&&mesh.onBeforeRender===Object3D.prototype.onBeforeRender&&
   mesh.onAfterRender===Object3D.prototype.onAfterRender&&same(mesh.matrixWorld.elements.map(Math.fround),PARK31.M)&&
   !!geometry.boundingSphere&&same([...geometry.boundingSphere.center.toArray(),geometry.boundingSphere.radius],sphere)&&
   own(geometry)&&Object.keys(geometry.attributes).length===3&&
   attribute.every(a=>geometry.getAttribute(a.k)===a.a&&a.a.array===a.buffer&&a.a.version===a.version)&&
   stock.uniforms===uniforms&&uniforms.parkAltitude===alt&&uniforms.parkSun===light&&
   stock.vertexShader===vs&&stock.fragmentShader===fs&&stock.version===stockVersion&&link(r,stock)===original;
 if(!still())return;
 const [signed,...banks]=await Promise.all([hex(new TextEncoder().encode(vs+'\0'+fs)),
  ...attribute.map(async(a)=>{
   const bytes=new Uint8Array(a.bytes); // once, before CPU proof
   const [s,t]=PARK31.range.map(n=>n*a.size*4);
   return [await hex(bytes),await hex(bytes.subarray(s,t))]as const;
  })]);
 if(signed!==PARK31.shader||!still()||!attribute.every((a,i)=>
  banks[i][0]===PARK31.banks[a.k]&&banks[i][1]===PARK31.banks[('31_'+a.k)as keyof typeof PARK31.banks]))return;
 const authored=x.draft(vs,fs);
 if(!authored||!authored.vertexShader.includes('gl_VertexID')||!authored.fragmentShader.includes(PARK31.gain))return;
 const gain={value:0},art=forkLiveShaderUniforms(stock,{[PARK31.gain]:gain});
 art.vertexShader=authored.vertexShader;art.fragmentShader=authored.fragmentShader;
 art.customProgramCacheKey=()=>stock.customProgramCacheKey()+'|summerside-apron31-matte-v2';
 art.name='Summerside mapped asphalt /31';
 let ready=false,dead=false,busy=false;
 try{
  const draft=new Mesh(geometry,art),staged=r.compile(draft,camera,scene),bind=link(r,art);
  if(staged.size!==1||!staged.has(art)||!bind||!gl.isProgram(bind.program))return;
  for(let i=0;!bind.isReady();i++){
   if(i>=160||!still()||link(r,art)!==bind)return;
   await new Promise(resolve=>setTimeout(resolve,18));
  }
  if(!still()||gl.getProgramParameter(bind.program,gl.LINK_STATUS)!==true||
    gl.getUniformLocation(bind.program,PARK31.gain)===null)return;
  const safe=()=>!dead&&still()&&link(r,art)===bind&&gl.isProgram(bind.program);
  const live=()=>!busy&&gain.value===0&&yes(safe);
  const paint=(body:()=>void,strength=1):SortLoan=>{
   if(!live()||!Number.isFinite(strength)||strength<=0||strength>1){body();return 'original';}
   busy=true;gain.value=strength;art.uniformsNeedUpdate=true;
   try{return lendSortedParkingMaterial(r,scene,camera,{mesh:mesh as Mesh<BufferGeometry,ShaderMaterial>,
      geometry,original:stock,detail:art},safe,body);}
   finally{gain.value=0;art.uniformsNeedUpdate=true;busy=false;if(dead)art.dispose();}
  };
  ready=true;
  return {live,paint,dispose(){if(!dead){dead=true;if(!busy)art.dispose();}},stock,art,geometry,mesh};
 }finally{if(!ready)art.dispose();}
}
