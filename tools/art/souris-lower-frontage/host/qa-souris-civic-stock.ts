/** Temporary local actor pin: never replaces a draw or any native lane. */
import * as T from 'three';
import {project} from '../sim/geo.ts';
export const stockFrames:Record<string,unknown>={},stockErrors:string[]=[];
const frames=stockFrames,errors=stockErrors;
export const untouchedRGBA=new Map<string,Uint8Array<ArrayBuffer>>();
export const actualFirst=new Map<string,{program:WebGLProgram;vao:WebGLVertexArrayObject;lanes:Map<string,WebGLBuffer>;queue:string}>();
let clicked=false,previous:{d:number;time:number}|undefined;
window.addEventListener('click',e=>{if(e.isTrusted&&e.target instanceof Element&&e.target.closest('button#start'))clicked=true;},true);
Object.assign(window,{__sourisCivicStock:{frames,errors}});
const signed=[
 [-62.255043,46.355242],[-62.255009,46.355235],[-62.255015,46.355222],
 [-62.254936,46.355206],[-62.254983,46.355096],[-62.255096,46.355119]
].map(([lon,lat])=>project(lon,lat));
const digest=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
function req(a:unknown,b:string):asserts a{if(!a)throw Error(b);}
export function watchSourisCivic(draw:()=>void,r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,buildings:unknown,
 f:{x:number;z:number;y:number;time:number;status:string}){
 if(errors.length)return draw();
 const start=project(-62.2537,46.3491),d=Math.hypot(f.x-start.x,f.z-start.z);
 const prior=previous;
 if(f.time<=(prior?.time??-1))return draw();
 previous={d,time:f.time};
 const cut=[520,534].find(x=>!Object.hasOwn(frames,x)&&d>=x);
 if(!cut)return draw();
 let acted=false;
 try{
  req(clicked&&!!prior&&prior.d<cut&&prior.time<f.time&&f.status==='flying'&&d<cut+8,'unaltered flight aperture was missed');
  type Owner=T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  const o=(buildings as {meshes:Map<string,Owner>}|undefined)?.meshes.get('q130331');
  const a=r.getContext();req(o&&a instanceof WebGL2RenderingContext&&r.getRenderTarget()===null&&a.getParameter(a.SAMPLES)===4&&
    a.drawingBufferWidth===1080&&a.drawingBufferHeight===700&&r.getPixelRatio()===1,'ordinary compiled renderer unavailable');
  const gl:WebGL2RenderingContext=a;
  req(o.visible&&o.parent===s&&o.material.isShaderMaterial&&!o.material.transparent&&o.material.depthTest&&o.material.depthWrite,'native ordinary opaque owner absent');
  const g=o.geometry,m=o.material,P=g.getAttribute('position'),F=g.getAttribute('topFlag'),N=g.getAttribute('normal');
  const ownIndex=g.index?.array;
  req(g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&P.count===34251&&P.count===F.count&&N.count===P.count&&
      P.array instanceof Float32Array&&F.array instanceof Float32Array,'expected exact original stock building carriers');
  // The validated Crockett House neighbor mask can be naturally active in-flight.
  // It omits a disjoint earlier-approved actor, not the Town Hall or its plan.
  if(ownIndex)req(ownIndex instanceof Uint16Array&&ownIndex.length===34203&&
    ownIndex.every((x,i)=>x===(i<6957?i:i+48))&&
    (o.userData.beaconTriangles as number[]|undefined)?.join()=== '6957,7005','unknown current neighbor mask');
  const existingMask=ownIndex?'Crockett exact disjoint 6957:7005':'ordinary nonindexed';
  req(o.position.y===0&&o.scale.equals(new T.Vector3(1,1,1))&&o.quaternion.equals(new T.Quaternion()),'other owner transform');
  const q=signed.map(({x,z})=>[Math.fround(x-o.position.x),Math.fround(z-o.position.z)]);
  const points=new Set(q.map(x=>x.join('/'))),rows:number[]=[];
  for(let i=0;i<P.count;i+=3)if([i,i+1,i+2].every(k=>F.getX(k)>.9&&points.has([P.getX(k),P.getZ(k)].join('/'))))rows.push(i);
  req(rows.length===4&&rows.every((v,i)=>v===rows[0]+i*3),'noncanonical Hall cap candidates: '+JSON.stringify(rows));
  const xyz=rows.flatMap(j=>[j,j+1,j+2].flatMap(k=>[P.getX(k),P.getY(k),P.getZ(k)]));
  req(new Set(xyz.filter((_,i)=>i%3===1)).size===1,'old Hall was not still flat');
  const primitive=ownIndex?'drawElements':'drawArrays';
  const prev=r.renderBufferDirect,old=gl[primitive],own=Object.getOwnPropertyDescriptor(gl,primitive);let scoped=false,seen=0,submitted=0,receipt:unknown;
  const table=gl as unknown as Record<typeof primitive,(...n:number[])=>void>;
  const originalArgs=ownIndex?[gl.TRIANGLES,34203,gl.UNSIGNED_SHORT,0]:[gl.TRIANGLES,0,34251];
  let error='';
  const queue:unknown[]=[];
  let found:{program:WebGLProgram;vao:WebGLVertexArrayObject;lanes:Map<string,WebGLBuffer>}|undefined;
  table[primitive]=(...v)=>{
   if(scoped){
    try{
     req(v.join()===originalArgs.join()&&submitted===0,'noncanonical actual building draw');
     const program=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram,vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject;
     req(gl.isProgram(program)&&gl.isVertexArray(vao)&&gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null,'wrong actual original native VAO');
     const pos=gl.getAttribLocation(program,'position'),flag=gl.getAttribLocation(program,'topFlag'),prior=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
     req(pos>=0&&flag>=0&&gl.getVertexAttrib(pos,gl.VERTEX_ATTRIB_ARRAY_SIZE)===3&&gl.getVertexAttrib(pos,gl.VERTEX_ATTRIB_ARRAY_STRIDE)===12&&
       gl.getVertexAttrib(flag,gl.VERTEX_ATTRIB_ARRAY_SIZE)===1&&gl.getVertexAttrib(flag,gl.VERTEX_ATTRIB_ARRAY_STRIDE)===4,'wrong real P/roof layout');
     const two=[],lanes=new Map<string,WebGLBuffer>();
     if(ownIndex){
      const e=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);req(gl.isBuffer(e)&&gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER,gl.BUFFER_SIZE)===ownIndex.byteLength,'native neighbor mask buffer not original');
      const data=new Uint8Array(ownIndex.byteLength);gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,data);
      const w=new Uint8Array(ownIndex.buffer,ownIndex.byteOffset,ownIndex.byteLength);
      req(data.every((x,i)=>x===w[i]),'different actual excluded coowner');
      lanes.set('index',e);two.push({name:'index',bytes:data.byteLength,sha:digest(data)});
     }
     try{
      for(const [name,loc,a] of [['position',pos,P],['topFlag',flag,F]] as const){
       const b=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);req(gl.isBuffer(b),'no native stock buffer');
       lanes.set(name,b);gl.bindBuffer(gl.ARRAY_BUFFER,b);
       req(gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)===a.array.byteLength,'wrong native lane bytes');
       const copy=new Uint8Array(a.array.byteLength);gl.getBufferSubData(gl.ARRAY_BUFFER,0,copy);
       const oldBytes=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
       req(copy.every((x,i)=>x===oldBytes[i]),'original data mismatch');
       two.push({name,bytes:copy.length,sha:digest(copy)});
      }
     }finally{gl.bindBuffer(gl.ARRAY_BUFFER,prior);}
     req(gl.getError()===gl.NO_ERROR,'native readback failed');
     receipt=Promise.all(two.map(async x=>({...x,sha:await x.sha}))).then(lanes=>({lanes,args:v}));
     for(let u=0;u<gl.getProgramParameter(program,gl.ACTIVE_ATTRIBUTES);u++){
      const v=gl.getActiveAttrib(program,u);if(!v)continue;
      const loc=gl.getAttribLocation(program,v.name);if(loc<0)continue;
      const b=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer;
      req(gl.isBuffer(b),'missing actual original shader slot '+v.name);
      lanes.set(v.name,b);
     }
     found={program,vao,lanes};
     submitted++;
    }catch(e){error=String(e);}
   }
   return Reflect.apply(old,gl,v);
  };
  r.renderBufferDirect=(...p)=>{
   queue.push([p[4].id,p[2].id,p[3].uuid,p[5]?.materialIndex??-1]);
   if(p[4]!==o)return Reflect.apply(prev,r,p);
   if(++seen!==1||p[0]!==c||p[1]!==s||p[2]!==g||p[3]!==m||p[5]){error='body slot mismatch';return Reflect.apply(prev,r,p);}
   scoped=true;try{return Reflect.apply(prev,r,p);}finally{scoped=false;}
  };
  try{acted=true;draw();}
  finally{r.renderBufferDirect=prev;if(own)Object.defineProperty(gl,primitive,own);else Reflect.deleteProperty(gl,primitive);}
  req(!error&&submitted===1&&seen===1&&receipt&&found,'exact observed native owner refused: '+error);
  const buf=new Uint8Array(1080*700*4);gl.readPixels(0,0,1080,700,gl.RGBA,gl.UNSIGNED_BYTE,buf);
  req(gl.getError()===gl.NO_ERROR,'old frame unreadable');
  untouchedRGBA.set(String(cut),buf);
  actualFirst.set(String(cut),{...found,queue:JSON.stringify(queue)});
  frames[String(cut)]={d,cut,prior,owner:'q130331/72',f:{x:f.x,z:f.z,y:f.y,time:f.time},rows,xyz,world:o.matrixWorld.elements.slice(),
    P:c.projectionMatrix.elements.slice(),V:c.matrixWorldInverse.elements.slice(),eye:c.position.toArray(),
    existingMask,originalFrameHash:digest(buf),originalPNG:r.domElement.toDataURL('image/png'),native:receipt,drawCount:r.info.render.calls,triangleCount:r.info.render.triangles};
 }catch(e){errors.push(String(e));if(!acted)draw();}
}
