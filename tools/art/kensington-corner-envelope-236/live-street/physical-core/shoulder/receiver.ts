import {BufferAttribute,BufferGeometry,Float32BufferAttribute,type Matrix4} from 'three';
import {buildDetachedShoulder,type Fit} from './shoulder.ts';

const count=12769,nextName='shoulderChart',removed=[12196,12197] as const;
const exact=[1,0,0,0,0,1,0,0,0,0,1,0,-33511.66958390932,0,6568.609494547921,1] as const;
const E='33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa';
const P='bad335ec0dbf24b60b78439d60bf3ee278ffbc46946012942436699009e0c98b';
const U='ad45a06b38450170b20b3d76b1b5e60ed3c162a579f0b3361fe6013e3b66185a';
const equal=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const bytes=(x:ArrayBufferView)=>new Uint8Array(x.buffer,x.byteOffset,x.byteLength);
const sha=async(x:ArrayBufferView)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(bytes(x)))),n=>n.toString(16).padStart(2,'0')).join('');
const fkey=(v:readonly number[])=>v.map(Math.fround).join(',');

export const SHOULDER_RENDER_CONTRACT=Object.freeze({
 owner:'ground:10-12' as const,
 model:Object.freeze([...exact]),sourceP:P,sourceUV:U,sourceE:E,count,removedFacets:Object.freeze([...removed]),
 stockCommand:Object.freeze([4,75264,5123,0]),
 material:Object.freeze({kind:'original stock regular N112 terrain ShaderMaterial source plus optional shoulder chart',
  oldVertex:'82b0e70cfb51e1520b71a2ed51c58567aec062d3571606ee8a5d11ddfa9e1c48',
  oldFragment:'30d61f34a5807c0eacbfcb74333317438ca3a6d45f0ac4b1a2df260cc9947046',
  depthTest:true,depthWrite:true,depthFunc:515,blend:false,alphaCoverage:false,cull:true,cullFace:1029,frontFace:2305,
  scissor:false,offset:false,uniformGainStarts:0,neutral:'shader must execute literal original old chain'}),
 basis:'old ground model coordinates (not a separate world root)',geometricPhases:'stock original -> neutral F32 recut -> seated core -> exact original restore',
});

/** Candidate PREPARATION ONLY. The caller shall not reuse geometric replay
 * as live native owner or shader authorization. No ref mutation; independent
 * GPU ownership of both new variants is mandatory. */
