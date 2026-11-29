/** Color-only proof in the exact live original render. No new geology or art. */
import * as T from 'three';
import type {Vegetation} from './vegetation.ts';
import {STOCK_LEAF_CROWN_PROGRAM as STOCK} from './stock-crown-program.ts';
import {ROOTS} from './west-original-crown-roots.ts';
import {watchWestStock,checkedOldFrames,checkedOldErrors,oldNativeIdentity} from './west-original-crown-witness.ts';
const frames:Record<string,unknown>={},errors:string[]=[];
Object.assign(window,{__westStockOptical:{frames,errors}});
const stamp=(x:number,z:number)=>[x,z].join('/');
const peers=new Map(ROOTS.map((r,i)=>[stamp(r.words[0],r.words[2]),{id:i+1,source:r}]));
const anchor='gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);';
const bottom='#include <colorspace_fragment>';
const h=async(x:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),b=>b.toString(16).padStart(2,'0')).join('');
function req(x:unknown,m:string):asserts x{if(!x)throw Error(m);}
function insert(s:string,old:string,a:string){
 req(s.split(old).length===2,'unexpected crown shader insertion boundary');return s.replace(old,a);
}
const vert='uniform highp sampler2D qaOwners;\nflat varying int qaId;\n'+insert(STOCK.vertexShader,anchor,`qaId=int(texelFetch(qaOwners,ivec2(gl_InstanceID % 2048,gl_InstanceID / 2048),0).r*255.0+0.5);
 ${anchor}`);
const frag='uniform int qaCode,qaOpposed;\nflat varying int qaId;\n'+insert(STOCK.fragmentShader,bottom,`${bottom}
 if(qaId>0&&qaCode>=0){
   int q=qaId>>(3*qaCode);
   vec3 b=qaCode==3?vec3(1.,0.,1.):vec3(float(q&1),float((q>>1)&1),float((q>>2)&1));
   gl_FragColor.rgb=qaOpposed==1?vec3(1.)-b:b;
 }`);
type Flight=Parameters<typeof watchWestStock>[6];
type StockFrame={d:number;rawHash:Promise<string>;owner:Promise<unknown>;
 view:number[];projection:number[];eye:number[];sorted:string};
