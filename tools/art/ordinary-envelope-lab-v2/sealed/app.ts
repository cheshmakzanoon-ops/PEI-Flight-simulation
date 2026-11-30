import * as THREE from 'three';
import {arms,fixedCamera,gainOf,H,isArm,isView,makeLab,screenFootprint,screenEligible,views,W,type Arm,type View} from './model.ts';

const canvas=document.querySelector<HTMLCanvasElement>('#world')!;
const status=document.querySelector<HTMLParagraphElement>('#status')!;
const chooseView=document.querySelector<HTMLSelectElement>('#view')!;
const chooseArm=document.querySelector<HTMLSelectElement>('#arm')!;
type LiveGL={currentProgram?:{program?:WebGLProgram}};
function launch(){
 if(THREE.REVISION!=='187')throw Error('This fixture pins Three r187');
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(1);renderer.setSize(W,H,false);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
 const gl=renderer.getContext();if(!(gl instanceof WebGL2RenderingContext))throw Error('WebGL 2 required');
 const raster={samples:gl.getParameter(gl.SAMPLES) as number,
  alphaBits:gl.getParameter(gl.ALPHA_BITS) as number,
  depthBits:gl.getParameter(gl.DEPTH_BITS) as number,context:gl.getContextAttributes(),
  rgbBits:[gl.getParameter(gl.RED_BITS),gl.getParameter(gl.GREEN_BITS),gl.getParameter(gl.BLUE_BITS)] as number[],
  DPR:1,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,three:THREE.REVISION};
 if(!renderer.capabilities.logarithmicDepthBuffer||raster.width!==W||raster.height!==H)throw Error('Unsupported lab raster');
 const lab=makeLab(),reports={} as Partial<Record<View,{subjects:ReturnType<typeof screenFootprint>,eligibleTriangles:ReturnType<typeof screenEligible>}>>;
 let shaderFault='',fatal='',observed:WebGLProgram|null=null,hits=0;
 renderer.debug.onShaderError=(driver,p,v,f)=>{
  shaderFault=[driver.getProgramInfoLog(p),driver.getShaderInfoLog(v),driver.getShaderInfoLog(f)].filter(Boolean).join('\n')||'Shader program refused';
 };
 lab.owner.onAfterRender=(_r,_s,_c,g,m)=>{
  if(g!==lab.owner.geometry||m!==lab.owner.material)throw Error('Original owner changed during paint');
  observed=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null;hits++;
  if(m===lab.coat&&observed&&gl.getProgramParameter(observed,gl.LINK_STATUS)){
   // Three resets VAO state after render(). Observe the actual currently submitted lane here.
   const lane=gl.getAttribLocation(observed,'owShellLane');
   if(lane<0||!gl.getParameter(gl.VERTEX_ARRAY_BINDING)||!gl.getVertexAttrib(lane,gl.VERTEX_ATTRIB_ARRAY_ENABLED)||
     !gl.getVertexAttrib(lane,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)||
     gl.getVertexAttrib(lane,gl.VERTEX_ATTRIB_ARRAY_SIZE)!==4||
     gl.getVertexAttrib(lane,gl.VERTEX_ATTRIB_ARRAY_TYPE)!==gl.FLOAT||
     gl.getVertexAttrib(lane,gl.VERTEX_ATTRIB_ARRAY_STRIDE)!==16||
     gl.getVertexAttrib(lane,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)!==false||
     gl.getVertexAttrib(lane,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)!==0)
    throw Error('Prototype shell lane absent or wrong native format');
  }
 };
 function paint(view:View,arm:Arm){
  if(!isView(view)||!isArm(arm))throw Error('Unknown fixed view or arm');
  if(fatal)throw Error(fatal);
  const {camera,crop,mpp}=fixedCamera(view),gain=gainOf(arm),material=gain===null?lab.stock:lab.coat;
  if(gain!==null)lab.coat.uniforms.peiEnvelopeLook.value=gain;
  lab.owner.material=material;
  lab.owner.geometry.setAttribute('owShellLane',arm==='inactive'?lab.deny:lab.roles.attribute);
  hits=0;observed=null;shaderFault='';
  try{
   renderer.render(lab.scene,camera);
   const property=renderer.properties.get(material) as LiveGL;
   const linked=property.currentProgram?.program,program:WebGLProgram|null=observed;
   if(shaderFault||hits!==1||!linked||program!==linked||!gl.getProgramParameter(linked,gl.LINK_STATUS))
    throw Error(shaderFault||'Missing actual linked original building submission');
   if(gain!==null){
    const u=gl.getUniformLocation(linked,'peiEnvelopeLook');
    if(u===null||gl.getUniform(linked,u)!==gain)throw Error('Prototype native gain disagrees');
   }
   if(gl.getError()!==gl.NO_ERROR)throw Error('Native WebGL error after exact draw');
   const geometry=reports[view]??(reports[view]={subjects:screenFootprint(lab,camera),eligibleTriangles:screenEligible(lab,camera)});
   return {view,arm,gain,lane:arm==='inactive'?'zero-carrier':'shared-role-carrier',raster,projection:camera.projectionMatrix.toArray(),viewMatrix:camera.matrixWorldInverse.toArray(),
    modelMatrix:lab.owner.matrixWorld.toArray(),eye:camera.position.toArray(),crop,metresPerPixelAtAim:mpp,
    drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,...geometry,
    wallMaterial:'original-generic-shadermaterial',viewScaleEvidenceOnly:true};
  }catch(e){
   fatal=e instanceof Error?e.message:String(e);
   lab.owner.material=lab.stock;lab.coat.uniforms.peiEnvelopeLook.value=0;
   lab.owner.geometry.setAttribute('owShellLane',lab.roles.attribute);
   try{renderer.render(lab.scene,camera);}catch{/* Only the first fatal diagnostic is authoritative. */}
   status.textContent='Lab held: '+fatal;throw Error(fatal);
  }
 }
 // First untouched original paint before compiling either prototype arm.
 let report=paint('near','original');
 const api={get ready(){return fatal==='';},get error(){return fatal;},get current(){return report;},
  views:Object.keys(views),arms,
  set(view:View,arm:Arm){
   report=paint(view,arm);chooseView.value=report.view;chooseArm.value=report.arm;
   status.textContent=report.view+' · '+report.arm+' · '+report.metresPerPixelAtAim.toFixed(2)+' m/px at aim · '+raster.samples+' raster samples';
   return report;
  },
 };
 (window as Window&{ordinaryWallLab?:typeof api}).ordinaryWallLab=Object.freeze(api);
 status.textContent='Ready · original first paint';
 chooseView.addEventListener('change',()=>{if(isView(chooseView.value)&&isArm(chooseArm.value))api.set(chooseView.value,chooseArm.value);});
 chooseArm.addEventListener('change',()=>{if(isView(chooseView.value)&&isArm(chooseArm.value))api.set(chooseView.value,chooseArm.value);});
}
try{launch();}
catch(e){
 const error=e instanceof Error?e.message:String(e);
 (window as Window&{ordinaryWallLab?:{ready:false;error:string}}).ordinaryWallLab=Object.freeze({ready:false,error});
 status.textContent='Lab held: '+error;
}
