import {Matrix4,Vector4} from 'three';
/** Conservative device-pixel bounds of the finite shader domain. Clip in
 * homogeneous space first, especially when a corner is behind the camera.
 * Input is the ordered corners around the sea-plane parallelogram. */
export function waterShadowAperture(corners:readonly (readonly [number,number])[],sea:number,clip:Matrix4,width:number,height:number,pad=4){
 if(corners.length!==4||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||
    !Number.isFinite(sea)||!clip.elements.every(Number.isFinite)||!Number.isSafeInteger(pad)||pad<3)return;
 let poly=corners.map(([x,z])=>new Vector4(x,sea,z,1).applyMatrix4(clip));
 if(poly.some(p=>![p.x,p.y,p.z,p.w].every(Number.isFinite)))return;
 for(let plane=0;plane<6;plane++){
  const next:Vector4[]=[],d=(a:Vector4)=>a.w+(plane&1?-1:1)*a.getComponent(plane>>1);
  for(let j=0;j<poly.length;j++){
   const a=poly[j],b=poly[(j+1)%poly.length],u=d(a),v=d(b);
   if(u>=0)next.push(a);
   if((u>=0)!==(v>=0))next.push(a.clone().lerp(b,Math.min(1,Math.max(0,u/(u-v)))));
  }
  poly=next;if(!poly.length)return;
 }
 if(poly.some(p=>p.w<=0||!Number.isFinite(1/p.w)))return;
 let l=width,r=0,b=height,t=0;
 for(const p of poly){
  const x=width*(p.x/p.w*.5+.5),y=height*(p.y/p.w*.5+.5);
  l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);
 }
 if(r<l||t<b)return;
 l=Math.max(0,Math.floor(l)-pad);b=Math.max(0,Math.floor(b)-pad);
 r=Math.min(width,Math.ceil(r)+pad);t=Math.min(height,Math.ceil(t)+pad);
 return new Vector4(l,b,r-l,t-b);
}
