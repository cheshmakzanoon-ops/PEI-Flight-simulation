/** Reads the already updated real camera at the original sorted Q, not a screenshot, clock or pose setter. */
import type {Camera,PerspectiveCamera} from 'three';
import {ROOM} from './room-plan.generated.ts';
const degrees=180/Math.PI,finite=Number.isFinite;
export type Pose=Readonly<{x:number;y:number;z:number;fx:number;fy:number;fz:number}>;
function eased(low:number,high:number,x:number):number{
 if(x<=low)return 0;if(x>=high)return 1;
 const u=(x-low)/(high-low);
 return u*u*u*(10+u*(6*u-15)); // C2 shoulders with exact zero and one.
}
const profile=ROOM.profile;
const bounded=(a:readonly [number,number],b:readonly [number,number],s:number)=>eased(a[0],b[0],s)*(1-eased(b[1],a[1],s));
export function worldRoofGain(p:Pose):number{
 const {x,y,z,fx,fy,fz}=p;
 if(!finite(x)||!finite(y)||!finite(z)||!finite(fx)||!finite(fy)||!finite(fz))return 0;
 const dx=x-ROOM.originXZ[0],dz=z-ROOM.originXZ[1];
 const s=dx*ROOM.travel[0]+dz*ROOM.travel[1];
 const long=bounded(profile.station.outer,profile.station.plateau,s);
 if(long===0)return 0;
 const lateral=Math.abs(dx*ROOM.across[0]+dz*ROOM.across[1]);
 const lateralWeight=1-eased(profile.across.full,profile.across.zero,lateral);
 if(lateralWeight===0)return 0;
 const height=bounded(profile.eyeHeight.outer,profile.eyeHeight.plateau,y);
 if(height===0)return 0;
 const flat=Math.hypot(fx,fz),aim=fx*ROOM.viewYawXZ[0]+fz*ROOM.viewYawXZ[1];
 if(!(flat>.9&&flat<=1.001&&aim>0))return 0;
 const pit=Math.atan2(-fy,flat)*degrees;
 const zWeight=bounded(profile.pitchDegrees.outer,profile.pitchDegrees.plateau,pit);
 if(zWeight===0)return 0;
 const yaw=Math.atan2(Math.abs(fx*ROOM.viewYawXZ[1]-fz*ROOM.viewYawXZ[0]),aim)*degrees;
 const aimWeight=1-eased(profile.yawDegrees.full,profile.yawDegrees.zero,yaw);
 return Math.max(0,Math.min(1,Math.fround(long*lateralWeight*height*zWeight*aimWeight)));
}
export function gainOnCurrentChase(camera:Camera):number{
 const c=camera as PerspectiveCamera;
 if(c.isPerspectiveCamera!==true||c.parent!==null||!c.matrixAutoUpdate||!c.matrixWorldAutoUpdate||
    c.scale.x!==1||c.scale.y!==1||c.scale.z!==1||c.up.x!==0||c.up.y!==1||c.up.z!==0)return 0;
 const m=c.matrixWorld.elements,p=c.projectionMatrix.elements;
 if(!finite(m[1]!)||Math.abs(m[1]!)>1e-9||m[12]!==c.position.x||m[13]!==c.position.y||m[14]!==c.position.z||
    ROOM.p32.some((v,i)=>!Object.is(v,Math.fround(p[i]!))))return 0;
 return worldRoofGain({x:m[12]!,y:m[13]!,z:m[14]!,fx:-m[8]!,fy:-m[9]!,fz:-m[10]!});
}
