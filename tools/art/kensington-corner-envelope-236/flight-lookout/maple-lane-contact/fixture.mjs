import{readFileSync as read}from'node:fs';import{PlaneGeometry,Matrix4,BufferAttribute}from'three';
import{mapleRoadbedReceiver}from'./maple.ts';
import assert from'node:assert/strict';
const buf=k=>Uint8Array.from(read(process.env.FLOOR_LANES+'/ground-'+k+'.bin')).buffer;
export async function fixture(){
 const g=new PlaneGeometry(1,1,112,112).rotateX(-Math.PI/2);
 for(const [k,size]of [['position',3],['uv',2]])g.setAttribute(k,new BufferAttribute(new Float32Array(buf(k)),size));
 g.setIndex(new BufferAttribute(new Uint16Array(buf('index')),1));
 const pre=read('PRELOCK.json','utf8'),fit=read('FIT.json','utf8'),M=new Matrix4().fromArray(JSON.parse(fit).typedGroundMatrix);
 const q=await mapleRoadbedReceiver(g,M,fit,pre);
 assert(q,'physical Maple grade/closure/size gate');
 return {g,M,q,pre,fit};
}
