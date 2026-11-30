import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const W=1200,H=760,PART=196608;
const SIGNED=Object.freeze({
 neutral:{name:'east-193-v1.glb',sha:'13482211c9d56637b438b6f37e3323ccc261fddb2acd6f65fbd9f23e39f6cfcd',n:230,mesh:2},
 inset:{name:'east-193-v3.glb',sha:'14187e8b012d27482c11714f4d9b7fccd866e1de25528010a8eeb1b4ae1fa89a',n:230,mesh:2},
});
const lenses={
  corner:{eye:[23,9.3,17]as const,target:[-4.4,2.15,-3.25]as const},
  main:{eye:[20.3,6.1,-13.1]as const,target:[-2.25,2.11,-5.8]as const},
  return:{eye:[6,5.1,18.4]as const,target:[-4,2.21,2.3]as const},
} as const;
type Shot=keyof typeof lenses;
const order=Object.keys(lenses) as Shot[];
const arms=['base','patch','repeat','restore']as const;
type Arm=typeof arms[number];
const need=(r:unknown,s:string)=>{if(!r)throw Error(s);};
const digest=async(b:Uint8Array|ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b instanceof ArrayBuffer?b:Uint8Array.from(b))),x=>x.toString(16).padStart(2,'0')).join('');
const live=document.getElementById('studio');
if(!(live instanceof HTMLCanvasElement))throw Error('exact studio canvas not present');
let state='loading',cause='';
Object.defineProperty(window,'eastInsetStudio',{configurable:true,value:Object.freeze({readiness:()=>({state,cause})})});
async function setup(canvas:HTMLCanvasElement){
 const dt=new URL('./model/',document.baseURI);
 async function asset(pin:typeof SIGNED[keyof typeof SIGNED]){
  const uri=new URL(pin.name,dt),r=await fetch(uri,{cache:'no-store',redirect:'error'});
  need(r.status===200&&r.url===uri.href,'wrong signed model request');
  const b=await r.arrayBuffer();need(await digest(b)===pin.sha,'wrong signed glTF byte payload');
  const ext=await new GLTFLoader().parseAsync(b,dt.href);
  const report:T.Mesh[]=[];let faces=0;
  ext.scene.updateMatrixWorld(true);
  ext.scene.traverse(node=>{
   const q=node as T.Mesh;
   if(!q.isMesh)return;
   need(!q.geometry.index&&q.material instanceof T.MeshStandardMaterial&&!q.material.transparent&&q.material.opacity===1&&(pin.name==='east-193-v3.glb'||!q.material.map)&&
    q.material.side===T.FrontSide&&!q.material.normalMap&&q.matrixWorld.elements.every((x,i)=>x===new T.Matrix4().elements[i]),
    'bad signed simple opaque studio primitive');
   report.push(q);faces+=q.geometry.getAttribute('position').count/3;
  });
  need(report.length===pin.mesh&&faces===pin.n,'wrong exact triangle or owner count');
  return {scene:ext.scene,report,faces,photoSHA:pin.sha};
 }
 const [old,art]=await Promise.all([asset(SIGNED.neutral),asset(SIGNED.inset)]);
 const a=new T.Box3().setFromObject(old.scene),b=new T.Box3().setFromObject(art.scene);
 need(a.equals(b)&&T.REVISION==='187','old authored envelope extents drifted');
 const w=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,depth:true});
 w.setPixelRatio(1);w.setSize(W,H,false);w.outputColorSpace=T.SRGBColorSpace;w.toneMapping=T.ACESFilmicToneMapping;w.toneMappingExposure=1;
 const gl=w.getContext();
 const background=0x9da7b0, scene=new T.Scene();scene.background=new T.Color(background);
 const floor=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshStandardMaterial({color:0x69756e,roughness:1}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-.016;scene.add(floor);
 const hemi=new T.HemisphereLight(0xdce8f5,0x93887d,1.25);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffedd9,2.65);sun.position.set(9.5,14.0,1.4);sun.castShadow=false;scene.add(sun,sun.target);
 scene.add(old.scene,art.scene);old.scene.visible=true;art.scene.visible=false;
 let i=0,j=0,pixels:Uint8Array|undefined;
 function b64(a:Uint8Array){let r='';for(let j=0;j<a.length;j+=8192)r+=String.fromCharCode(...a.subarray(j,j+8192));return btoa(r);}
 async function frame(id:Shot,arm:Arm){
  need(state==='ready'&&order[i]===id&&arms[j]===arm,'unexpected sealed render order');
  state='active';pixels=undefined;
  try{
   const p=lenses[id],cam=new T.PerspectiveCamera(53,W/H,.1,1000);
   cam.position.set(p.eye[0],p.eye[1],p.eye[2]);cam.lookAt(p.target[0],p.target[1],p.target[2]);cam.updateMatrixWorld(true);
   const on=arm==='patch'||arm==='repeat',b=canvas.getBoundingClientRect(),g=gl.getContextAttributes();
   old.scene.visible=!on;art.scene.visible=on;
   need(g?.alpha&&g.antialias&&g.depth&&gl.getParameter(gl.SAMPLES)===4&&devicePixelRatio===1&&
    [b.left,b.top,b.width,b.height,innerWidth,innerHeight].join()===`0,0,${W},${H},${W},${H}`&&
    gl.getParameter(gl.FRAMEBUFFER_BINDING)===null&&!gl.isContextLost()&&gl.getError()===gl.NO_ERROR,
    'wrong studio physical raster');
   w.render(scene,cam);
   const triangles=(on?SIGNED.inset.n:SIGNED.neutral.n)+2;
   need(w.info.render.calls===3&&w.info.render.triangles===triangles,'unexpected same studio scene draw count');
   const rgba=new Uint8Array(W*H*4),top=new Uint8Array(rgba.length);
   gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
   need(gl.getError()===gl.NO_ERROR,'native studio readPixels error');
   for(let y=0;y<H;y++)top.set(rgba.subarray(y*W*4,(y+1)*W*4),(H-1-y)*W*4);
   for(let k=3;k<top.length;k+=4)need(top[k]===255,'unexpected alpha');
   pixels=top;
   if(++j>=arms.length){j=0;i++;}
   state=i===order.length?'done':'ready';
   return {id,arm,calls:w.info.render.calls,triangles,rgbaSHA:await digest(top),bytes:top.length,
    P:cam.projectionMatrix.toArray(),V:cam.matrixWorldInverse.toArray(),camera:p,
    proof:'static physically scaled facade finish only, no simulation'};
  }catch(e){state='hold';cause=String(e);return{hold:true,cause,id,arm};}
 }
 Object.defineProperty(window,'eastInsetStudio',{configurable:false,value:Object.freeze({
  readiness:()=>({state,cause,version:T.REVISION}),frame,
  read:(off:number)=>pixels&&Number.isSafeInteger(off)&&off>=0&&off<pixels.length&&off%PART===0?b64(pixels.subarray(off,off+PART)):null,
 })});
 state='ready';
}
void setup(live).catch(e=>{state='hold';cause=String(e);});
