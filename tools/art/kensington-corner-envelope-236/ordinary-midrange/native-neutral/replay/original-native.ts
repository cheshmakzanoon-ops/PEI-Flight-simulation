import {BufferGeometry,Mesh,ShaderMaterial,type Camera,type Scene,type WebGLRenderer} from 'three';
import fixture from './COHORT.json' with {type:'json'};
const expected=[
 '5525932130cc7d2aa34bf5b58f83fb48b956fad3f60c6f617b39ca96e857875d',
 '3f9e34cf6b5792411a4e7452dc984a1870239cf5e75ed07b775ef2bd25745c92',
] as const;
const names=['position','normal','uv','color','topFlag','facadeStyle'] as const;
const hash=async(s:Uint8Array<ArrayBuffer>)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',s))].map(v=>v.toString(16).padStart(2,'0')).join('');
const enc=new TextEncoder();
type MeshRef=Readonly<{owner:Mesh<BufferGeometry,ShaderMaterial>;stockMaterial:ShaderMaterial;current:()=>boolean}>;
/** Observe a single stock AEB draw. A material used by a foreign mesh,
 * multiple submissions, element aliases, geometry version race and any
 * unmatched native shader or attribute all fail independently. */
export function checkOriginalMidDraw(r:WebGLRenderer,s:Scene,c:Camera,o:MeshRef,paint:()=>void){
 const g=r.getContext();if(!(g instanceof WebGL2RenderingContext)||!globalThis.crypto?.subtle||r.getRenderTarget())return;
 const call=r.renderBufferDirect,orig=g.drawArrays,node=o.owner,mat=o.stockMaterial,
   geo=node.geometry,cap=startShape(),watch:letNative={count:0};
 type letNative={count:number;program?:WebGLProgram;vao?:WebGLVertexArrayObject;source?:readonly [string,string];lanes?:Uint8Array<ArrayBuffer>[]};
 function startShape(){return {matrix:node.matrixWorld.clone(),arrays:names.map(k=>geo.getAttribute(k)?.array),
  refs:names.map(k=>geo.getAttribute(k)),version:mat.version,vert:mat.vertexShader,frag:mat.fragmentShader};}
 const valid=()=>r.getContext()===g&&!g.isContextLost()&&!r.getRenderTarget()&&!r.xr.isPresenting&&
  o.current()&&node.parent===s&&node.geometry===geo&&node.material===mat&&cap.matrix.equals(node.matrixWorld)&&
  mat===o.stockMaterial&&mat.version===cap.version&&mat.vertexShader===cap.vert&&mat.fragmentShader===cap.frag&&
  !geo.index&&cap.arrays.every((a,i)=>geo.getAttribute(names[i])===cap.refs[i]&&geo.getAttribute(names[i])?.array===a);
 if(!valid())return;
 const take=()=>{
  const p=g.getParameter(g.CURRENT_PROGRAM) as WebGLProgram|null,vao=g.getParameter(g.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
  if(!p||!vao||g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)||g.getParameter(g.READ_FRAMEBUFFER_BINDING)||
    g.getParameter(g.ELEMENT_ARRAY_BUFFER_BINDING)||!g.getProgramParameter(p,g.LINK_STATUS))return;
  const sh=g.getAttachedShaders(p)??[],doc=(slot:number)=>g.getShaderSource(sh.find(q=>g.getShaderParameter(q,g.SHADER_TYPE)===slot)!);
  if(sh.length!==2)return;
  const vs=doc(g.VERTEX_SHADER),fs=doc(g.FRAGMENT_SHADER);if(!vs||!fs)return;
  const before=g.getParameter(g.COPY_READ_BUFFER_BINDING) as WebGLBuffer|null;
  const captures:Uint8Array<ArrayBuffer>[]=[];
  try{
   for(const n of names){
    const w=fixture.lanes[n].width,loc=g.getAttribLocation(p,n),type=n==='facadeStyle'?g.UNSIGNED_BYTE:g.FLOAT,m=n==='facadeStyle'?1:4;
    if(loc<0||!g.getVertexAttrib(loc,g.VERTEX_ATTRIB_ARRAY_ENABLED)||g.getVertexAttrib(loc,g.VERTEX_ATTRIB_ARRAY_TYPE)!==type||
      g.getVertexAttrib(loc,g.VERTEX_ATTRIB_ARRAY_SIZE)!==w||g.getVertexAttrib(loc,g.VERTEX_ATTRIB_ARRAY_NORMALIZED)||
      g.getVertexAttribOffset(loc,g.VERTEX_ATTRIB_ARRAY_POINTER)!==0||g.getVertexAttrib(loc,g.VERTEX_ATTRIB_ARRAY_DIVISOR)!==0||
      g.getVertexAttrib(loc,g.VERTEX_ATTRIB_ARRAY_STRIDE)!==m*w)return;
    const b=g.getVertexAttrib(loc,g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;if(!b)return;
    g.bindBuffer(g.COPY_READ_BUFFER,b);
    const nbytes=fixture.count*w*m;
    if(g.getBufferParameter(g.COPY_READ_BUFFER,g.BUFFER_SIZE)!==nbytes)return;
    const raw=new Uint8Array(nbytes);g.getBufferSubData(g.COPY_READ_BUFFER,0,raw);captures.push(raw);
   }
  }finally{g.bindBuffer(g.COPY_READ_BUFFER,before);}
  watch.program=p;watch.vao=vao;watch.source=[vs,fs];watch.lanes=captures;
 };
 const draw:typeof g.drawArrays=function(mode,first,count){
  Reflect.apply(orig,g,[mode,first,count]);
  if(mode!==g.TRIANGLES||first!==0||count!==fixture.count)return;
  if(++watch.count===1)take();
 };
 const tap:typeof r.renderBufferDirect=function(C,S,G,M,O,H){
  if(C!==c||S!==s||G!==geo||M!==mat||O!==node||H!==null){Reflect.apply(call,r,[C,S,G,M,O,H]);return;}
  if(g.drawArrays!==orig)throw Error('foreign program observation active');
  g.drawArrays=draw;
  try{Reflect.apply(call,r,[C,S,G,M,O,H]);}finally{if(g.drawArrays===draw)g.drawArrays=orig;}
 };
 r.renderBufferDirect=tap;
 try{paint();}finally{if(r.renderBufferDirect===tap)r.renderBufferDirect=call;}
 if(!valid()||watch.count!==1||!watch.program||!watch.vao||!watch.source||!watch.lanes)return;
 const program=watch.program,vao=watch.vao,stage=watch.source;
 return Promise.all([hash(enc.encode(stage[0])),hash(enc.encode(stage[1])),...watch.lanes.map(hash),
  hash(enc.encode(cap.vert)),hash(enc.encode(cap.frag))]).then(h=>{
   if(!valid()||h[0]!==expected[0]||h[1]!==expected[1]||names.some((k,i)=>h[2+i]!==fixture.lanes[k].sha))return;
   return Object.freeze({program,vao,still:valid,rawShader:{vertex:h[8],fragment:h[9]},
    proof:{linked:h.slice(0,2),typedLaneHashes: h.slice(2,8),draw:[g.TRIANGLES,0,fixture.count]}});
 });
}
