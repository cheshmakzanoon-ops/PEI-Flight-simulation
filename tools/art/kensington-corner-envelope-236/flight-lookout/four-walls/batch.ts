import {BufferAttribute,BufferGeometry,Group,Matrix4,Mesh,MeshStandardMaterial,FrontSide,LessEqualDepth}from'three';
import {OWNER_IDS,RANGE_TABLE,designFace}from'./design.ts';
import {portWall}from'./wall.ts';
import {portWallFinish}from'./finish.ts';
type P=readonly [number,number,number];
type Rect=readonly [P,P,P,P];
type Range=readonly [number,number];
type Wall=Readonly<{side:number;first:number;oldRect:Rect;width:number;minGround:number;maxGround:number;groundChord:Range;
 maxGroundChordErrorM:number;frozenStockProjectedCentres:number}>;
type Owner=Readonly<{id:number;row:Range;roof:Range;ring:readonly P[];outward:1|-1;faces:readonly Wall[]}>;
type Packet=Readonly<{q:string;stockRows:number;oldAnchor:P;inputSHA:Readonly<Record<string,string>>;
 removed:readonly number[];reservedV3:readonly number[];owners:readonly Owner[]}>;
export const OWNER_PACKET_SHA256='e6d3149d4459c220c26d840d89c931b735d258ba64b9bd20af896eca8d18ba99';
export const STOCK_ROWS=28686,AUTHORED_TRIANGLES=932,TRIANGLE_CEILING=1500;
export const OLD_MATRIX=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,-35005.16259676461,0,6886.095655302002,1]);
export const STOCK_LANES=Object.freeze([['position',3],['normal',3],['uv',2],['color',3],['topFlag',1],['facadeStyle',1]] as const);
export const V3_RESERVED=Object.freeze([5901,5902,5903,5904,5905,5906,5907,5908,5909,5910,5911,5912,8718,8719,8720,8721,8722,8723,
 ...Array.from({length:84},(_,i)=>15333+i)]);
const sha=async (b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(b))),i=>i.toString(16).padStart(2,'0')).join('');
const bytes=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const eq=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const binary=(a:Uint8Array,b:Uint8Array)=>a.byteLength===b.byteLength&&a.every((x,i)=>x===b[i]);
const shape=(g:BufferGeometry,m:Matrix4)=>m instanceof Matrix4&&eq(m.elements,OLD_MATRIX)&&!g.getIndex()&&!g.indirect&&g.groups.length===0&&
 !Object.keys(g.morphAttributes).length&&Object.keys(g.attributes).length===STOCK_LANES.length&&g.drawRange.start===0&&g.drawRange.count===Infinity;
/** SHA-exact original atlas fixture to authored walls only; no Scene
 * attachment, renderer loan, work on existing V3 resources or default path. */
