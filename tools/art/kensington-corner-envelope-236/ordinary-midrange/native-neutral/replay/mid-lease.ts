import {BufferGeometry,REVISION,Scene,ShaderMaterial,type Mesh,type PerspectiveCamera,type WebGLRenderer} from 'three';
import {chartName,prepareKensingtonMidChart} from './meter-chart.ts';
import {graftMidWalls} from './mid-material.ts';

type Owner=Mesh<BufferGeometry,ShaderMaterial>;
type Admission=Readonly<{
 owner:Owner;stockMaterial:ShaderMaterial;scene:Scene;renderer:WebGLRenderer;camera:PerspectiveCamera;
 current:()=>boolean; linkedMatched:()=>boolean; authorized:()=>boolean;
}>;
const sha=async(t:string)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(q=>q.toString(16).padStart(2,'0')).join('');
const ALLOCATED_BYTES=458_976,LAYOUT=['position','normal','uv','color','topFlag','facadeStyle'] as const;
/** Optional material test only. Signed original geometry and shaders are immutable.
 * Three r187 keys its VAOs on the derivative shell and GPU source buffers on
 * the shared attribute objects. Drop those six references before alternative
 * geometry disposal, so WebGLGeometries will release only the owned carrier.
 * Native identity and cleanup still need proof before any use. */
export async function prepareMidFacadeLease(o:Admission,rawShader:{vertex:string;fragment:string}){
 const gl=o.renderer.getContext(),stock=o.owner.geometry,material=o.stockMaterial,
  matrix=o.owner.matrixWorld.clone(),version=material.version, vertex=material.vertexShader,fragment=material.fragmentShader,
  previous=o.owner.onAfterRender,prior=o.owner.onBeforeRender,wrappers=Object.entries(material.uniforms);
 if(!(gl instanceof WebGL2RenderingContext)||REVISION!=='187'||!globalThis.crypto?.subtle||!material.isShaderMaterial||material.wireframe)return;
 const contextOK=()=>o.renderer.getContext()===gl&&!gl.isContextLost()&&!o.renderer.getRenderTarget()&&
   !o.renderer.xr.isPresenting&&!o.renderer.shadowMap.enabled&&!o.renderer.getScissorTest()&&!o.scene.overrideMaterial;
 const laneRefs=LAYOUT.map(name=>({name,value:stock.getAttribute(name)}));
 const original=()=>o.current()&&o.linkedMatched()&&contextOK()&&o.owner.parent===o.scene&&o.owner.visible&&o.owner.geometry===stock&&
  o.owner.material===material&&o.owner.onAfterRender===previous&&o.owner.onBeforeRender===prior&&
  o.owner.matrixWorld.equals(matrix)&&material.version===version&&material.vertexShader===vertex&&material.fragmentShader===fragment&&
  Object.keys(material.uniforms).length===wrappers.length&&wrappers.every(([k,v])=>material.uniforms[k]===v)&&
  laneRefs.every(x=>stock.getAttribute(x.name)===x.value);
 if(!original())return;
 const pair=await Promise.all([sha(vertex),sha(fragment),prepareKensingtonMidChart(stock,matrix)]);
 if(pair[0]!==rawShader.vertex||pair[1]!==rawShader.fragment||!original())return;
 const chart=pair[2];if(!chart||chart.stats.carrierBytes!==ALLOCATED_BYTES||chart.stats.selectedWalls!==66)return;
 const next=graftMidWalls(vertex,fragment);if(!next)return;
 const alternate=new BufferGeometry();
 alternate.boundingSphere=stock.boundingSphere?.clone()??null;alternate.boundingBox=stock.boundingBox?.clone()??null;
 for(const {name,value} of laneRefs)alternate.setAttribute(name,value);
 const finish=material.clone(),gain={value:0};
 finish.vertexShader=next.vertexShader;finish.fragmentShader=next.fragmentShader;
 finish.uniforms={...material.uniforms,peiMidWallGain:gain};
 finish.onBeforeCompile=material.onBeforeCompile;finish.customProgramCacheKey=material.customProgramCacheKey;
 alternate.setAttribute(chartName,chart.attribute);
 let closed=false,busy=false,deferred=false;
 const dispose=()=>{
  if(closed)return;if(busy){deferred=true;return;}
  closed=true;for(const {name}of laneRefs)alternate.deleteAttribute(name);
  alternate.dispose();finish.dispose();
 };
 const draw=(submit:()=>void,enabled:0|1)=>{
  if(busy)throw new Error('Mid range façade submission is not reentrant');
  if(closed||!original()||!chart.still()||(enabled===1&&!o.authorized())){dispose();submit();return false;}
  let draws=0,slots=0;busy=true;gain.value=enabled;const node=o.owner,renderer=o.renderer;
  const originalDraw=renderer.renderBufferDirect;
  const tap:typeof originalDraw=(camera,scene,geometry,shader,object,group)=>{
   if(camera!==o.camera||scene!==o.scene||geometry!==alternate||shader!==material||object!==node||group!==null){
    Reflect.apply(originalDraw,renderer,[camera,scene,geometry,shader,object,group]);return;
   }
   slots++;
   const issue=gl.drawArrays;
   const probe:typeof issue=function(mode,start,count){
    Reflect.apply(issue,gl,[mode,start,count]);
    const p=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null;
    if(mode!==gl.TRIANGLES||start!==0||count!==28686||!p||!gl.getProgramParameter(p,gl.LINK_STATUS)||
       gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)||
       gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING))return;
    const g=gl.getUniformLocation(p,'peiMidWallGain'),carrier=gl.getAttribLocation(p,'peiMidWallChart');
    if(!g||carrier<0||gl.getUniform(p,g)!==enabled||
       gl.getVertexAttrib(carrier,gl.VERTEX_ATTRIB_ARRAY_SIZE)!==4||
       gl.getVertexAttrib(carrier,gl.VERTEX_ATTRIB_ARRAY_TYPE)!==gl.FLOAT||
       !gl.getVertexAttrib(carrier,gl.VERTEX_ATTRIB_ARRAY_ENABLED))return;
    draws++;
   };
   gl.drawArrays=probe;
   try{Reflect.apply(originalDraw,renderer,[camera,scene,geometry,finish,object,group]);}
   finally{if(gl.drawArrays===probe)gl.drawArrays=issue;}
  };
  try{node.geometry=alternate;renderer.renderBufferDirect=tap;submit();}
  finally{
   if(renderer.renderBufferDirect===tap)renderer.renderBufferDirect=originalDraw;
   if(node.geometry===alternate)node.geometry=stock;
   gain.value=0;busy=false;if(deferred||!original())dispose();
  }
  if(draws!==1||slots!==1){dispose();submit();return false;}
  return true;
 };
 return Object.freeze({draw,dispose,stats:chart.stats});
}
