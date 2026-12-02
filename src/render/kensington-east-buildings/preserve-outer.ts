/** Detached one-owner layout. Never attaches to a world or changes any old row. */
import {BufferGeometry,BufferAttribute} from 'three';
import {prepareEastDetached} from './east-skin.ts';
import {describeMouths} from './facade-kit.ts';
const BASE=28686;
const parts=['position','normal','color','uv','facadeStyle','topFlag','eastLook']as const;
const F32=Math.fround;
function ok(pass:unknown,why:string) { if(!pass)throw new Error(why); }
function words(v:ArrayBufferView){return new Uint8Array(v.buffer,v.byteOffset,v.byteLength);}
export async function keepExactOuterFaces(stock:BufferGeometry){
 const old=await prepareEastDetached(stock);
 try{
  ok(old.sourceOnlyLiveCheck()&&old.candidateOnlyLiveCheck(),'detached reference geometry changed');
  const refs=parts.map(k=>old.geometry.getAttribute(k)as BufferAttribute), sign=refs.at(-1)!;
 type Catch=Readonly<Record<(typeof parts)[number],readonly number[]>>;
  const which:Array<number|Catch>=Array.from({length:BASE},(_,i)=>i),charts=[];
  for (const c of old.wholeLedger){
   const [a,b]=c.tailRows,start=which.length;
   const allHeads=[...(c.oldSideEaveY),...(c.oldSideToeY)];
   ok(c.sourceFront[1]-c.sourceFront[0]===6&&allHeads.every(Number.isFinite),'old front coordinates');
   for(let q=a;q<b;q+=3){
    const role=sign.getW(q);
    ok(role===sign.getW(q+1)&&role===sign.getW(q+2)&&Number.isInteger(role)&&role>=1&&role<=7,'one signed role per triangle required');
    if(role!==1)which.push(q,q+1,q+2);
   }
   ok(which.length-start===c.inboardTriangles*3,'tail selection disagrees with old cavities only');
   const mouths=describeMouths({
    width:c.widthM, toe:[c.oldSideToeY[0]-c.baseY,c.oldSideToeY[1]-c.baseY],
    eave:[c.oldSideEaveY[0]-c.baseY,c.oldSideEaveY[1]-c.baseY],
    claritySillLiftM:c.claritySillLiftM,availableInboardM:.34
   },c.pattern);
   const o=[c.fromToe[0],c.baseY,c.fromToe[2]] as const;
   const innerCatches=mouths.map(m=>{
    // Enlarge only the opaque panel behind the old pane/inner-return T
    // junction. No new sill, empty surround, outer wall or shallow picture.
    const l=m.left+.240-.05,r=m.right-.240+.05,b=m.sill+.274-.05,t=m.head-.221+.05;
    ok(l<r&&b<t&&.305<.34,'catch pane leaves known cavity');
    const dz=-.305;
    const p0=[[l,b],[r,b],[r,t],[l,t]];
    for(const j of [0,1,2,0,2,3]){
     const [u,v]=p0[j];
     const position=o.map((x,k)=>F32(x+u*c.faceAlong[k]+dz*c.sourcePlanNormal[k]+(k===1?v:0)));
     const W=u/c.widthM,a=c.oldSideToeY[0]-c.baseY,e=c.oldSideToeY[1]-c.baseY;
     const oldToe=a+(e-a)*W,oldHead=c.oldSideEaveY[0]-c.baseY+(c.oldSideEaveY[1]-c.oldSideEaveY[0])*W;
     which.push({position,normal:c.sourcePlanNormal.map(F32),color:[.081,.114,.130].map(F32),
      uv:[u,v-oldToe].map(F32),facadeStyle:[0],topFlag:[0],eastLook:[u,v-oldToe,oldHead-v,5].map(F32)});
    }
    return [l,b,r,t,dz].map(F32);
   });
   const count=which.length-start;
   charts.push(Object.freeze({...c,outerReplaced:0,trayRange:[start,which.length],catchTriangles:count/3-c.inboardTriangles,
    innerCatches,
    mouthOrigin:[c.fromToe[0],c.baseY,c.fromToe[2]],
    mouths:mouths.map(m=>[m.left,m.sill,m.right,m.head].map(F32))}));
  }
  ok(which.length===29334&&which.length-BASE===648,'wrong no-replacement draw budget');
  const g=new BufferGeometry();
  for(let j=0;j<parts.length;j++){
   const k=parts[j],ref=refs[j],stride=ref.itemSize;
   const b=k==='facadeStyle'?new Uint8Array(which.length*stride):new Float32Array(which.length*stride);
   for(let i=0;i<which.length;i++){
    const at=which[i];
    for(let l=0;l<stride;l++)b[i*stride+l]=typeof at==='number'?ref.array[at*stride+l]:at[k][l];
   }
   if(k!=='eastLook'){
    const src=words(stock.getAttribute(k).array),out=words(b);
    ok(src.every((n,l)=>n===out[l]),'old draw prefix changed at '+k);
   }else ok(b.subarray(0,BASE*stride).every(v=>v===0),'old look bank is not exact zero');
   const arr=new BufferAttribute(b,stride,false);
   g.setAttribute(k,arr);
  }
  // Exact old bounding values, not independently recomputed alternate
  // culling or bounds. The ofﬂine ray proof checks each new vertex interior.
  g.boundingSphere=stock.boundingSphere?.clone()??null;
  g.boundingBox=stock.boundingBox?.clone()??null;
  ok(g.index===null&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
   g.getAttribute('position').count===29334,'must remain one contiguous DrawArrays submission');
  return {g,charts,oldPhysicalDrawArrays:[0,BASE]as const,detachedPhysicalDrawArrays:[0,29334]as const,appendOnly:true as const,
    oldPrefixOrderUnchanged:true as const,sourceCurrent:old.sourceOnlyLiveCheck};
 }finally{old.geometry.dispose();}
}