export async function buildPortFacadeBatch(original:BufferGeometry,originalMatrix:Matrix4,source:string){
 if(!globalThis.crypto?.subtle||!shape(original,originalMatrix)||source.length>35000||
    await sha(new TextEncoder().encode(source))!==OWNER_PACKET_SHA256)return;
 const packet=JSON.parse(source) as Packet;
 if(packet.q!=='q032122'||packet.stockRows!==STOCK_ROWS||!eq(packet.owners.map(x=>x.id),OWNER_IDS)||
    !eq(packet.oldAnchor,OLD_MATRIX.slice(12,15))||!eq(packet.reservedV3,V3_RESERVED))return;
 const lanes=STOCK_LANES.map(([name,size])=>{
  const a=original.getAttribute(name);
  if(!(a instanceof BufferAttribute)||a.itemSize!==size||a.count!==STOCK_ROWS||a.normalized||
    (name==='facadeStyle'?!(a.array instanceof Uint8Array):!(a.array instanceof Float32Array)))return;
  return {name,a,array:a.array,version:a.version,raw:Uint8Array.from(bytes(a.array))};
 });
 if(lanes.some(x=>!x))return;
 const pins=lanes as NonNullable<typeof lanes[number]>[];
 const stockStill=()=>shape(original,originalMatrix)&&pins.every(k=>original.getAttribute(k.name)===k.a&&k.a.array===k.array&&
  k.a.version===k.version&&!k.a.normalized&&k.a.count===STOCK_ROWS);
 const h=await Promise.all(pins.map(x=>sha(x.raw)));
 if(!stockStill()||pins.some((x,i)=>h[i]!==packet.inputSHA[x.name]||!binary(bytes(x.array),x.raw)))return;
 const chunk={p:[] as number[],n:[] as number[],face:[] as number[],join:[] as number[]};
 const P0=pins[0].array,cap=pins[4].array,code=pins[5].array;
 const read=(k:number):P=>[P0[k*3],P0[k*3+1],P0[k*3+2]];
 const remove=new Set<number>(),roles=[];
 for(const body of packet.owners){
  const signed=body.outward;
  if((signed!==1&&signed!==-1)||body.ring.length<6||body.ring.length>10||body.roof[0]!==body.row[0]+body.ring.length*6||
     body.roof[1]!==body.row[1]||!body.ring.every((p,i)=>eq(p,read(body.row[0]+6*i))))return;
  for(let i=body.roof[0];i<body.roof[1];i++)if(!(cap[i]>0))return;
  for(const f of body.faces){
   const j=f.first,key=(body.id+'/'+f.side) as keyof typeof RANGE_TABLE;
   if(j!==RANGE_TABLE[key]||j!==body.row[0]+6*f.side||j+6>body.roof[0]||j%3||f.maxGroundChordErrorM>=.06)return;
   const [L,A,B,R]=[j,j+1,j+2,j+5].map(read) as unknown as Rect;
   if(!eq(L,read(j+3))||!eq(B,read(j+4))||!eq(L,body.ring[f.side])||!eq(R,body.ring[(f.side+1)%body.ring.length])||
      ![L,A,B,R].every((x,i)=>eq(x,f.oldRect[i])))return;
   const width=Math.hypot(R[0]-L[0],R[2]-L[2]);
   if(Math.abs(width-f.width)>1e-10||A[0]!==L[0]||A[2]!==L[2]||B[0]!==R[0]||B[2]!==R[2])return;
   for(let i=j;i<j+6;i++){
    if(cap[i]!==0||code[i]!==0||remove.has(i)||V3_RESERVED.includes(i))return;
    remove.add(i);
   }
   const art=designFace(body.id,f.side,width,f.maxGround,Math.min(A[1],B[1]));if(!art||key!==art.key)return;
   const w=portWall({rect:[L,A,B,R],ring:body.ring,style:art.style,side:f.side,outward:signed,
    surface:f.groundChord,visibleMin:f.maxGround,apertures:art.apertures});
   if(!w)return;
   const from=chunk.p.length/9;
   for(const lane of ['p','n','face','join'] as const)for(const v of w.data[lane])chunk[lane].push(v);
   const {data,...dims}=w;
   roles.push(Object.freeze({id:body.id,side:f.side,stockRange:Object.freeze([j,j+6]),controlRoof:Object.freeze([...body.roof]),
    authoredTriangleRange:Object.freeze([from,from+w.triangles]),art,oldProjectedCentres:f.frozenStockProjectedCentres,...dims}));
  }
 }
 const removed=Object.freeze([...remove].sort((a,b)=>a-b)),sum=chunk.p.length/9;
 if(roles.length!==10||removed.length!==60||!eq(removed,packet.removed)||sum!==AUTHORED_TRIANGLES||sum>TRIANGLE_CEILING||!stockStill())return;
 // Anchored only in this explicitly detached group. Exterior rail stays on
 // original position words; do not render beside unsuppressed old planes.
 const geo=new BufferGeometry();
 geo.setAttribute('position',new BufferAttribute(Float32Array.from(chunk.p),3));
 geo.setAttribute('normal',new BufferAttribute(Float32Array.from(chunk.n),3));
 geo.setAttribute('ptFacadeChart',new BufferAttribute(Float32Array.from(chunk.face),4));
 geo.setAttribute('ptJoineryChart',new BufferAttribute(Float32Array.from(chunk.join),4));
 geo.computeBoundingBox();geo.computeBoundingSphere();
 const mat=portWallFinish(new MeshStandardMaterial({vertexColors:false,side:FrontSide,roughness:.91,
  metalness:0,transparent:false,depthWrite:true,depthTest:true,depthFunc:LessEqualDepth}));
 const group=new Group();group.matrixAutoUpdate=false;group.matrix.copy(originalMatrix);group.visible=false;
 const mesh=new Mesh(geo,mat);mesh.name='Detached Kensington port four wall shells';group.add(mesh);group.matrixWorldNeedsUpdate=true;group.updateWorldMatrix(true,true);
 const indexCopy=(base:'stock'|'exact-v3-complement')=>{
  if(base!=='stock'&&base!=='exact-v3-complement')throw Error('unsupported existing complement');
  const removeQ=new Set([...removed,...(base==='exact-v3-complement'?V3_RESERVED:[])]);
  const a=new Uint16Array(STOCK_ROWS-removeQ.size);
  for(let i=0,j=0;i<STOCK_ROWS;i++)if(!removeQ.has(i))a[j++]=i;
  return a;
 };
 let closed=false;
 return Object.freeze({group,mesh,roles:Object.freeze(roles),removed,triangleCount:sum,authoredDraws:1,
  stockWorld:Array.from(originalMatrix.elements),indexCopy,
  still:()=>!closed&&stockStill(),
  dispose(){if(!closed){closed=true;group.removeFromParent();group.clear();geo.dispose();mat.dispose();}}});
}
