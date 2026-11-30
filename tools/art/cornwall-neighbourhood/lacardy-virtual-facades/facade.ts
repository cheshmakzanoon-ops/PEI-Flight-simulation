/** Original Lacardy Dr façade studies, not measured openings or a live mount. */
import {BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute,ShapeUtils,Vector2,MeshStandardMaterial,Mesh,Color,FrontSide} from 'three';
import {SIGNED} from './owners.generated.ts';

type V=[number,number,number];type Quad=[V,V,V,V];type Ring=[number,number,number,number];
type Role='main'|'base'|'belt'|'head'|'sideJamb'|'stoneSill'|'casement'|'glaze'|'stile';
const code:Record<Role,number>={main:1,base:2,belt:3,head:4,sideJamb:5,stoneSill:6,casement:7,glaze:8,stile:9};
type Hole={box:Ring;panes:number;stileFactor?:number;glazeTone:number;trimM:number;variant:'wide'|'tall'|'pair'};
type Wall={id:71|85;layers:readonly [number,Role][];holes:Hole[];depths:[number,number,number];pigments:Record<Role,number>;inboardRoomM:number};
/** Coordinates U and Y above higher original toe are metres, not survey. Window coordinates are designs. No door geometry. */
const authored:Wall[]=[
 {id:71,layers:[[1.13,'base'],[1.29,'belt'],[3.66,'main'],[3.86,'belt'],[6.75,'main'],[Infinity,'head']],
 holes:[
  {box:[1.44,1.48,4.36,3.16],panes:2,stileFactor:.57,glazeTone:1.12,trimM:.175,variant:'wide'},
  {box:[9.62,1.64,11.33,3.04],panes:1,glazeTone:.94,trimM:.157,variant:'tall'},
  {box:[1.80,4.38,3.14,6.10],panes:1,glazeTone:1.01,trimM:.157,variant:'tall'},
  {box:[5.23,4.24,8.12,6.18],panes:2,stileFactor:.46,glazeTone:1.03,trimM:.178,variant:'pair'},
  {box:[10.12,4.43,11.64,6.13],panes:1,glazeTone:.98,trimM:.154,variant:'tall'}
 ],depths:[-.085,-.163,-.239],inboardRoomM:.24,
 pigments:{main:0xb19679,base:0x837465,belt:0xb8a58a,head:0xa6947b,sideJamb:0x8e806d,stoneSill:0xbcab8e,casement:0xcbb99a,glaze:0x586970,stile:0x8c897e}},
 {id:85,layers:[[1.06,'base'],[1.22,'belt'],[3.63,'main'],[3.83,'belt'],[6.27,'main'],[6.49,'belt'],[8.98,'main'],[Infinity,'head']],
 holes:[
  {box:[1.23,1.39,4.37,3.30],panes:2,stileFactor:.43,glazeTone:1.07,trimM:.189,variant:'wide'},
  {box:[7.29,1.58,9.90,3.10],panes:2,stileFactor:.61,glazeTone:.94,trimM:.174,variant:'wide'},
  {box:[1.56,4.11,2.92,5.97],panes:1,glazeTone:.98,trimM:.166,variant:'tall'},
  {box:[5.01,4.29,8.56,6.00],panes:3,glazeTone:1.13,trimM:.175,variant:'pair'},
  {box:[1.88,6.89,3.48,8.62],panes:1,glazeTone:1.10,trimM:.155,variant:'tall'},
  {box:[6.52,7.16,8.66,8.60],panes:2,stileFactor:.55,glazeTone:.99,trimM:.161,variant:'pair'}
 ],depths:[-.096,-.181,-.267],inboardRoomM:.267,
 pigments:{main:0x8d9b93,base:0x686e65,belt:0xa0aaa0,head:0x87968d,sideJamb:0x77877e,stoneSill:0xb3b5a6,casement:0xc1c3ae,glaze:0x526768,stile:0x848d80}}
];
type Pin=(typeof SIGNED.owners)[number];
type Lane='position'|'uv'|'color'|'topFlag'|'facadeStyle'|'normal';
export type SourceFaces = ReadonlyArray<{readonly i:number; readonly lanes:Readonly<{[Q in Lane]: ArrayLike<number>}>}>;
const kinds=['position','normal','uv','color','topFlag','facadeStyle'] as const;
export function originalProof():SourceFaces{return SIGNED.owners.map(({i,old:o})=>({i,lanes:{position:Float32Array.from(o.position),normal:Float32Array.from(o.normal),uv:Float32Array.from(o.uv),color:Float32Array.from(o.color),topFlag:Float32Array.from(o.topFlag),facadeStyle:Uint8Array.from(o.facadeStyle)}}));}
function explain(a:unknown,msg:string):asserts a{if(!a)throw Error('Lacardy: '+msg);}
function matches(proofs:SourceFaces){
 if(proofs.length!==2)return false;
 return SIGNED.owners.every((o,i)=>proofs[i].i===o.i&&kinds.every(k=>{
  const a=proofs[i].lanes[k],b=o.old[k];
  return ((k==='facadeStyle'&&a instanceof Uint8Array)||(k!=='facadeStyle'&&a instanceof Float32Array))&&a.length===b.length&&b.every((p,j)=>Object.is(p,a[j]));
 }));
}
function face(P:readonly number[]):V[]{return Array.from({length:P.length/3},(_,i)=>[P[i*3],P[i*3+1],P[i*3+2]]);}
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function corners(a:Ring,d=0):Quad{return[[a[0],a[1],d],[a[2],a[1],d],[a[2],a[3],d],[a[0],a[3],d]];}
const adjust=(r:Ring,x:number,lo:number,hi:number):Ring=>[r[0]+x,r[1]+lo,r[2]-x,r[3]-hi];
const area=(a:Ring)=>(a[2]-a[0])*(a[3]-a[1]);
const inside=(a:Ring,b:Ring)=>a[0]>b[0]&&a[1]>b[1]&&a[2]<b[2]&&a[3]<b[3];
export function makeLacardyFaces(original:SourceFaces){
 if(!matches(original))return;
 const p:number[]=[],rgb:number[]=[],roles:number[]=[],own:number[]=[],chart:number[]=[],report=[] as {
   own:number;edge:number;original:readonly number[];vertexSpan:[number,number];stations:{widthM:number;topM:number;toeA:number;toeB:number;meanHeightM:number;rigidBuryRange:readonly number[]};
   cavities:{outer:Ring;final:Ring;setbackM:number;glassProbes:[number,number][];glassTriangles:number;paneCount:number}[];
 }[];
 for(const [j,s] of authored.entries()){
  const o=SIGNED.owners[j] as Pin;explain(s.id===o.i&&o.streetFace===(s.id===71?0:2),'unexpected id or side');
  const z=face(o.old.position), A=z[0],B=z[5], e=z[1][1], bot=Math.max(A[1],B[1]), W=Math.hypot(B[0]-A[0],B[2]-A[2]);
  const t:V=[(B[0]-A[0])/W,0,(B[2]-A[2])/W],n:V=[t[2],0,-t[0]];
  explain(W===o.typedLocalWholeExtentM||Math.abs(W-o.typedLocalWholeExtentM)<1e-12,'width changed');
  explain(dot(n,z[1].map((_,k)=>o.old.normal[k]) as V)>.999999,'physical normal');
  const world=([u,y,d]:V):V=>{
   if(d===0&&u===0)return [A[0],y,A[2]];
   if(d===0&&u===W)return [B[0],y,B[2]];
   return [A[0]+u*t[0]+d*n[0],y,A[2]+u*t[2]+d*n[2]];
  };
  const shade=(v:V,r:Role,boost:number)=>{
   const [x,y,d]=v,H=y-bot;
   const tint=new Color(s.pigments[r]);
   const grain=Math.sin(x*.53+.39*j)*.019+Math.cos(x*.26+H*.59+j*2)*.019;
   const fall=(r==='glaze'?.86+H/(e-bot)*.229:1+grain+Math.min(Math.max(H,0),2)*.013);
   const b=tint.multiplyScalar(Math.max(.6,Math.min(1.31,fall*boost)));
   return [b.r,b.g,b.b];
  };
  function tri(F:[V,V,V],r:Role,scale=1,want=n){
   const vv=F.map(v=>world(v).map(Math.fround) as V);
   const nn=cross(sub(vv[1],vv[0]),sub(vv[2],vv[0]));
   const sn=dot(nn,want);
   explain(Number.isFinite(sn)&&Math.abs(sn)>5e-9,'zero area or wrong normal');
   const k=sn>0?[0,1,2]:[0,2,1];
   for(const h of k){const v=F[h];explain(v[0]>=0&&v[0]<=W&&v[2]<=0&&v[2]>=-s.inboardRoomM,'closed station/footprint');
    p.push(...vv[h]);chart.push(...v);rgb.push(...shade(v,r,scale));roles.push(code[r]);own.push(o.i);}
  }
  const q=(Q:Quad,r:Role,l=1,want=n)=>{tri([Q[0],Q[1],Q[2]],r,l,want);tri([Q[0],Q[2],Q[3]],r,l,want);};
  function rim(a:Quad,b:Quad,role:(i:number)=>Role,shade:(i:number)=>number){
   for(let i=0;i<4;i++){const k=(i+1)%4;q([a[i],a[k],b[k],b[i]],role(i),shade(i));}
  }
  let rowPos=p.length/3, lim=NaN;
  const holes=s.holes.map(O=>({...O,box:[O.box[0],O.box[1]+bot,O.box[2],O.box[3]+bot] as Ring}));
  const used=new Set<Hole>();
  // Contiguous bands of original opaque plane; each has simple hole loops
  // cut by the r187 polygon tessellator rather than putting glass over stock.
  for(const [relative,role] of s.layers){
   const next=Math.min(bot+relative,e);
   const A0=Number.isNaN(lim)?A[1]:lim,B0=Number.isNaN(lim)?B[1]:lim;
   explain(A0<next&&B0<next,'nonascending panel chart');
   const wall:Quad=[[0,A0,0],[W,B0,0],[W,next,0],[0,next,0]];
   const hs=holes.filter(h=>h.box[1]>Math.max(A0,B0)&&h.box[3]<next);
   for(const h of hs){
    explain(!used.has(h)&&area(h.box)>1.4&&h.box[0]>.8&&h.box[2]<W-.8&&h.box[1]>o.historicalFloor.maxAbsoluteGroundY+.40,'aperture outside historical grade/rails');
    for(const h2 of hs)if(h!==h2)explain(h.box[2]<=h2.box[0]||h2.box[2]<=h.box[0],'overlapping aperture');
    used.add(h);
   }
   const rimPts=hs.map(h=>corners(h.box));const v2=(x:V)=>new Vector2(x[0],x[1]);
   const all=[...wall,...rimPts.flat()];
   const Q=ShapeUtils.triangulateShape(wall.map(v2),rimPts.map(a=>a.map(v2)));
   explain(Q.length>0,'empty panel');
   for(const f of Q)tri([all[f[0]],all[f[1]],all[f[2]]],role);
   lim=next;
  }
  explain(lim===e&&used.size===holes.length,'holes or original perimeter not completely owned');
  const cavities=[];
  for(const h of holes){
   const A=h.box,F=adjust(A,.054,.058,.055),G=adjust(F,h.trimM,.162,.113),D=adjust(G,.037,.033,.031);
   explain(inside(D,G)&&inside(G,F)&&inside(F,A)&&area(D)>1.,'invalid stepped frame');
   const rr0=corners(A),rr1=corners(F,s.depths[0]),rr2=corners(G,s.depths[0]),rr3=corners(D,s.depths[2]);
   rim(rr0,rr1,i=>i===0?'stoneSill':'sideJamb',i=>[1.03,.98,.92,1.02][i]);
   rim(rr1,rr2,i=>i===0?'stoneSill':'casement',i=>[.99,1.00,.91,.98][i]);
   rim(rr2,rr3,i=>i===0?'stoneSill':'sideJamb',i=>[.89,.73,.74,.86][i]);
   const div:number[]=[];
   for(let i=1;i<h.panes;i++)div.push(D[0]+(D[2]-D[0])*(h.panes===2?(h.stileFactor??.5):[.29,.67][i-1]));
   const d=s.depths[2],a=s.depths[1],sw=h.variant==='pair'?.174:.145;
   const glassProbes:[number,number][]=[];
   let lo=D[0];
   for(const cut of [...div,Infinity]){
    const hi=Math.min(cut-sw*.5,D[2]);
    explain(hi-lo>.30,'glazing too narrow below optic budget');
    q(corners([lo,D[1],hi,D[3]],d),'glaze',h.glazeTone*(glassProbes.length%2===0?1:.89));
    glassProbes.push([(lo+hi)*.5,D[1]*.55+D[3]*.45]);
    if(!Number.isFinite(cut))break;
    const u=cut+sw*.5;explain(u<D[2],'stile exceeds room');
    // The stile top meets the sloped inner jamb at both ends for
    // its entire depth; no duplicate caps at the shared matte surface.
    const k=(a-s.depths[0])/(d-s.depths[0]);
    const low=G[1]+(D[1]-G[1])*k, high=G[3]+(D[3]-G[3])*k;
    q(corners([hi,low,u,high],a),'stile',.98);
    q([[hi,D[1],d],[hi,low,a],[hi,high,a],[hi,D[3],d]],'sideJamb',.86,[-t[0],0,-t[2]]);
    q([[u,low,a],[u,D[1],d],[u,D[3],d],[u,high,a]],'sideJamb',.89,t);
    lo=u;
   }
   cavities.push({outer:A,final:D,setbackM:-d,glassProbes,glassTriangles:2*glassProbes.length,paneCount:glassProbes.length});
  }
  report.push({own:o.i,edge:o.streetFace,original:o.vertexSpan,vertexSpan:[rowPos,p.length/3],
   stations:{widthM:W,topM:e,toeA:A[1],toeB:B[1],meanHeightM:e-(A[1]+B[1])*.5,rigidBuryRange:o.historicalFloor.burialMinMaxM},
   cavities});
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('color',new Float32BufferAttribute(rgb,3));
 g.setAttribute('_apertureRole',new Uint8BufferAttribute(roles,1));g.setAttribute('_ownerSlot',new Uint8BufferAttribute(own,1));
 // The floating chart is CPU-readable provenance; it need not be uploaded
 // or included in a production shader. It is not a private parcel ID.
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const m=new MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.83,metalness:.015,side:FrontSide,depthWrite:true,
  transparent:false,opacity:1});
 m.name='Original matte paint, stone and opaque sky-tinted glazing approximation';
 const mesh=new Mesh(g,m);mesh.name='Two original virtual Lacardy wall façades, detached';
 return {mesh,chart:Float64Array.from(chart),faces:report,roles:code,triangles:p.length/9,oneMaterialOneDraw:true,stockOtherWallsAndCapNotInStudy:true as const};
}
