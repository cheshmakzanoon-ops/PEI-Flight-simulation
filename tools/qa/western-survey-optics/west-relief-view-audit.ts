import * as T from 'three';

/** Detached tool only. Temporarily compares a single naturally admitted
 * mesh against the exact base geometry that its own live World retained. */
type Seat={fine?:T.Mesh;coarse:T.Mesh;local:T.Material;lod:number;
 relief?:{base:T.BufferGeometry;mesh:{geometry:T.BufferGeometry;relief:{refinedCells:number}}}};
export function compareWestRelief(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,w:unknown){
 const world=w as {byId:Map<string,Seat>;adaptiveState?:{active:string[];refined:number};groundVersion:number};
 const tile=world.byId.get('7-8'), g=tile?.fine,q=tile?.relief;
 const diag=world.adaptiveState,epoch=world.groundVersion;
 if(!tile||!q||!g||!diag||diag.active.join(',')!=='7-8,7-9'||diag.refined!==91||
    tile.lod!==112||tile.coarse.visible||!g.visible||g.parent!==s||g.material!==tile.local||
    g.geometry!==q.mesh.geometry||q.mesh.relief.refinedCells!==51||
    g.userData.localGrade||g.userData.coastalSurvey||g.userData.coastalRefinement||r.getRenderTarget()!==null){
   throw Error('cannot prove the ordinary signed Western Prince native owner');
 }
 const gl=r.getContext();
 if(!(gl instanceof WebGL2RenderingContext)||gl.isContextLost()||gl.getParameter(gl.SAMPLES)!==4||gl.drawingBufferWidth!==1080||
    gl.drawingBufferHeight!==700||r.getPixelRatio()!==1)throw Error('wrong native output');
 const read=(buffer:ArrayBufferView)=>new Uint8Array(buffer.buffer,buffer.byteOffset,buffer.byteLength);
 const mark=(b:Uint8Array)=>{let raw='';for(let i=0;i<b.length;i+=4096)raw+=String.fromCharCode(...b.subarray(i,i+4096));return btoa(raw);};
 const lane=(z:T.BufferGeometry)=>{
    const p=z.getAttribute('position'), uv=z.getAttribute('uv'),i=z.index;
    if(!(p.array instanceof Float32Array)||!(uv.array instanceof Float32Array)||
       !(i?.array instanceof Uint16Array)||p.itemSize!==3||uv.itemSize!==2||p.count!==uv.count||i.count%3||
       z.groups.length||z.drawRange.start!==0||z.drawRange.count!==Infinity)throw Error('unexpected physical terrain lanes');
    return {p:read(p.array),uv:read(uv.array),i:read(i.array),tri:i.count/3,vertices:p.count};
 };
 const old=lane(q.base),measured=lane(q.mesh.geometry);
 if(old.vertices!==12769||measured.vertices!==14098||old.tri!==25088||measured.tri-old.tri!==1806||
    !old.p.every((x,i)=>measured.p[i]===x)||!old.uv.every((x,i)=>measured.uv[i]===x)){
   throw Error('native owner does not equal the expected original-prolongation geometry');
 }
 const baseline={
  camera:c.matrixWorldInverse.elements.slice(),projection:c.projectionMatrix.elements.slice(),
  model:g.matrixWorld.elements.slice(),epoch,
 };
 const out=()=>{
  if(gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||
     !baseline.camera.every((x,i)=>c.matrixWorldInverse.elements[i]===x)||
     !baseline.projection.every((x,i)=>c.projectionMatrix.elements[i]===x)||
     !baseline.model.every((x,i)=>g.matrixWorld.elements[i]===x)||world.groundVersion!==epoch)
    throw Error('comparison changed its world/camera/framebuffer');
  const a=new Uint8Array(1080*700*4);
  gl.readPixels(0,0,1080,700,gl.RGBA,gl.UNSIGNED_BYTE,a);
  if(gl.getError()!==gl.NO_ERROR)throw Error('unproven native readback');
  return {data:r.domElement.toDataURL('image/png'),
   hash:crypto.subtle.digest('SHA-256',a).then(x=>Array.from(new Uint8Array(x),v=>v.toString(16).padStart(2,'0')).join('')),
   stats:[r.info.render.calls,r.info.render.triangles]};
 };
 const ordinary=out();
 const savedBefore=g.onBeforeRender,savedAfter=g.onAfterRender;
 const keys=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'] as const;
 type Key=typeof keys[number];type Draw=(...args:number[])=>void;
 const table=gl as unknown as Record<Key,Draw>;
 let rows:{key:Key,args:number[],program:number,vao:number,selected:boolean}[]=[];
 let current:T.BufferGeometry|undefined;
 let expected:typeof old|undefined;
 let entering=0,leaving=0,owned=0;
 const ids=new WeakMap<object,number>();let idSeq=0;
 const id=(v:object|null)=>{
   if(!v)throw Error('missing actual native program/VAO');
   let n=ids.get(v);if(!n){n=++idSeq;ids.set(v,n);}return n;
 };
 const laneExact=(target:GLenum,v:Uint8Array)=>{
   if(gl.getBufferParameter(target,gl.BUFFER_SIZE)!==v.byteLength)throw Error('wrong actual GL byte length');
   const bytes=new Uint8Array(v.byteLength);gl.getBufferSubData(target,0,bytes);
   if(!bytes.every((x,i)=>v[i]===x))throw Error('actual GL terrain bytes differ from authoritative preimage');
 };
 const exactDraw=(key:Key,args:number[],program:WebGLProgram)=>{
   const q=expected;if(!q||key!=='drawElements'||args.join(',')!==[gl.TRIANGLES,q.tri*3,gl.UNSIGNED_SHORT,0].join(',')||
    gl.getProgramParameter(program,gl.ACTIVE_ATTRIBUTES)!==2||
    gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||
    !gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING))throw Error('wrong ordinary native GL terrain ABI');
   const linked=gl.getAttachedShaders(program);
   if(!linked||linked.length!==2||linked.some(a=>/^\s*#define\s+SURVEY_LIGHT(?:\s|$)/m.test(gl.getShaderSource(a)??'')))
     throw Error('foreign selected SURVEY_LIGHT program');
   laneExact(gl.ELEMENT_ARRAY_BUFFER,q.i);
   const saved=gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
   try{
    for(const [n,size,v] of [['position',3,q.p],['uv',2,q.uv]] as const){
      const loc=gl.getAttribLocation(program,n);
      if(loc<0||!gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_ENABLED)||
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_SIZE)!==size||
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_TYPE)!==gl.FLOAT||
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)||
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_STRIDE)!==size*4||
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)!==0||
         gl.getVertexAttribOffset(loc,gl.VERTEX_ATTRIB_ARRAY_POINTER)!==0)throw Error('wrong selected VAO attribute layout');
      const ptr=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
      if(!ptr||!gl.isBuffer(ptr))throw Error('missing selected native attribute buffer');
      gl.bindBuffer(gl.ARRAY_BUFFER,ptr);laneExact(gl.ARRAY_BUFFER,v);
    }
   }finally{gl.bindBuffer(gl.ARRAY_BUFFER,saved);}
   if(gl.getError()!==gl.NO_ERROR)throw Error('native compare readback failed');
 };
 const props=keys.map(k=>[k,Object.getOwnPropertyDescriptor(gl,k),table[k]] as const);
 const restoration=()=>{
   for(const [key,prior] of props)if(prior)Object.defineProperty(gl,key,prior);else Reflect.deleteProperty(gl,key);
   g.onBeforeRender=savedBefore;g.onAfterRender=savedAfter;expected=undefined;current=undefined;
 };
 const isolated=(geom:T.BufferGeometry,lanes:typeof old)=>{
   rows=[];entering=0;leaving=0;owned=0;expected=lanes;
   g.onBeforeRender=function(...args){
     Reflect.apply(savedBefore,this,args);
     if(args[0]!==r||args[1]!==s||args[2]!==c||args[3]!==geom||args[4]!==tile.local||current)
       throw Error('wrong sorted native terrain entry');
     entering++;current=geom;
   };
   g.onAfterRender=function(...args){
     Reflect.apply(savedAfter,this,args);
     if(args[0]!==r||args[1]!==s||args[2]!==c||args[3]!==geom||args[4]!==tile.local||current!==geom)
       throw Error('wrong sorted native terrain exit');
     leaving++;current=undefined;
   };
   g.geometry=geom;r.render(s,c);
   if(entering!==1||leaving!==1||owned!==1||current||rows.length!==r.info.render.calls)
     throw Error('ordinary scene native tuples did not close');
   return {shot:out(),rows};
 };
 try{
  for(const [key,,original] of props)table[key]=function(...args){
   const program=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null;
   const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
   const selected=!!current;
   if(selected){
     if(!program||current!==g.geometry||owned!==0)throw Error('wrong physical terrain draw');
     exactDraw(key,args,program);
   }
   Reflect.apply(original,gl,args);
   if(selected){if(gl.getError()!==gl.NO_ERROR)throw Error('real terrain driver call failed');owned++;}
   rows.push({key,args,program:id(program),vao:id(vao),selected});
  };
  const activeCheck=isolated(q.mesh.geometry,measured),oldCheck=isolated(q.base,old),
    restoredCheck=isolated(q.mesh.geometry,measured);
  const {shot:stock}=oldCheck,{shot:restored}=restoredCheck,{shot:repeat}=activeCheck;
  const selected=(a:typeof rows)=>a.findIndex(x=>x.selected);
  const spot=selected(activeCheck.rows),rx=selected(oldCheck.rows);
  if(spot<0||spot!==rx||activeCheck.rows[spot].program!==oldCheck.rows[spot].program||
     activeCheck.rows[spot].vao===oldCheck.rows[spot].vao||
     JSON.stringify(activeCheck.rows)!==JSON.stringify(restoredCheck.rows)||
     JSON.stringify(activeCheck.rows.filter(x=>!x.selected))!==JSON.stringify(oldCheck.rows.filter(x=>!x.selected))||
     stock.stats[0]!==ordinary.stats[0]||ordinary.stats[1]-stock.stats[1]!==1806||
     ordinary.stats.some((n,i)=>restored.stats[i]!==n||repeat.stats[i]!==n))throw Error('unrelated scene renderer submissions changed');
  const pack=(x:typeof old)=>({p:mark(x.p),uv:mark(x.uv),i:mark(x.i),tri:x.tri,vertices:x.vertices});
  return {ordinary,stock,repeat,restored,geometry:{old:pack(old),measured:pack(measured)},baseline,diag,
   actualDraw:{spot,peers:activeCheck.rows.length-1,active:activeCheck.rows[spot],old:oldCheck.rows[spot],
    activeAll:activeCheck.rows,oldAll:oldCheck.rows,restoredAll:restoredCheck.rows,
    sourceAndGPUExactLanes:['position:f32x3','uv:f32x2','index:u16'],surveyLight:false}};
 }finally{
  const requiresRepair=g.geometry!==q.mesh.geometry;
  g.geometry=q.mesh.geometry;restoration();
  if(requiresRepair)r.render(s,c);
 }
}
