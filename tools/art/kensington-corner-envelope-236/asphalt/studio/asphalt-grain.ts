/** Original repeatable local-metres mortar/stone field, authored here XYZ-independent. */
import {DataTexture,RGBAFormat,UnsignedByteType,NoColorSpace,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three';
export const atlasSize=256,grainPeriodM=3.2;
const cells=53,w=atlasSize;
const mod=(a:number,n:number)=>((a%n)+n)%n;
const in01=(x:number)=>Math.max(0,Math.min(1,x));
const k=(a:number,b:number,x:number)=>{let s=in01((x-a)/(b-a));return s*s*(3-2*s);};
export function asphaltHash(i:number,j:number,seed:number){
 let x=(Math.imul(i|0,1597334677)^Math.imul(j|0,3812015801)^seed)>>>0;
 x=Math.imul(x^(x>>>16),2146121005)>>>0;
 x=Math.imul(x^(x>>>15),2221713035)>>>0;
 return ((x^(x>>>16))>>>8)/16777216;
}
export function asphaltValue(x:number,y:number,seed:number){
 const a=Math.floor(x),b=Math.floor(y),u=k(0,1,x-a),v=k(0,1,y-b);
 const c=asphaltHash(a,b,seed),d=asphaltHash(a+1,b,seed),e=asphaltHash(a,b+1,seed),f=asphaltHash(a+1,b+1,seed);
 return (c+(d-c)*u)*(1-v)+(e+(f-e)*u)*v;
}
function profile(points:number){
 const xx=(points%w+.5)*cells/w,yy=(Math.floor(points/w)+.5)*cells/w,ix=Math.floor(xx),iy=Math.floor(yy);
 let d=Infinity,amp=.5,tone=.5;
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  const I=ix+i,J=iy+j,a=mod(I,cells),b=mod(J,cells);
  const dx=xx-(I+.5+.52*(asphaltHash(a,b,18267)-.5)),dy=yy-(J+.5+.52*(asphaltHash(a,b,9267247)-.5));
  const angle=2*Math.PI*asphaltHash(a,b,62313),s=Math.sin(angle),c=Math.cos(angle);
  const vx=dx*c+dy*s,vy=dy*c-dx*s;
  const wide=.41+.23*asphaltHash(a,b,5442893),thin=.27+.24*asphaltHash(a,b,6654303);
  const varied=Math.hypot(vx/wide,vy/thin)+.090*Math.abs(vx*vy)*13;
  if(varied<d){d=varied;amp=asphaltHash(a,b,62891);tone=asphaltHash(a,b,957626);}
 }
 const s=1-k(.39,1.12,d),embed=1-k(.68,1.32,d);
 const bit=asphaltHash(points%w,Math.floor(points/w),393173);
 const q=.5 + (.36*(tone-.5)+.135)*s-.125*(1-embed)+.13*(bit-.5);
 return [in01(q),(.00029+.00083*amp)*s+.00006*(bit-.5),in01(.24+.54*embed+.19*(bit-.5))] as const;
}
export function asphaltTextureBytes(){
 const h=new Float32Array(w*w),a=new Uint8Array(w*w*4);
 for(let i=0;i<h.length;i++){
  const q=profile(i);a[i*4]=Math.round(q[0]*255);h[i]=q[1];a[i*4+3]=Math.round(q[2]*255);
 }
 // Tangent gradient stored around the exact 128 neutral code. Texture rows
 // go toward positive V, same orientation used by the compiled chart.
 const dx=grainPeriodM/w,slope=.15;
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
  const i=y*w+x,at=(u:number,v:number)=>h[mod(v,w)*w+mod(u,w)];
  const mark=(p:number,q:number)=>Math.round(128+127*Math.max(-1,Math.min(1,-(p-q)/(2*dx*slope))));
  a[i*4+1]=mark(at(x+1,y),at(x-1,y));a[i*4+2]=mark(at(x,y+1),at(x,y-1));
 }
 return a;
}
export function asphaltAtlas(){
 const bytes=asphaltTextureBytes(),texture=new DataTexture(bytes,w,w,RGBAFormat,UnsignedByteType);
 texture.name='PEI original illustrative clean bound aggregate · nonphotographic';
 texture.colorSpace=NoColorSpace;texture.flipY=false;
 texture.wrapS=texture.wrapT=RepeatWrapping;
 texture.anisotropy=8;texture.magFilter=LinearFilter;texture.minFilter=LinearMipmapLinearFilter;texture.generateMipmaps=true;
 texture.unpackAlignment=1;texture.needsUpdate=true;
 return {texture,bytes};
}
