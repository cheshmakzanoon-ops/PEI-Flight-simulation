/** Builds an orthographic documentary detail atlas entirely from original authored Three geometry. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';

const [srcRaw,out]=process.argv.slice(2),src=resolve(srcRaw);
const [{buildSourisTownHall},{makeStoneTile,palettes},{DATUM}]=await Promise.all(
  ['hall.ts','materials.ts','survey.ts'].map(p=>import(pathToFileURL(join(src,p)).href)));
const model=buildSourisTownHall({textured:false,frontGable:false,rearSurvey:false});
assert.equal(model.userData.planOwner,'q130331/72');
const w=512,h=544,u0=-4.45,u1=4.45,y0=12.58,y1=21.69;
const baseZ=-.755,endZ=.045,dx=(u1-u0)/w,dy=(y1-y0)/h;
const bg=new Uint8Array(w*h*4),rol=new Uint8Array(w*h),d=new Float64Array(w*h);
d.fill(-Infinity);
const family=['wall','trim','wood','glass','shadow','foundation'];
const cols=family.map(r=>palettes[r].colour);
const plate=family.map(r=>makeStoneTile(r,256));
const source={};const mod=i=>i-Math.floor(i);
const cord=(a,i)=>a.getComponent?Array.from({length:a.itemSize},(_,k)=>a.getComponent(i,k)):Array.from(a.array.slice(i*a.itemSize,(i+1)*a.itemSize));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const roll=(U,V,T,m)=>{
 if(!T)return cols[m];
 const s=T.size;
 const x=mod(U*T.repeat[0])*s-.5,y=mod(V*T.repeat[1])*s-.5,x0=Math.floor(x),y0=Math.floor(y);
 const at=(a,b,c)=>T.maps[(((b+s)%s)*s+(a+s)%s)*4+c];
 return [0,1,2].map(k=>{
  const a=at(x0,y0,k)+(at(x0+1,y0,k)-at(x0,y0,k))*(x-x0);
  const b=at(x0,y0+1,k)+(at(x0+1,y0+1,k)-at(x0,y0+1,k))*(x-x0);
  return a+(b-a)*(y-y0);
 });
};
for(const m of model.children){
 const role=family.indexOf(m.name);
 if(role<0)continue;
 const g=m.geometry,P=g.attributes.position,C=g.attributes.color,T=g.attributes.uv,N=g.attributes.normal;
 assert(!g.index&&P.count%3===0&&P.count===T.count);
 let drawn=0;
 for(let i=0;i<P.count;i+=3){
  const [a,b,c]=[i,i+1,i+2].map(k=>{const q=cord(P,k);q[1]+=DATUM;return q;});
  const n=cord(N,i);
  const e=orient(a,b,c);
  // Read only streetward surfaces of the existing lower two tiers.
  // Zero-area orthographic sides, roof, hidden/back faces or rays finishing
  // behind the registered facade depth never contribute.
  if(n[2]<=.002||Math.abs(e)<1e-12||Math.max(a[2],b[2],c[2])<baseZ||Math.min(a[2],b[2],c[2])>endZ)continue;
  const pp=[a,b,c];
  const loX=clamp(Math.ceil((Math.min(...pp.map(t=>t[0]))-u0)/dx-.5),0,w-1);
  const hiX=clamp(Math.floor((Math.max(...pp.map(t=>t[0]))-u0)/dx-.5),0,w-1);
  const loY=clamp(Math.ceil((y1-Math.max(...pp.map(t=>t[1])))/dy-.5),0,h-1);
  const hiY=clamp(Math.floor((y1-Math.min(...pp.map(t=>t[1])))/dy-.5),0,h-1);
  const [t0,t1,t2]=[i,i+1,i+2].map(k=>cord(T,k)),[c0,c1,c2]=[i,i+1,i+2].map(k=>cord(C,k)[0]);
  for(let iy=loY;iy<=hiY;iy++)for(let ix=loX;ix<=hiX;ix++){
   const p=[u0+(ix+.5)*dx,y1-(iy+.5)*dy],bc0=orient(b,c,p)/e,bc1=orient(c,a,p)/e,bc2=1-bc0-bc1;
   if(Math.min(bc0,bc1,bc2)<-1e-10)continue;
   const z=a[2]*bc0+b[2]*bc1+c[2]*bc2,k=iy*w+ix;
   if(z<baseZ||z>endZ||z<=d[k]+1e-8)continue;
   d[k]=z;rol[k]=role+1;drawn++;
   const q=roll(t0[0]*bc0+t1[0]*bc1+t2[0]*bc2,t0[1]*bc0+t1[1]*bc1+t2[1]*bc2,plate[role],role);
   const gain=.96+.20*(z-endZ),shade=clamp(gain*(c0*bc0+c1*bc1+c2*bc2),.66,1.10);
   for(let ax=0;ax<3;ax++)bg[k*4+ax]=Math.round(clamp(q[ax]*Math.pow(shade,1/2.2),0,255));
  }
 }
 source[m.name]={originalTriangles:P.count/3,rasterWrites:drawn};
}
const blend=(lo,hi,x)=>{const q=clamp((x-lo)/(hi-lo),0,1);return q*q*(3-2*q);};
const hits={};let covered=0;
for(let iy=0;iy<h;iy++)for(let ix=0;ix<w;ix++){
 const k=iy*w+ix,Y=y1-(iy+.5)*dy,U=u0+(ix+.5)*dx;
 if(!rol[k])continue;
 const cap=blend(y0+.04,y0+.40,Y)*(1-blend(y1-.35,y1-.025,Y))*(1-blend(4.08,4.27,Math.abs(U)));
 if(cap<=0){rol[k]=0;continue;}
 bg[k*4+3]=Math.round(cap*255);
 if(!bg[k*4+3]){rol[k]=0;continue;}
 covered++; const r=family[rol[k]-1];hits[r]=(hits[r]??0)+1;
}
for(const r of ['wall','trim','wood','glass'])assert(hits[r]>700,r);
assert(covered>w*h*.72&&covered<w*h*.97);
for(let iy=0;iy<h;iy++)for(let ix=0;ix<w;ix++){
 const k=iy*w+ix;
 // Fill fully transparent RGB with the local median-ish sandstone; no
 // dark premultiplication crown at the maturity fade and no added opacity.
 if(!bg[k*4+3])bg.set([133,87,63],k*4);
}
const sha=x=>createHash('sha256').update(x).digest('hex');
const meta={w,h,localU:[u0,u1],absoluteY:[y0,y1],localStreetwardZ:[baseZ,endZ],
 scope:'Original model lower two tiers only; not an observed photo, original roof, stairs, side or rear, current paint, or new street geometry. No imported image.',
 layers:family,hits,covered,source,bytes:{rgba:sha(bg),roles:sha(rol)}};
writeFileSync(join(out,'front.rgba'),bg);writeFileSync(join(out,'front.roles'),rol);
writeFileSync(join(out,'bake.json'),JSON.stringify(meta,null,2)+'\n');
for(const m of model.children){m.geometry.dispose();m.material.dispose();}
console.log(JSON.stringify(meta,null,2));
