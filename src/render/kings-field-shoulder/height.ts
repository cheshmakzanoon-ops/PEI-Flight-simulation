/** A ground query over the actual sewn art triangles, with no native-grid read at flight time. */
export type FarmSamples={p:Float32Array;faces:Uint16Array;weight:Float32Array;old:ReadonlyArray<readonly [number,number,number,number,number,number,number,number]>;end:ReadonlyArray<number>};
export interface FarmSample{y:number;old:number;weight:number}
export function fieldHeight(a:FarmSamples){
 const n=a.p.length/3,faceCount=a.faces.length/3;
 if(n!==2789||faceCount!==5560||a.weight.length!==n||a.old.length!==9||a.end.length!==9)return;
 // Never sample caller-owned mutable point/weight buffers after authorization.
 const p=a.p.slice(),faces=a.faces.slice(),weight=a.weight.slice(),end=Array.from(a.end),old=a.old.map(c=>[...c]);
 if(!Number.isInteger(n)||!n||n>3000||faceCount!==5560||old.length!==9||end.length!==9||end[8]!==faceCount||weight.length!==n||
    !p.every(Number.isFinite)||!weight.every(z=>z>=0&&z<=1)||faces.some(v=>v>=n)||
    old.some(row=>row.length!==8||!row.every(Number.isFinite)||row[0]>=row[2]||row[1]>=row[3])||
    end.some((v,i)=>!Number.isInteger(v)||v<=0||v>faceCount||(i&&v<=end[i-1])))return;
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 for(let k=0;k<n;k++){l=Math.min(l,p[3*k]);r=Math.max(r,p[3*k]);t=Math.min(t,p[3*k+2]);b=Math.max(b,p[3*k+2]);}
 // 4 m bins separate broad faces from the narrow original 2 m stock ring. No full 5,560-face scans.
 const nx=Math.max(1,Math.ceil((r-l)/4)),nz=Math.max(1,Math.ceil((b-t)/4));if(nx*nz>8192)return;
 const codes=Array.from({length:nx*nz},()=>[]as number[]),parent=new Uint8Array(faceCount);let j=0;
 const cx=(x:number)=>Math.max(0,Math.min(nx-1,Math.floor((x-l)*nx/(r-l))));
 const cz=(z:number)=>Math.max(0,Math.min(nz-1,Math.floor((z-t)*nz/(b-t))));
 for(let f=0;f<faceCount;f++){
  if(f>=end[j])j++;parent[f]=j;
  const i=faces[3*f]*3,h=faces[3*f+1]*3,k=faces[3*f+2]*3;
  const ux=p[h]-p[i],uz=p[h+2]-p[i+2],vx=p[k]-p[i],vz=p[k+2]-p[i+2];if(!(ux*vz-vx*uz<-.0001))return;
  const x0=cx(Math.min(p[i],p[h],p[k])),x1=cx(Math.max(p[i],p[h],p[k]));
  const z0=cz(Math.min(p[i+2],p[h+2],p[k+2])),z1=cz(Math.max(p[i+2],p[h+2],p[k+2]));
  for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++)codes[iz*nx+ix].push(f);
 }
 const offsets=new Uint16Array(codes.length+1);const count=codes.reduce((n,q)=>n+q.length,0),maximumBin=codes.reduce((n,q)=>Math.max(n,q.length),0);
 if(count>=65536||maximumBin>96)return;const fs=new Uint16Array(count);
 for(let k=0,d=0;k<codes.length;k++){offsets[k]=d;fs.set(codes[k],d);d+=codes[k].length;}offsets[codes.length]=count;
 function sample(x:number,z:number):FarmSample|undefined{
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<l||x>r||z<t||z>b)return;
  const k=cz(z)*nx+cx(x);
  for(let e=offsets[k];e<offsets[k+1];e++){
   const f=fs[e],ai=faces[3*f],bi=faces[3*f+1],ci=faces[3*f+2],i=ai*3,h=bi*3,j=ci*3;
   const s=x-p[i],v=z-p[i+2],ax=p[h]-p[i],az=p[h+2]-p[i+2],bx=p[j]-p[i],bz=p[j+2]-p[i+2],det=ax*bz-bx*az;
   const aa=(s*bz-v*bx)/det,bb=(ax*v-az*s)/det;if(aa< -1e-9||bb< -1e-9||aa+bb>1+1e-9)continue;
   const y=p[i+1]+aa*(p[h+1]-p[i+1])+bb*(p[j+1]-p[i+1]),w=Math.max(0,Math.min(1,weight[ai]+aa*(weight[bi]-weight[ai])+bb*(weight[ci]-weight[ai])));
   const [x0,z0,x1,z1,tl,tr,br,bl]=old[parent[f]],u=(x-x0)/(x1-x0),d=(z-z0)/(z1-z0);
   const sY=u+d<=1?tl+(tr-tl)*u+(bl-tl)*d:br+(bl-br)*(1-u)+(tr-br)*(1-d);
   return {y,old:sY,weight:w};
  }
 }
 const contact=(lx:number,lz:number,stock:number,land:boolean,runway:boolean)=>{
  if(!land||runway||!Number.isFinite(stock))return stock;
  const a=sample(lx,lz);if(!a||a.weight<=0)return stock;if(a.weight===1)return a.y;
  return a.y+(1-a.weight)*(stock-a.old);
 };
 return{sample,contact,lookupBytes:parent.byteLength+fs.byteLength+offsets.byteLength,cells:nx*nz,maximumBin,ownedArrayBytes:p.byteLength+faces.byteLength+weight.byteLength};
}
