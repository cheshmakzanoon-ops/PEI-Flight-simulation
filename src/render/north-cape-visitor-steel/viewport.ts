import {PerspectiveCamera,Vector4,type WebGLRenderer} from 'three';

export function supportedVisitorViewport(w:number,h:number,dpr:number,aspect:number){
 return Number.isInteger(w)&&Number.isInteger(h)&&w>=960&&w<=1920&&h>=550&&h<=1200&&
  Number.isFinite(dpr)&&dpr>=1&&dpr<=1.5&&Number.isFinite(aspect)&&aspect>=1.48&&aspect<=1.82;
}
export function northCapeVisitorViewport(){
 const css=new Vector4(),actual=new Vector4(),reference=new PerspectiveCamera(53,1,.08,350000);
 let aspect=0;
 return (r:WebGLRenderer,c:PerspectiveCamera,gl:WebGL2RenderingContext)=>{
  const {drawingBufferWidth:w,drawingBufferHeight:h}=gl,q=r.getViewport(css),dpr=r.getPixelRatio(),ratio=q.z/q.w;
  if(!supportedVisitorViewport(w,h,dpr,ratio)||q.x!==0||q.y!==0||
     w!==Math.floor(q.z*dpr)||h!==Math.floor(q.w*dpr)||r.domElement.width!==w||r.domElement.height!==h||
     c.parent!==null||c.aspect!==ratio||c.zoom!==1||c.fov!==53||c.near!==.08||c.far!==350000||c.view!==null||c.filmOffset!==0)return false;
  const v=r.getCurrentViewport(actual);
  if(v.x!==0||v.y!==0||v.z!==w||v.w!==h)return false;
  if(aspect!==ratio){aspect=ratio;reference.aspect=ratio;reference.updateProjectionMatrix();}
  return c.projectionMatrix.elements.every((x,i)=>x===reference.projectionMatrix.elements[i]);
 };
}