export async function prepareShoulderReceiver(geometry:BufferGeometry,model:Matrix4,rawFit:string){
 if(!crypto?.subtle||!equal(model.elements,exact)||geometry.groups.length||geometry.indirect||
    Object.keys(geometry.morphAttributes).length||geometry.drawRange.start!==0||geometry.drawRange.count!==Infinity)return;
 const idx=geometry.index,p=geometry.getAttribute('position'),u=geometry.getAttribute('uv'),n=geometry.getAttribute('normal');
 if(!(idx instanceof BufferAttribute)||idx.itemSize!==1||idx.normalized||!(idx.array instanceof Uint16Array)||idx.count!==75264||
    !(p instanceof BufferAttribute)||p.itemSize!==3||p.normalized||!(p.array instanceof Float32Array)||p.count!==count||
    !(u instanceof BufferAttribute)||u.itemSize!==2||u.normalized||!(u.array instanceof Float32Array)||u.count!==count||
    (n&&(!(n instanceof BufferAttribute)||n.itemSize!==3||n.normalized||!(n.array instanceof Float32Array)||n.count!==count))||
    Object.keys(geometry.attributes).length!==(n?3:2))return;
 const pa=p.array,ua=u.array,ia=idx.array,na=n?.array,v=[p.version,u.version,idx.version,n?.version];
 const stockE=ia.slice(),stockP=pa.slice(),stockUV=ua.slice(),stockN=na?.slice() as Float32Array|undefined;
 const still=()=>equal(model.elements,exact)&&geometry.index===idx&&geometry.getAttribute('position')===p&&geometry.getAttribute('uv')===u&&
   geometry.getAttribute('normal')===n&&Object.keys(geometry.attributes).length===(n?3:2)&&!geometry.groups.length&&!geometry.indirect&&
   !Object.keys(geometry.morphAttributes).length&&geometry.drawRange.start===0&&geometry.drawRange.count===Infinity&&
   [p.version,u.version,idx.version,n?.version].every((x,i)=>x===v[i])&&p.array===pa&&u.array===ua&&idx.array===ia&&n?.array===na;
 const [a,b,c]=await Promise.all([sha(stockP),sha(stockUV),sha(stockE)]);
 if(a!==P||b!==U||c!==E||!still())return;
 const detached=await buildDetachedShoulder(rawFit);
 if(!detached||!still())return;
 const q=JSON.parse(rawFit) as Fit,k=q.geometryTransform,book=new Map<string,number>();
 for(const g of Object.values(q.ground))g.oldIndex.forEach((i,j)=>book.set(fkey(g.xyz[j]),i));
 const skip=new Set<number>(removed.flatMap(x=>[x*3,x*3+1,x*3+2]));
 const keep=Uint16Array.from(stockE.filter((_x,i)=>!skip.has(i)));
 if(keep.length!==75258||book.size!==4)throw Error('source terrain owner partial recut');
 function reanchor(g:BufferGeometry){
  const p=g.attributes.position,u=g.attributes.uv,t=g.attributes.shoulderChart,l=p.count,total=count+l;
  const pp=new Float32Array(total*3),uu=new Float32Array(total*2),tt=new Float32Array(total*3);
  pp.set(stockP);uu.set(stockUV);
  const nn=stockN?new Float32Array(total*3):undefined;if(nn&&stockN)nn.set(stockN);
  for(let j=0;j<l;j++){
   const row=[p.getX(j),p.getY(j),p.getZ(j)],i=count+j,old=book.get(fkey(row));
   if(old!==undefined){pp.set(stockP.subarray(old*3,old*3+3),i*3);uu.set(stockUV.subarray(old*2,old*2+2),i*2);}
   else{
    const v=k.basis.map((r,e)=>r.reduce((s,b,i)=>s+b*row[i],0)+k.historicalOrigin[e]-exact[12+e]);
    pp.set(v,i*3);uu.set([u.getX(j),u.getY(j)],i*2);
   }
   tt.set([t.getX(j),t.getY(j),t.getZ(j)],i*3);
  }
  for(let i=count;i<total;i+=3){
   const a=i*3,b=a+3,c=a+6,px=pp[b]-pp[a],py=pp[b+1]-pp[a+1],pz=pp[b+2]-pp[a+2],
     qx=pp[c]-pp[a],qy=pp[c+1]-pp[a+1],qz=pp[c+2]-pp[a+2];
   const nx=py*qz-pz*qy,ny=pz*qx-px*qz,nz=px*qy-py*qx,h=Math.hypot(nx,ny,nz);
   if(h===0)throw Error('reanchored stock-ground normal degeneracy');
   if(nn)for(let j=0;j<3;j++)nn.set([nx/h,ny/h,nz/h],a+j*3);
  }
  const e=new Uint16Array(keep.length+l);e.set(keep);
  for(let j=0;j<l;j++)e[keep.length+j]=count+j;
  const out=new BufferGeometry();out.setIndex(new BufferAttribute(e,1));out.setAttribute('position',new Float32BufferAttribute(pp,3));
  out.setAttribute('uv',new Float32BufferAttribute(uu,2));out.setAttribute(nextName,new Float32BufferAttribute(tt,3));
  if(nn)out.setAttribute('normal',new Float32BufferAttribute(nn,3));out.boundingSphere=geometry.boundingSphere?.clone()??null;
  if(!out.boundingSphere)out.computeBoundingSphere();
  return out;
 }
 const neutral=reanchor(detached.neutral),seated=reanchor(detached.candidate);
 const [neutralE,seatedE,keepE,neutralP,seatedP,neutralUV,seatedUV]=await Promise.all(
  [neutral.index!.array,seated.index!.array,keep,neutral.attributes.position.array,seated.attributes.position.array,
   neutral.attributes.uv.array,seated.attributes.uv.array].map(sha));
 detached.neutral.dispose();detached.candidate.dispose();
 if(!still()||!([pa,ua,ia].every((g,i)=>bytes(g).every((x,j)=>bytes([stockP,stockUV,stockE][i])[j]===x)))){neutral.dispose();seated.dispose();return;}
 return Object.freeze({modelAnchor:Object.freeze([...exact]),oldGeometry:geometry,neutral,seated,still,
  oldIndexCopy:()=>stockE.slice(),untouchedIndexWordsCopy:()=>keep.slice(),
  proof:Object.freeze({originalIndexSHA:E,untouchedIndexSHA:keepE,neutralIndexSHA:neutralE,seatedIndexSHA:seatedE,
   neutralPositionSHA:neutralP,seatedPositionSHA:seatedP,neutralUvSHA:neutralUV,seatedUvSHA:seatedUV,
   exactOriginalIndexWords:stockE.length,retainedOriginalIndexWords:keep.length,
   neutralIndexWords:neutral.index!.count,seatedIndexWords:seated.index!.count,sourceModel:SHOULDER_RENDER_CONTRACT.model,
   ...detached.proof}),
  dispose(){neutral.dispose();seated.dispose();}});
}
