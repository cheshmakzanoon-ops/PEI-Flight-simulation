type Draw=(...args:any[])=>unknown;
type RenderPort<T extends Draw>={renderBufferDirect:T};
export type DrawResult='stock'|'painted'|'culled'|'fault';

/**
 * Replace one existing submission after its sort key was chosen. Keep the
 * original receiver untouched. This function owns exactly one submit even
 * on an invalid grant. Callers must not render a fallback frame again.
 */
export function scopedMaterialDraw<T extends Draw, M>(
 port:RenderPort<T>, submit:()=>void, owner:object, material:M,
 accepted:(args:Parameters<T>)=>boolean, canArm:()=>boolean,
 mainPass:(args:Parameters<T>)=>boolean=()=>true,
):DrawResult {
 if(!canArm()){submit();return 'stock';}
 const raw=port.renderBufferDirect;
 let seen=false,painted=false,fault=false;
 const wrapper=function(this:unknown,...args:Parameters<T>){
  if(args[4]===owner){
   if(!mainPass(args))return raw.apply(this,args);
   if(seen){fault=true;return raw.apply(this,args);}
   seen=true;
   if(accepted(args)){args[3]=material;painted=true;}
   else fault=true;
  }
  return raw.apply(this,args);
 } as T;
 port.renderBufferDirect=wrapper;
 try{submit();}
 finally{port.renderBufferDirect=raw;}
 return fault?'fault':painted?'painted':'culled';
}
