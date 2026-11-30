import {BufferAttribute,BufferGeometry,Group,Matrix4,Mesh,MeshStandardMaterial} from 'three';
import {authoredLotFacade,LOT_AUTHORED_TRIANGLES,LOT_OUTLINE_BUDGET,LOT_PALETTES} from './facade-art.ts';
import {ordinaryWallMesh} from './wall-mesh.ts';
import {ordinaryWindowWallFinish} from './lot-finish.ts';

type Trip=readonly [number,number,number];
type Sample=Readonly<{id:number;side:number;begin:number;ring:readonly Trip[];count:number}>;
export type LotManifest=Readonly<{owners:readonly Sample[];inputSHA:Readonly<Record<string,string>>}>;
const count=28_686,world=[1,0,0,0,0,1,0,0,0,0,1,0,-35005.16259676461,0,6886.095655302002,1] as const;
const layout=[['position',3],['normal',3],['uv',2],['color',3],['topFlag',1],['facadeStyle',1]] as const;
const raw=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const sha=async(a:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(a))),v=>v.toString(16).padStart(2,'0')).join('');
const targets=['85:2','85:3','132:3'];
const manifestSHA='2fe7ee01815a889383352441bcb1729ee7a28b8906fcd9f539d28f3848473562';
const same=(p:readonly number[],q:readonly number[])=>p.length===q.length&&p.every((v,i)=>Object.is(v,q[i]));

/** CPU builder for one scoped near-flight ordinary envelope workbench.
 * It makes no scene/clock mutations, adds no metadata to public rows and
 * never drops a native roof or neighboring atlas triangle. */
