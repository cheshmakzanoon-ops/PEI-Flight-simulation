/** Temporary original-output witness. Never changes actual Hall materials or shape in play. */
import * as T from 'three';
import {project} from '../sim/geo.ts';
import {watchSourisCivic,stockFrames,stockErrors,actualFirst} from './qa-souris-civic-stock.ts';
const frames:Record<string,unknown>={},errors:string[]=[];
export const oldRoleRGBA=new Map<string,Record<string,Uint8Array<ArrayBuffer>>>();
Object.assign(window,{__sourisFrontOptical:{frames,errors}});
const hash=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
const only=(a:string,k:string,v:string)=>{
  if(a.split(k).length!==2)throw Error('not the assumed original shading boundary');return a.replace(k,v);
};
export function watchSourisCivicFront(...[draw,r,s,c,buildings,f]:Parameters<typeof watchSourisCivic>){
 if(errors.length)return draw();
 const previous=Object.keys(stockFrames).length;
 watchSourisCivic(draw,r,s,c,buildings,f);
 if(stockErrors.length){errors.push(...stockErrors);return;}
 const keys=Object.keys(stockFrames);
 if(keys.length===previous)return;
 const k=keys.at(-1)!;
 const snap=stockFrames[k] as {d:number;P:number[];V:number[];eye:number[];existingMask:string;native:Promise<unknown>;originalFrameHash:Promise<string>;originalPNG:string;drawCount:number;triangleCount:number;world:number[]};
 const sealed=actualFirst.get(k);
 type Owner=T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
 const o=(buildings as {meshes:Map<string,Owner>}|undefined)?.meshes.get('q130331');
 const a=r.getContext();
 if(!sealed||!o||!(a instanceof WebGL2RenderingContext)||!o.geometry.index){errors.push('missing first authentic indexed witness');return;}
 const gl:WebGL2RenderingContext=a,g=o.geometry,stock=o.material,idx=g.index;
 let mark:undefined|T.ShaderMaterial;
 const cur=r.renderBufferDirect,native=gl.drawElements,desc=Object.getOwnPropertyDescriptor(gl,'drawElements');
 const park=()=>{r.renderBufferDirect=cur;if(desc)Object.defineProperty(gl,'drawElements',desc);else Reflect.deleteProperty(gl,'drawElements');};
 try{
  if(stock.uniformsGroups.length||stock.transparent||!stock.depthTest||!stock.depthWrite||
   g.getAttribute('topFlag').getX(4890)!==0||g.getAttribute('topFlag').getX(4895)!==0)
    throw Error('no exact opaque original Hall wall or empty UBO');
  const P=g.getAttribute('position'),points=Array.from({length:6},(_,i)=>[P.getX(4890+i),P.getY(4890+i),P.getZ(4890+i)]);
  const frontWorld=points.map(([x,y,z])=>new T.Vector3(x,y,z).applyMatrix4(o.matrixWorld).toArray());
  const registered=[[-62.254983,46.355096],[-62.255096,46.355119]];
  // Compare local outward face roles strictly: exact signed source XZ at both endpoints.
  const control=new Set(registered.map(([lon,lat])=>{const q=project(lon,lat);
    return [Math.fround(q.x-o.position.x),Math.fround(q.z-o.position.z)].join('/');}));
  if(points.some(([x,,z])=>!control.has([x,z].join('/')))||
     new Set(points.map(([x,,z])=>[x,z].join('/'))).size!==2)throw Error('wrong Main Street wall XZ');
  const originSource=stock.vertexShader,originFragment=stock.fragmentShader;
  const v='flat varying int qaCivic;\n'+only(originSource,'gl_Position=projectionMatrix*viewMatrix*p;',
   'qaCivic=(gl_VertexID>=4890 && gl_VertexID<4896)?1:0;gl_Position=projectionMatrix*viewMatrix*p;');
  const q='flat varying int qaCivic;\nuniform int qaFrontMode;\n'+only(originFragment,'#include <colorspace_fragment>',
   '#include <colorspace_fragment>\n if(qaCivic==1 && qaFrontMode>=0){gl_FragColor.rgb=qaFrontMode==0?vec3(1.,0.,1.):vec3(0.,1.,0.); }');
  mark=new T.ShaderMaterial().copy(Object.create(stock,{uniforms:{value:{}}}) as T.ShaderMaterial);
  mark.vertexShader=v;mark.fragmentShader=q;mark.uniforms={...stock.uniforms,qaFrontMode:{value:-1}};
  const geometry=o.matrixWorld.elements.slice(),frameset:Record<string,unknown>={},rgba:Record<string,Uint8Array<ArrayBuffer>>={};
  if(!snap.world.every((x,i)=>x===geometry[i]))throw Error('original E/P matrix changed');
  let inside=false,mode=-2,n=0,liveMark:undefined|[WebGLProgram,WebGLVertexArrayObject],stamp:unknown;
  gl.drawElements=(...w)=>{
   if(inside){
    const ctx=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram,vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject;
    if(n!==0||w.join()!=='4,34203,5123,0'||!gl.isProgram(ctx)||!gl.isVertexArray(vao)||
     gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null)
       throw Error('noncanonical current Hall draw');
    if(mode===-2){if(ctx!==sealed.program||vao!==sealed.vao)throw Error('foreign true original Hall restore');}
    else{
     if(ctx===sealed.program||vao===sealed.vao)throw Error('no native diagnostic role link');
     if(liveMark&&(ctx!==liveMark[0]||vao!==liveMark[1]))throw Error('diagnostic program/VAO not stable');
     liveMark=[ctx,vao];
     const txt=(gl.getAttachedShaders(ctx)??[]).map(a=>gl.getShaderSource(a)??'');
     const u=gl.getUniformLocation(ctx,'qaFrontMode');
     if(txt.length!==2||!txt.some(x=>x.includes('gl_VertexID>=4890'))||!txt.some(x=>x.includes('qaFrontMode==0'))||
      !u||gl.getUniform(ctx,u)!==mode)throw Error('not the actual local diagnostic program/mode');
    }
    const used=new Set<string>();
    if(gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)!==sealed.lanes.get('index'))throw Error('existing protected Crockett mask changed');
    for(let i=0;i<gl.getProgramParameter(ctx,gl.ACTIVE_ATTRIBUTES);i++){
     const a=gl.getActiveAttrib(ctx,i);if(!a)throw Error('unknown native program attribute');
     const at=gl.getAttribLocation(ctx,a.name);
     if(at<0){if(mode===-2||a.name!=='gl_VertexID'||a.size!==1||a.type!==gl.INT||at!==-1)throw Error('unknown extra Hall shader lane');continue;}
     if(!gl.getVertexAttrib(at,gl.VERTEX_ATTRIB_ARRAY_ENABLED)||
      gl.getVertexAttrib(at,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)!==sealed.lanes.get(a.name))
       throw Error('current retained Hall buffer differs '+a.name);
     used.add(a.name);
    }
    if(used.size!==sealed.lanes.size-1)throw Error('native shader original slots missing');
    stamp={w,mode,names:[...used].sort(),sameOriginalGpuBuffers:true};
   }
   const z=Reflect.apply(native,gl,w);
   if(inside){if(gl.getError()!==gl.NO_ERROR)throw Error('exact Hall driver submit failed');n++;}
   return z;
  };
  for(const [name,id] of [['neutral',-1],['frontA',0],['frontB',1],['restore',-2]] as const){
   const queue:unknown[]=[];let visits=0;mode=id;n=0;stamp=undefined;
   mark.uniforms.qaFrontMode.value=id;mark.uniformsNeedUpdate=true;
   r.renderBufferDirect=(...a)=>{
    queue.push([a[4].id,a[2].id,a[3].uuid,a[5]?.materialIndex??-1]);
    if(a[4]!==o)return Reflect.apply(cur,r,a);
    if(++visits!==1||a[0]!==c||a[1]!==s||a[2]!==g||a[3]!==stock||a[5])throw Error('intervening other Hall owner');
    if(mode!==-2)a[3]=mark!;
    inside=true;try{return Reflect.apply(cur,r,a);}finally{inside=false;}
   };
   try{draw();}finally{r.renderBufferDirect=cur;}
   if(n!==1||visits!==1||JSON.stringify(queue)!==sealed.queue||o.geometry!==g||g.index!==idx||o.material!==stock||
    snap.P.some((x,i)=>x!==c.projectionMatrix.elements[i])||snap.V.some((x,i)=>x!==c.matrixWorldInverse.elements[i])||
    geometry.some((x,i)=>x!==o.matrixWorld.elements[i])||snap.drawCount!==r.info.render.calls||snap.triangleCount!==r.info.render.triangles)
     throw Error('stock, peer order or camera changed');
   const raw=new Uint8Array(1080*700*4);gl.readPixels(0,0,1080,700,gl.RGBA,gl.UNSIGNED_BYTE,raw);
   rgba[name]=raw;frameset[name]={sha:hash(raw),png:r.domElement.toDataURL('image/png'),actual:stamp};
  }
  oldRoleRGBA.set(k,rgba);
  frames[k]={old:snap,frontWorld,arms:frameset,ranges:[4890,4896]};
 }catch(e){park();draw();errors.push(String(e));}
 finally{park();mark?.dispose();}
}
