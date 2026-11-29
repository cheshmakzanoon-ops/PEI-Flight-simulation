import * as T from 'three';
import type {Vegetation} from './vegetation.ts';
import {borrowCanopyAir} from './woodland-air-study.ts';
import {stockRoster} from './woodland-air-keys.ts';
import {opaqueCoverageBlend} from './opaque-coverage-alpha.ts';
interface State {time:number;x:number;y:number;z:number;heading:number;status:string}
const frames:unknown[]=[];
let state:unknown={},error='',material:T.ShaderMaterial|undefined,oldMaterial:T.ShaderMaterial|undefined;
const keys=new Map(stockRoster.map(q=>[q[0]+':'+q[1],q.slice(2)])),identity=new T.Matrix4();
function expect(q:unknown,label:string):asserts q {if(!q)throw Error(label);}
const hash=(a:ArrayBuffer|Uint8Array<ArrayBuffer>|string)=>crypto.subtle.digest('SHA-256',typeof a==='string'?new TextEncoder().encode(a):a)
 .then(b=>Array.from(new Uint8Array(b),d=>d.toString(16).padStart(2,'0')).join(''));
export const foliageStudy={take(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,vegetation:Vegetation,route:string,mode:string,view:number,f:State,draw:()=>void){
 if(route!=='georgetown-low')return false;
 const owners=vegetation.stockBordenCanopyOwners(),target=owners?.crown,roster=vegetation.ordinarySceneryCrownRoster();
 state={route,mode,view,t:f.time,exists:!!target,error,frames:frames.length};
 if(!target||!owners||error||frames.length>=2||mode!=='flight'||view!==0||f.status!=='flying')return false;
 const at=[14,18][frames.length];if(f.time<at)return false;
 let rendered=false;
 try{
 expect(f.time<=at+.14,'missed original time');const g=target.geometry,m=target.material,stem=g.getAttribute('stem'),shape=g.getAttribute('shape'),gl=r.getContext();
 expect(r.getRenderTarget()===null&&!r.xr.isPresenting&&!gl.isContextLost()&&gl.getParameter(gl.SAMPLES)===4&&r.domElement.width===1200&&r.domElement.height===760,'foreign native target');
 expect(g.isInstancedBufferGeometry&&target.matrixWorld.equals(identity)&&target.visible&&target.name==='Mixed woodland canopies'&&!!g.index&&
 g.index.count===6&&Array.from(g.index.array).join(',')==='0,2,1,2,3,1'&&g.getAttribute('position').count===4&&!g.groups.length&&
 g.drawRange.start===0&&g.drawRange.count===Infinity&&g.instanceCount===roster.total&&roster.original>0&&roster.original<=roster.total&&
 g===owners.shadow.geometry&&roster.stems===stem.array&&roster.shapes===shape.array&&owners.shadow===roster.stock&&
 Object.entries(opaqueCoverageBlend).every(([k,v])=>m[k as keyof typeof opaqueCoverageBlend]===v)&&m.visible&&
 m.colorWrite&&m.vertexColors===false&&!m.polygonOffset&&m.onBeforeRender===T.Material.prototype.onBeforeRender,'foreign original owner');
 const atlas=m.uniforms.canopy.value as T.Texture,img=atlas.image as HTMLImageElement,source=atlas.source,texVersion=atlas.version,srcVersion=source.version;
 expect(img?.complete===true&&img?.naturalWidth>0&&new URL(img.currentSrc).pathname.endsWith('/art/canopy.webp'),'incomplete or foreign atlas');
 if(m!==oldMaterial){material?.dispose();material=borrowCanopyAir(m);oldMaterial=m;}
 expect(material,'unadmitted stock leaf program');const fork=material;
 const seen=new Set<string>(),rows:number[][]=[];let otherNear=0,otherFar=0;
 for(let i=0;i<roster.total;i++){
  const x=stem.getX(i),z=stem.getZ(i),inBox=x>=50112&&z>=34368&&x<=50688&&z<=34944;
  if(i>=roster.original)continue;
  if(!inBox){const d=Math.hypot(x-c.position.x,z-c.position.z);if(d<260)otherNear++;if(d>650)otherFar++;continue;}
  const k=x+':'+z,orig=keys.get(k);
  const y=stem.getY(i),h=shape.getX(i),w=shape.getY(i),family=shape.getZ(i),tone=shape.getW(i);
  expect(orig&&!seen.has(k)&&orig[0]===family&&orig[1]===tone&&[x,y,z,h,w].every(Number.isFinite)&&h>0&&w>0,'unregistered live tree');
  seen.add(k);rows.push([i,x,y,z,h,w,family,tone]);
 }
 expect(rows.length>=600&&otherNear>0&&otherFar>0,'stock sector missing');
 const P=c.projectionMatrix.elements.slice(),V=c.matrixWorldInverse.elements.slice(),baseTransform=target.matrixWorld.elements.slice(),src=g.index;
 const tuple={position:Array.from(g.getAttribute('position').array),uv:Array.from(g.getAttribute('uv').array),index:Array.from(src.array)};
 const sun=(m.uniforms.canopySun.value as T.Vector3).toArray();const queued=r.renderBufferDirect;
 const snap={revision:roster.revision,original:roster.original,total:roster.total,otherNear,otherFar,
 mesh:target.id,geometry:g.id,shadow:owners.shadow.id,atlasWidth:img.naturalWidth,atlasHeight:img.naturalHeight};
 const bytes=new Float32Array(rows.flat()).buffer;
 const seal=Promise.all([hash(m.vertexShader),hash(m.fragmentShader),hash(fork.vertexShader),hash(fork.fragmentShader),hash(bytes),hash(JSON.stringify(tuple))]);
 function shot(gain:number,role:number,sign:number,original=false){
  const queue:string[]=[];let hits=0,shadows=0;
  fork.uniforms.forestStop.value=roster.original;fork.uniforms.forestGain.value=gain;fork.uniforms.forestPalette.value=role;fork.uniforms.forestSign.value=sign;
  // Three skips uploading unchanged pointer materials on some consecutive same-program draws. Set only private fork uniform dirtiness.
  fork.uniformsNeedUpdate=true;
  r.renderBufferDirect=(...args)=>{
   const [qc,qs,geo,stock,obj,group]=args;expect(qc===c&&qs===s&&!r.getRenderTarget(),'nested or alternate source');
   queue.push([obj.id,geo.id,stock.uuid,group?.materialIndex??-1].join(':'));
   if(obj===owners!.shadow)shadows++;
   if(obj===target){expect(geo===g&&stock===m&&group===null&&g.index===src&&g.getAttribute('stem')===stem&&g.getAttribute('shape')===shape,'crown draw mutation');
    hits++;if(!original)args[3]=fork;}
   return queued.apply(r,args);
  };
  try{draw();}finally{r.renderBufferDirect=queued;}
  expect(hits===1&&shadows===1&&gl.getError()===gl.NO_ERROR&&atlas.version===texVersion&&source.version===srcVersion&&
   c.projectionMatrix.elements.every((v,i)=>v===P[i])&&c.matrixWorldInverse.elements.every((v,i)=>v===V[i])&&
   target!.matrixWorld.elements.every((v,i)=>v===baseTransform[i]),'real submission or source generation');
  return{png:r.domElement.toDataURL(),queue,calls:r.info.render.calls,tris:r.info.render.triangles};
 }
 const old=shot(0,0,0,true);rendered=true;
 const off=shot(0,0,0),next=shot(1,0,0),oldA=shot(0,1,1),oldB=shot(0,1,0),nextA=shot(1,1,1),nextB=shot(1,1,0),
       nearA=shot(0,2,1),nearB=shot(0,2,0),farA=shot(0,3,1),farB=shot(0,3,0),again=shot(1,0,0),restored=shot(0,0,0,true);
 frames.push({exactPose:{...f},V,P,camera:c.position.toArray(),matrixWorld:baseTransform,tuple,sun,rows,snap,seal,old,off,next,oldA,oldB,nextA,nextB,nearA,nearB,farA,farB,again,restored});
 return true;
 }catch(e){error=String(e);state={route,mode,view,t:f.time,frames:frames.length,error};return rendered;}
}};Object.assign(window,{__geoBeltState:()=>state,__geoBeltFrames:frames});