export async function buildKensingtonLotBatch(original:BufferGeometry,matrix:Matrix4,plan:LotManifest){
 if(!globalThis.crypto?.subtle||!(matrix instanceof Matrix4)||!same(matrix.elements,world)||original.index||original.indirect||
  original.groups.length||Object.keys(original.morphAttributes).length||Object.keys(original.attributes).length!==layout.length||
  original.drawRange.start!==0||original.drawRange.count!==Infinity||plan.owners.length!==3)return;
 if(!same(plan.owners.map(o=>o.id*16+o.side),[85*16+2,85*16+3,132*16+3])||
  !plan.owners.every((x,i)=>targets[i]===x.id+':'+x.side))return;
 if(await sha(new TextEncoder().encode(JSON.stringify(plan)))!==manifestSHA)return;
 const refs=layout.map(([name,size])=>{
  const a=original.getAttribute(name);
  if(!(a instanceof BufferAttribute)||a.itemSize!==size||a.count!==count||a.normalized||
   (name==='facadeStyle'?!(a.array instanceof Uint8Array):!(a.array instanceof Float32Array)))return;
  return {name,a,source:a.array,version:a.version,bytes:raw(a.array).slice()};
 });
 if(refs.some(x=>!x))return;
 const checked=refs as NonNullable<typeof refs[number]>[];
 const shape=()=>!original.index&&!original.indirect&&original.groups.length===0&&same(matrix.elements,world)&&
  checked.every(x=>original.getAttribute(x.name)===x.a&&x.a.array===x.source&&x.a.version===x.version&&!x.a.normalized);
 const all=await Promise.all(checked.map(x=>sha(x.bytes)));
 if(!shape()||!all.every((x,i)=>x===plan.inputSHA[checked[i].name])||checked.some(x=>!raw(x.source).every((v,i)=>v===x.bytes[i])))return;
 const points=checked[0].source,oldCap=checked[4].source,oldStyle=checked[5].source;
 const point=(i:number):Trip=>[points[i*3],points[i*3+1],points[i*3+2]];
 const sameXZ=(a:Trip,b:Trip)=>a[0]===b[0]&&a[2]===b[2];
 const excluded=new Set<number>();
 const bucket=()=>({p:[] as number[],n:[] as number[],c:[] as number[],chart:[] as number[],joinery:[] as number[]});
 const buckets={wall:bucket(),reveal:bucket(),glass:bucket()};
 let tris=0;const elevations=[];
 for(const row of plan.owners){
  const j=row.begin;
  if(!Number.isInteger(j)||j<0||j+6>=count||j%3||row.ring.length<4||row.ring.length>8)return;
  const [l,h,u,r]=[j,j+1,j+2,j+5].map(point);
  if(!same(l,point(j+3))||!same(u,point(j+4))||!sameXZ(l,h)||!sameXZ(u,r)||
   !sameXZ(row.ring[row.side],l)||!sameXZ(row.ring[(row.side+1)%row.ring.length],r))return;
  for(let i=j;i<j+6;i++){
   if(oldCap[i]||oldStyle[i]||excluded.has(i))return;
   excluded.add(i);
  }
  const area=row.ring.reduce((s,p,i)=>{const n=row.ring[(i+1)%row.ring.length];return s+p[0]*n[2]-p[2]*n[0];},0);
  if(!area)return;
  const widthM=Math.hypot(l[0]-r[0],l[2]-r[2]),eaveM=Math.min(h[1],u[1])-Math.max(l[1],r[1]);
  const decor=authoredLotFacade({id:row.id,side:row.side,widthM,toeL:l[1],toeR:r[1],eaveL:h[1],eaveR:u[1]});
  if(!decor)return;
  const mesh=ordinaryWallMesh({wall:{leftXZ:[l[0],l[2]],rightXZ:[r[0],r[2]],toeL:l[1],toeR:r[1],eaveL:h[1],eaveR:u[1],outward:area>0?1:-1},
    openings:decor.openings});
  if(!mesh||mesh.triangles!==decor.patchTris||mesh.roles.find(x=>x.role==='door')?.position.length||
    mesh.roles.find(x=>x.role==='sash')?.position.length!==18*decor.openings.length)return;
  tris+=mesh.triangles;
  elevations.push(Object.freeze({side:decor.sideKey,widthM,eaveM,triangles:mesh.triangles,
   areaM2:mesh.originalAreaM2,apertureM2:mesh.apertureAreaM2,openings:decor.openings}));
  const vx=(r[0]-l[0])/widthM,vz=(r[2]-l[2])/widthM,p=LOT_PALETTES[decor.lot];
  for(const v of mesh.roles){
   const key=v.role==='skin'?'wall':v.role==='sash'?'glass':'reveal',b=buckets[key];
   for(let k=0;k<v.position.length;k+=3){
    const X=v.position[k],Y=v.position[k+1],Z=v.position[k+2],along=(X-l[0])*vx+(Z-l[2])*vz;
    const t=along/widthM,toe=l[1]+(r[1]-l[1])*t,head=h[1]+(u[1]-h[1])*t;
    const aperture=key==='glass'?decor.openings[Math.floor(k/18)]:undefined;
    const role=key==='wall'?0:key==='reveal'?1:1+aperture!.leaves;
    b.chart.push(along,Y-toe,head-Y,role+8*decor.lot);
    if(aperture)b.joinery.push(along-aperture.left,Y-aperture.sillY,aperture.right-aperture.left,aperture.headY-aperture.sillY);
    else b.joinery.push(0,0,widthM,0);
    b.p.push(X,Y,Z);b.n.push(v.normal[k],v.normal[k+1],v.normal[k+2]);
    b.c.push(...(key==='glass'?p.paneLow:key==='reveal'?p.reveal:p.side));
   }
  }
 }
 if(excluded.size!==18||tris!==LOT_AUTHORED_TRIANGLES||tris>LOT_OUTLINE_BUDGET||!shape())return;
 const rest=new Uint16Array(count-excluded.size);
 for(let i=0,h=0;i<count;i++)if(!excluded.has(i))rest[h++]=i;
 const residual=new BufferGeometry();
 for(const x of checked)residual.setAttribute(x.name,x.a.clone());
 residual.setIndex(new BufferAttribute(rest,1));
 residual.boundingSphere=original.boundingSphere?.clone()??null;
 residual.boundingBox=original.boundingBox?.clone()??null;
 const group=new Group();group.matrixAutoUpdate=false;group.matrix.copy(matrix);group.visible=false;
 const resources:Array<readonly [BufferGeometry,MeshStandardMaterial]>=[];
 const lists=Object.values(buckets),g=new BufferGeometry(),m=new MeshStandardMaterial({vertexColors:true,roughness:.91,metalness:0});
 g.setAttribute('position',new BufferAttribute(Float32Array.from(lists.flatMap(r=>r.p)),3));
 g.setAttribute('normal',new BufferAttribute(Float32Array.from(lists.flatMap(r=>r.n)),3));
 g.setAttribute('color',new BufferAttribute(Float32Array.from(lists.flatMap(r=>r.c)),3));
 g.setAttribute('lotFacadeChart',new BufferAttribute(Float32Array.from(lists.flatMap(r=>r.chart)),4));
 g.setAttribute('lotJoineryChart',new BufferAttribute(Float32Array.from(lists.flatMap(r=>r.joinery)),4));
 g.computeBoundingSphere();ordinaryWindowWallFinish(m);
 const o=new Mesh(g,m);o.name='Kensington ordinary windows';group.add(o);resources.push([g,m]);
 let closed=false;
 return Object.freeze({group,residual,stockRows:count,removed:[...excluded].sort((a,b)=>a-b),tris,elevations:Object.freeze(elevations),nativeMaterialBuckets:group.children.length,still:()=>!closed&&shape(),
  dispose(){if(closed)return;closed=true;group.removeFromParent();group.clear();for(const [g,m]of resources){g.dispose();m.dispose();}residual.dispose();}});
}
