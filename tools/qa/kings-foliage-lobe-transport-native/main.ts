import * as T from 'three';
import {checkTransport,CASES} from './contract/no-raster-probe.mts';
const hash=async(x:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(x))),t=>t.toString(16).padStart(2,'0')).join('');
async function go(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});if(!gl)throw Error('missing WebGL2');
 const ext=gl.getExtension('WEBGL_debug_renderer_info');
 const context={dpr:devicePixelRatio,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,actual:gl.getContextAttributes(),version:gl.getParameter(gl.VERSION),shaders:gl.getParameter(gl.SHADING_LANGUAGE_VERSION),vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,hardware:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};
 const upload:any[]=[],store:any[]=[],draws:any[]=[],copied:Uint8Array[]=[],allReads:number[]=[],images:any[]=[],handles=new WeakMap<object,number>();let hn=0;const id=(s:any)=>s===null?0:handles.get(s)??(handles.set(s,++hn),hn);
 const c=gl as any;const wrap=(key:string,before:(a:any[])=>void,after?:(a:any[],v:any)=>void)=>{const old=c[key];if(typeof old!=='function')throw Error('missing controlled native call '+key);c[key]=function(...args:any[]){before(args);const v=Reflect.apply(old,gl,args);after?.(args,v);return v;};};
 wrap('texStorage2D',a=>{store.push([id(gl.getParameter(gl.TEXTURE_BINDING_2D)),...a]);});
 wrap('texSubImage2D',a=>{const s=a.at(-1);if(s instanceof Float32Array||s instanceof Uint32Array){const bytes=new Uint8Array(s.buffer,s.byteOffset,s.byteLength);upload.push({handle:id(gl.getParameter(gl.TEXTURE_BINDING_2D)),args:a.slice(0,-1),kind:s.constructor.name,n:bytes.length,sha:hash(bytes)});}});
 wrap('drawArrays',a=>{const row={args:a,rasterDiscard:gl.isEnabled(gl.RASTERIZER_DISCARD),color:Array.from(gl.getParameter(gl.COLOR_WRITEMASK)),depth:gl.getParameter(gl.DEPTH_WRITEMASK),feedbackActive:gl.getParameter(gl.TRANSFORM_FEEDBACK_ACTIVE),program:id(gl.getParameter(gl.CURRENT_PROGRAM)),tf:id(gl.getParameter(gl.TRANSFORM_FEEDBACK_BINDING)),target:id(gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING))};draws.push(row);if(!row.rasterDiscard||row.target!==0||!row.feedbackActive||row.color.some(Boolean)||row.depth!==false||a[0]!==gl.POINTS||a[1]!==0||a[2]!==69376)throw Error('draw is not data-only');});
 for(const method of ['drawElements','drawArraysInstanced','drawElementsInstanced','readPixels','blitFramebuffer','clear','clearBufferfv','clearBufferuiv','clearBufferiv','clearBufferfi'])wrap(method,()=>{images.push(method);throw Error('raster/clear/read forbidden in source transfer '+method);});
 wrap('getBufferSubData',()=>{},a=>{const view=a[2];if(a[0]!==gl.TRANSFORM_FEEDBACK_BUFFER||a[1]!==0||a.length!==3||!(view instanceof Uint32Array)||view.length!==69376*12)throw Error('wrong native feedback read');copied.push(new Uint8Array(view.buffer,view.byteOffset,view.byteLength).slice());allReads.push(view.byteLength);});
 const response=await fetch('directions.bin',{cache:'no-store',redirect:'error'});if(!response.ok)throw Error('missing local frozen source');const input=new Uint8Array(await response.arrayBuffer());
 const before=await hash(input);const result=await checkTransport(T,canvas,input);const after=await hash(input);if(before!==after||before!=='054df23fe6ec7cc058a9166ffa4201c436807f60186dbf60da5c287741074f00')throw Error('original word custody');
 const uploads=await Promise.all(upload.map(async x=>({...x,sha:await x.sha})));const out=uploads.filter(x=>x.n===1110016||x.n===277504);if(out.length!==2||out[0].handle===out[1].handle||draws.length!==8||copied.length!==8||images.length)throw Error('native envelope');
 const snapshots=await Promise.all(copied.map(async(x,i)=>({case:CASES[i],words:x.length/4,n:x.length,sha:await hash(x)})));
 (window as any).rawTF=async(i:number)=>{if(!Number.isInteger(i)||i<0||i>=copied.length)throw Error('mode');const tar=await new Response(new Blob([new Uint8Array(copied[i])]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();const z=new Uint8Array(tar);let body='';for(let j=0;j<z.length;j+=8192)body+=String.fromCharCode(...z.subarray(j,j+8192));return btoa(body);};
 return {context,before,after,result,draws,allReads,uploads,store,forbidden:images,snapshots};
}
(window as any).runLiteralOnce=(()=>{let started=false;return()=>{if(started)throw Error('single run only');started=true;return go();};})();
