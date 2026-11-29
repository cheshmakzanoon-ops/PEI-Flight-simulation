import * as T from 'three';
import {cedarSurface} from '../vendor/eaves/timber-surface.ts';
import type {V,XY} from './envelope.ts';

export type Part='substrate'|'shingles'|'slate'|'frame'|'soffit'|'pane'|'brace'|'iron';
export const partNames:Part[]=['substrate','shingles','slate','frame','soffit','pane','brace','iron'];
const TICO=new Map<number,T.Color>();
const tint=(n:number)=>{let o=TICO.get(n);if(!o){o=new T.Color(n);TICO.set(n,o)}return o};
export function color(n:number,x=1){return tint(n).clone().multiplyScalar(x);}
export const normal3=(a:V,b:V,c:V):V=>{
 const x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
 return [x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
};
export class Batch{
 readonly p:number[]=[];readonly uv:number[]=[];readonly c:number[]=[];
 tri(a:V,b:V,c:V,n:V,r:T.Color,xy:XY[]=[[0,0],[1,0],[1,1]]){
  const v=normal3(a,b,c);if(Math.hypot(...v)<1e-10)return;
  const direction=v[0]*n[0]+v[1]*n[1]+v[2]*n[2],Q=[a,b,c];if(Math.abs(direction)<1e-13)throw Error('Unoriented preview surface');
  for(const i of direction>0?[0,1,2]:[0,2,1]){this.p.push(...Q[i]);this.uv.push(...xy[i]);this.c.push(r.r,r.g,r.b);}
 }
 quad(a:V,b:V,c:V,d:V,n:V,r:T.Color,uv:XY[]=[[0,0],[1,0],[1,1],[0,1]]){
  this.tri(a,b,c,n,r,uv);this.tri(a,c,d,n,r,[uv[0],uv[2],uv[3]]);
 }
 geometry(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
  g.computeVertexNormals();g.computeBoundingSphere();if(!g.boundingSphere||!Number.isFinite(g.boundingSphere.radius))throw Error('Invalid typed studio batch');return g;
 }
}
export const seed=(i:number)=>{let t=Math.imul(i^(i>>>16),0x45d9f3b);t=Math.imul(t^(t>>>16),0x45d9f3b);return ((t^(t>>>16))>>>0)/4294967296;};
let library:Record<Part,T.Material>|undefined;
export function materials(){
 if(!library){
  const warm=cedarSurface(),worn=cedarSurface(true);
  const paint=(wood:typeof warm,r:number,s:number)=>new T.MeshStandardMaterial({vertexColors:true,...wood,roughness:r,normalScale:new T.Vector2(s,s)});
  library={substrate:new T.MeshStandardMaterial({vertexColors:true,roughness:.99}),shingles:paint(warm,.94,.28),slate:paint(warm,.92,.15),frame:paint(warm,.83,.20),soffit:paint(worn,.96,.28),brace:paint(warm,.88,.24),
  pane:new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.142,metalness:0,ior:1.50,specularIntensity:.82,clearcoat:.66,clearcoatRoughness:.126,envMapIntensity:1.10}),
  iron:new T.MeshStandardMaterial({vertexColors:true,roughness:.83,metalness:.25})};
 }
 return library;
}