export function recordWestOptical(
 draw:()=>void,r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,v:Vegetation,
 place:{x:number;z:number},f:Flight,
){
 if(errors.length)return draw();
 const old=Object.keys(checkedOldFrames).length;
 watchWestStock(draw,r,s,c,v,place,f);
 if(checkedOldErrors.length){errors.push(...checkedOldErrors);return;}
 const after=Object.keys(checkedOldFrames);
 if(after.length===old)return;
 const k=after.at(-1)!;
 const ordinary=checkedOldFrames[k] as StockFrame;
 try{
  const owner=v.stockBordenCanopyOwners(),probe=r.getContext();
  req(owner&&probe instanceof WebGL2RenderingContext&&probe.drawingBufferWidth===1080&&probe.drawingBufferHeight===700&&
   probe.getParameter(probe.SAMPLES)===4&&r.getRenderTarget()===null,'no original WebGL2 and crown material');
  const gl:WebGL2RenderingContext=probe;
  const {crown}=owner,g=crown.geometry,base=crown.material,rr=v.ordinarySceneryCrownRoster();
  const img=base.uniforms.canopy?.value as T.Texture;
  req(base.vertexShader===STOCK.vertexShader&&base.fragmentShader===STOCK.fragmentShader&&img?.isTexture&&
   base.uniformsGroups.length===0&&g.instanceCount===rr.total&&rr.total<=2048*24&&rr.stems===g.getAttribute('stem').array&&rr.shapes===g.getAttribute('shape').array,
   'wrong original material/owner state');
  const keys=new Set<number>(),uv=new Uint8Array(2048*Math.ceil(rr.total/2048));
  const physical:{id:number;slot:number;row:number[]}[]=[];
  for(let i=0;i<rr.original;i++){
   const p=3*i,q=4*i,row=[...rr.stems.slice(p,p+3),...rr.shapes.slice(q,q+4)];
   const z=peers.get(stamp(row[0],row[2]));if(!z)continue;
   req(!keys.has(z.id)&&z.source.words.every((x,j)=>Object.is(x,row[j])),'new scope or duplicate owner ID');
   keys.add(z.id);uv[i]=z.id;physical.push({id:z.id,slot:i,row});
  }
  req(keys.size===191,'original selector needs all signed claims');
  const lut=new T.DataTexture(uv,2048,uv.length/2048,T.RedFormat,T.UnsignedByteType);
  lut.internalFormat='R8';lut.colorSpace=T.NoColorSpace;lut.generateMipmaps=false;lut.minFilter=lut.magFilter=T.NearestFilter;lut.needsUpdate=true;
  // Match an identical material closure and reuse original mutable value wrappers. No other sampler mutates here.
  const mark=new T.ShaderMaterial().copy(Object.create(base,{uniforms:{value:{}}}) as T.ShaderMaterial);
  mark.uniforms={...base.uniforms,qaOwners:{value:lut},qaCode:{value:-1},qaOpposed:{value:0}};
  mark.vertexShader=vert;mark.fragmentShader=frag;
  const P=c.projectionMatrix.elements.slice(),V=c.matrixWorldInverse.elements.slice(),eye=c.position.toArray(),
    initialRows=rr.stems,initialShapes=rr.shapes,rev=rr.revision,initialTex=img.version,texSource=img.source,
    texSourceVersion=img.source.version;
  req([P,V,eye].every((a,j)=>a.every((v,i)=>v===[ordinary.projection,ordinary.view,ordinary.eye][j][i]))&&
      base.uniformsGroups.length===0&&mark.uniformsGroups.length===0&&ordinary.sorted,'native old pose/uniform group changed');
  const real=r.renderBufferDirect;
  const checked=oldNativeIdentity.get(k);
  req(checked,'true first old native buffers/VAO not recorded');
  const uploadKeys=['texStorage2D','texSubImage2D'] as const;
  const uploads=uploadKeys.map(n=>[n,Object.getOwnPropertyDescriptor(gl,n),gl[n]] as const);
  let storage=0,payload=0,uploadBound:WebGLTexture|undefined;
  const restoreUploads=()=>{for(const [n,d] of uploads)if(d)Object.defineProperty(gl,n,d);else Reflect.deleteProperty(gl,n);};
  const observer=gl as unknown as Record<typeof uploadKeys[number],(...a:unknown[])=>void>;
  try{
   for(const [n,,func] of uploads)observer[n]=(...a)=>{
    const bound=gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture|null;
    if(n==='texStorage2D'&&a[0]===gl.TEXTURE_2D&&a[1]===1&&a[2]===gl.R8&&a[3]===2048&&a[4]===uv.length/2048){
     req(bound&&storage===0,'wrong R8 allocation binding');storage++;uploadBound=bound;
    }
    if(n==='texSubImage2D'&&a[0]===gl.TEXTURE_2D&&a[1]===0&&a[2]===0&&a[3]===0&&a[4]===2048&&a[5]===uv.length/2048&&a[6]===gl.RED&&a[7]===gl.UNSIGNED_BYTE&&a[8] instanceof Uint8Array){
     req(bound===uploadBound&&storage===1&&payload===0&&a[8].length===uv.length&&a[8].every((b,i)=>b===uv[i]),'wrong actual R8 payload');
     payload++;
    }
    Reflect.apply(func,gl,a);
   };
   r.initTexture(lut);
   req(storage===1&&payload===1&&uploadBound===(r.properties.get(lut) as {__webglTexture?:WebGLTexture}).__webglTexture&&
    gl.getError()===gl.NO_ERROR,'no successful exact R8 texture store');
  }catch(e){mark.dispose();lut.dispose();throw e;}
  finally{restoreUploads();}
  const expectedQueue=ordinary.sorted;
  const realGL=gl.drawElementsInstanced,prior=Object.getOwnPropertyDescriptor(gl,'drawElementsInstanced');
  const glDrawArgs=[gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0,rr.total];
  let scoped=false,drawMode=-2,drawOpposite=0,accepted=0;let logRows:unknown[]=[];
  let nativeOld:{p:WebGLProgram;vao:WebGLVertexArrayObject;lanes:(WebGLBuffer|number)[]}|undefined;
  let nativeMark:{p:WebGLProgram;vao:WebGLVertexArrayObject}|undefined;
  const nativeTexture=(p:WebGLProgram,n:string,t:T.Texture)=>{
   const loc=gl.getUniformLocation(p,n);req(loc,'native texture uniform missing '+n);
   const i=gl.getUniform(p,loc),a=gl.getParameter(gl.ACTIVE_TEXTURE);
   req(Number.isInteger(i)&&i>=0&&i<gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),'native texture unit');
   gl.activeTexture(gl.TEXTURE0+i);
   try{
    const b=gl.getParameter(gl.TEXTURE_BINDING_2D);
    req(b&&b===(r.properties.get(t) as {__webglTexture?:WebGLTexture}).__webglTexture&&gl.isTexture(b)&&!gl.getParameter(gl.SAMPLER_BINDING),
       'native bound texture mismatch '+n);
   }finally{gl.activeTexture(a);}
  };
  const submitted=(args:number[])=>{
   req(glDrawArgs.every((x,i)=>x===args[i])&&args.length===5,'unqualified live instanced primitive');
   const p=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null,
    vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
   const fb={draw:gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null,read:gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null,
     program:!!p&&gl.isProgram(p),vao:!!vao&&gl.isVertexArray(vao)};
   req(p&&vao&&Object.values(fb).every(Boolean),'missing linked native current owner: '+JSON.stringify({mode:drawMode,...fb}));
   const count=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);
   const attrs=Array.from({length:count},(_,i)=>{
    const a=gl.getActiveAttrib(p,i);
    return a?[a.name,a.size,a.type,gl.getAttribLocation(p,a.name)] as const:undefined;
   });
   const words=attrs.filter(z=>z?.[0]==='gl_InstanceID');
   const peers=attrs.filter(z=>z?.[0]!=='gl_InstanceID');
   req(peers.length===4&&peers.every(x=>x&&x[1]===1&&x[3]>=0)&&
    new Set(peers.map(x=>x?.[0])).size===4&&['position','uv','stem','shape'].every(k=>peers.some(x=>x?.[0]===k))&&
    (drawMode===-2?words.length===0:words.length===1&&words[0]?.[1]===1&&words[0][2]===gl.INT&&words[0][3]===-1),
    'unqualified native old/marker ABI: '+JSON.stringify({mode:drawMode,attrs}));
   const index=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
   req(index&&gl.isBuffer(index),'missing exact original E');
   const lanes:(WebGLBuffer|number)[]=[index];
   for(const name of ['position','uv','stem','shape']){
    const a=g.getAttribute(name),loc=gl.getAttribLocation(p,name);
    req(loc>=0&&gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_ENABLED)&&
      gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_SIZE)===a.itemSize&&
      gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_TYPE)===gl.FLOAT&&
      !gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)&&
      gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)===(name==='stem'||name==='shape'?1:0)&&
      gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_STRIDE)===a.itemSize*4&&
      gl.getVertexAttribOffset(loc,gl.VERTEX_ATTRIB_ARRAY_POINTER)===0,'wrong native slot '+name);
    const buff=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer;
    req(buff&&gl.isBuffer(buff),'missing original VBO '+name);lanes.push(buff);
   }
   nativeTexture(p,'canopy',img);
   const text=(gl.getAttachedShaders(p)??[]).map(s=>gl.getShaderSource(s)??'');
   req(text.length===2,'no actual linked program pair');
   if(drawMode===-2){
    req(text.every(s=>!s.includes('qaId')),'non-original restore shader');
    if(nativeOld)req(nativeOld.p===p&&nativeOld.vao===vao&&lanes.every((a,i)=>a===nativeOld!.lanes[i]),'original GL bindings changed');
    else{
     req(checked.p===p&&checked.vao===vao&&lanes.every((a,i)=>a===checked.lanes[i]),'changed from actual first old native buffers');
     nativeOld={p,vao,lanes};
    }
   }else{
    req(nativeOld&&nativeOld.p!==p&&nativeOld.vao!==vao&&lanes.every((a,i)=>a===nativeOld!.lanes[i])&&
     text.some(s=>s.includes('texelFetch(qaOwners'))&&text.some(s=>s.includes('qaOpposed==1')),
     'nonidentical stock geometry or unlinked exact mark');
    nativeTexture(p,'qaOwners',lut);
    const c0=gl.getUniformLocation(p,'qaCode'),c1=gl.getUniformLocation(p,'qaOpposed');
    req(c0&&c1&&gl.getUniform(p,c0)===drawMode&&gl.getUniform(p,c1)===drawOpposite,'native role values changed');
    if(nativeMark)req(nativeMark.p===p&&nativeMark.vao===vao,'marker GL bindings changed');
    else nativeMark={p,vao};
   }
   req(gl.getError()===gl.NO_ERROR,'native reading failed');
   logRows.push({args,attrs,mode:drawMode,opposition:drawOpposite,which:drawMode===-2?'old':'marked',keptNativeBuffers:true,atlas:true,exactNativeOwnerLut:drawMode!==-2&&payload===1});
  };
  const arms:Record<string,unknown>={};
  try{
   gl.drawElementsInstanced=function(...args){
    if(scoped)submitted(args);
    Reflect.apply(realGL,gl,args);
    if(scoped){req(gl.getError()===gl.NO_ERROR,'selected real submit failed');accepted++;}
   };
   for(const [n,code,opposite] of [['nativeOld',-2,0],['neutral',-1,0],['unionA',3,0],['unionB',3,1],
    ['i0A',0,0],['i0B',0,1],['i1A',1,0],['i1B',1,1],['i2A',2,0],['i2B',2,1],['restore',-2,0]] as const){
    const queue:unknown[]= [];
    let seen=0;drawMode=code;drawOpposite=opposite;accepted=0;logRows=[];
    mark.uniforms.qaCode.value=code;mark.uniforms.qaOpposed.value=opposite;mark.uniformsNeedUpdate=true;
    r.renderBufferDirect=function(...a){
      const [cam,sc,geo,mat,obj,group]=a;
      req(cam===c&&sc===s&&r.getRenderTarget()===null,'draw escaped original renderer');
      queue.push([obj.id,geo.id,mat.uuid,group?.materialIndex??-1]);
      if(obj===crown){
        req(++seen===1&&geo===g&&mat===base&&group===null,'wrong sorted leaf owner');
        if(code!==-2)a[3]=mark;
        scoped=true;try{return Reflect.apply(real,r,a);}finally{scoped=false;}
      }
      return Reflect.apply(real,r,a);
    };
    try{draw();}finally{r.renderBufferDirect=real;}
    const layout=JSON.stringify(queue);
    const q=v.ordinarySceneryCrownRoster();
    req(seen===1&&accepted===1&&logRows.length===1&&layout===expectedQueue&&q.stems===initialRows&&q.shapes===initialShapes&&q.revision===rev&&
      q.original===rr.original&&q.total===rr.total&&img.version===initialTex&&base.uniforms.canopy.value===img&&img.source===texSource&&texSource.version===texSourceVersion&&
      P.every((a,i)=>a===c.projectionMatrix.elements[i])&&V.every((a,i)=>a===c.matrixWorldInverse.elements[i])&&
      gl.getError()===gl.NO_ERROR,'source, camera or peer queue changed');
    const rgba=new Uint8Array(1080*700*4);gl.readPixels(0,0,1080,700,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    req(gl.getError()===gl.NO_ERROR,'native role readback failed');
    arms[n]={data:r.domElement.toDataURL('image/png'),hash:h(rgba),stats:[r.info.render.calls,r.info.render.triangles],nativeFirst:logRows[0]};
   }
   frames[k]={ordinary,arms,P,V,eye,physical,queue:expectedQueue,
    exactLocalOwnerLutSHA256:h(uv),rows:rr.original,cardPositions:Array.from(g.getAttribute("position").array),cardIndices:Array.from(g.index!.array),pairedSource:[vert,frag].map(z=>h(new TextEncoder().encode(z)))};
  }catch(e){
    r.renderBufferDirect=real;scoped=false;
    if(prior)Object.defineProperty(gl,'drawElementsInstanced',prior);else Reflect.deleteProperty(gl,'drawElementsInstanced');
    draw();throw e;
  }finally{
   r.renderBufferDirect=real;
   if(prior)Object.defineProperty(gl,'drawElementsInstanced',prior);else Reflect.deleteProperty(gl,'drawElementsInstanced');
   mark.dispose();lut.dispose();
  }
 }catch(e){errors.push(String(e));}
}
