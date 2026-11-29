import {
 Color, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector4, WebGLRenderer,
} from 'three';
import { AtlasPublish, type AtlasStamp } from './atlas-publish.ts';
import { makePrivateAttachment, privateAtlasPort, drawDetached } from './three-atlas-port.ts';

const result=document.querySelector('#receipt')!;
const check=(condition:unknown,label:string)=>{if(!condition)throw Error(label);};
const digest=async(a:Uint8Array<ArrayBuffer>)=>
 Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
const same=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
async function run(){
 const renderer=new WebGLRenderer({canvas:document.querySelector<HTMLCanvasElement>('#fixture')!, antialias:true, alpha:true, preserveDrawingBuffer:true});
 renderer.setPixelRatio(1.5);renderer.setSize(240,156,false);
 const mode=new URLSearchParams(location.search).get('mode')??'rounded';
 check(['rounded','floored','mixed','legacy'].includes(mode),'registered native mode');
 renderer.setViewport(3,5,225,145);renderer.setScissor(9,11,201,129);
 if(mode==='floored'||mode==='mixed')renderer.setRenderTarget(null);
 if(mode==='mixed')renderer.setViewport(3,5,225,145);
 renderer.setClearColor(0x25313e,.61);renderer.setScissorTest(false);renderer.clear();
 renderer.setScissorTest(true);
 const camera=new PerspectiveCamera(38,226/144,.1,100);camera.position.set(0,0,5);camera.lookAt(0,0,0);
 const plane=(colour:number,x:number,z:number,s:number)=>{
  const object=new Mesh(new PlaneGeometry(s,s),new MeshBasicMaterial({color:colour,toneMapped:false}));
  object.position.set(x,0,z);return object;
 };
 const stock=new Scene();stock.add(plane(0xf75f23,-.25,0,2.3),plane(0xf9d683,.63,-.4,2.1));
 renderer.render(stock,camera);
 const gl=renderer.getContext();
 const snapshot=()=>{
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,data=new Uint8Array(w*h*4);
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
  check(gl.getError()===gl.NO_ERROR,'default framebuffer read');return data;
 };
 const state=()=>[
  renderer.getRenderTarget()===null,renderer.getActiveCubeFace(),renderer.getActiveMipmapLevel(),
  ...renderer.getViewport(new Vector4()).toArray(),...renderer.getCurrentViewport(new Vector4()).toArray(),
  ...renderer.getScissor(new Vector4()).toArray(),renderer.getScissorTest(),renderer.autoClear,
  ...renderer.getClearColor(new Color()).toArray(),renderer.getClearAlpha(),
  [...gl.getParameter(gl.VIEWPORT)], [...gl.getParameter(gl.SCISSOR_BOX)],gl.isEnabled(gl.SCISSOR_TEST)
 ];
 const initial=state(),stockBytes=snapshot();
 const actualRects=()=>({viewport:[...gl.getParameter(gl.VIEWPORT)],scissor:[...gl.getParameter(gl.SCISSOR_BOX)]});
 const origin=actualRects();
 const targetSize=[gl.drawingBufferWidth,gl.drawingBufferHeight];
 if(mode==='legacy'){
  const own=makePrivateAttachment(64);
  renderer.setRenderTarget(own);renderer.setRenderTarget(null);
  const wrong=actualRects();
  check(JSON.stringify(origin)!==JSON.stringify(wrong),'known naive rollback must fail');
  const oldUnchanged=same(stockBytes,snapshot());
  check(oldUnchanged,'switch only, no implicit scene raster');
  own.dispose();renderer.dispose();
  return {scope:'Reproduced naive render-target switch loses original fractional raster rectangles',
   pass:true,mode,origin,wrong,stockBytesUnchangedBeforeNextDraw:oldUnchanged};
 }
 const alphaCount=stockBytes.filter((_,i)=>i%4===3&&stockBytes[i]!==255).length;
 check(alphaCount>0&&alphaCount<stockBytes.length/4,'stock has both translucent background and opaque geometry');
 const atlasTarget=makePrivateAttachment(64);
 const atlas=new AtlasPublish(privateAtlasPort(renderer),()=>atlasTarget);
 const stage=new Scene();stage.add(plane(0x0000ff,0,.0,1.9),plane(0x00ff00,0,.9,1.1));
 const key=(frame:number,source=17,camera='same-workbench-camera'):AtlasStamp=>({frame,source,camera});
 const status=atlas.write(key(9),()=>{
  check(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'real auxiliary framebuffer');
  check(atlas.read(key(9))===undefined,'read while writing');
  const view=new PerspectiveCamera(40,1,.1,100);view.position.copy(camera.position);view.lookAt(0,0,0);
  drawDetached(renderer,stage,view)();
 });
 check(status==='rendered'&&atlas.read(key(9))===atlasTarget,'current exact owner publication');
 for(const other of [key(8),key(9,18),key(9,17,'stale-camera')])check(atlas.read(other)===undefined,'wrong producer read');
 const centre=new Uint8Array(4),farPixel=new Uint8Array(4),outside=new Uint8Array(4);
 renderer.readRenderTargetPixels(atlasTarget,32,32,1,1,centre);
 renderer.readRenderTargetPixels(atlasTarget,18,32,1,1,farPixel);
 renderer.readRenderTargetPixels(atlasTarget,0,0,1,1,outside);
 check(centre.every((v,i)=>v===[0,255,0,255][i]),'foreground wins actual depth');
 check(farPixel.every((v,i)=>v===[0,0,255,255][i]),'further layer is independently visible');
 check(outside.every(v=>v===0),'transparent auxiliary clear');
 check(JSON.stringify(state())===JSON.stringify(initial),'same native default viewport and scissor after success');
 const after=snapshot();check(same(stockBytes,after),'default RGBA isolated on success');
 const failure=atlas.write(key(10),()=>{
  renderer.setViewport(0,0,64,64);
  throw Error('intentional auxiliary producer failure');
 });
 check(failure==='failed'&&atlas.read(key(9))===undefined&&atlas.read(key(10))===undefined,'fault cannot recycle old donor');
 check(JSON.stringify(state())===JSON.stringify(initial),'same native default viewport and scissor after throw');
 const restored=snapshot();check(same(stockBytes,restored),'default RGBA isolated on failure');
 const sha=await digest(stockBytes);
 check(sha===await digest(after)&&sha===await digest(restored),'all full native original bytes equal');
 atlas.stop();renderer.dispose();
 return {scope:'Detached actual WebGL attachment lifecycle only, no scenery or art admission',
  pass:true,mode,origin,defaultRGBA:sha,defaultSize:targetSize,
  foreground:[...centre],far:[...farPixel],outside:[...outside],oldNativeRendererRestored:true,publicationFault:failure};
}
run().then(x=>{result.textContent=JSON.stringify(x);},e=>{result.textContent=JSON.stringify({pass:false,error:String(e),stack:e?.stack});});
