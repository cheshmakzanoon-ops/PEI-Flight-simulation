import * as THREE from 'three';
import {makeDaltonMaterials} from './dalton-material.ts';
type XZ=readonly [number,number];
export type MappedEntry={lower:XZ;upper:XZ;groundM:number};
type Plane=readonly [number,number,number];
const U: XZ=[.29094165,.95674080], V:XZ=[-.95674080,.29094165];
const dot=(a:XZ,b:XZ)=>a[0]*b[0]+a[1]*b[1];
/** Draft exterior features from three UPEI views. No photo pixels or official marks. */
export function daltonQuadDetails(ring:readonly XZ[],planes:readonly Plane[],floor:readonly number[],m=makeDaltonMaterials(),entry?:MappedEntry) {
 const g=new THREE.Group();g.name='Dalton Heritage Quad façade, authored';
 g.rotation.y=Math.atan2(-U[1],U[0]);
 const uv=ring.map(p=>[dot(p,U),dot(p,V)] as const);
 function wallAt(x:number) {
  const hits:number[]=[];
  for(let i=0;i<uv.length;i++){
   const a=uv[i],b=uv[(i+1)%uv.length];
   if((x>=a[0]&&x<b[0])||(x>=b[0]&&x<a[0]))hits.push(a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0]));
  }
  if(hits.length<2)throw Error('unseated Dalton quad feature');
  return Math.max(...hits);
 }
 const h=(x:number,z:number)=>Math.min(...planes.map(([at,a,b])=>at+a*(x*U[0]+z*V[0])+b*(x*U[1]+z*V[1])));
 function box(kind:keyof typeof m,x:number,y:number,z:number,w:number,b:number,d:number){
  const shape=new THREE.BoxGeometry(w,b,d);
  if(kind==='brick'||kind==='slate'){
   const lane=shape.getAttribute('uv');
   for(let i=0;i<lane.count;i++){
    const face=Math.floor(i/4),u=face<2?d:w,v=face===2||face===3?d:b;
    lane.setXY(i,lane.getX(i)*u,lane.getY(i)*v);
   }
  }
  const o=new THREE.Mesh(shape,m[kind]);o.position.set(x,y,z);g.add(o);return o;
 }
 const panel=(kind:keyof typeof m,a:XZ,b:XZ,t:number,y:number,w:number,height:number,depth:number,forward:number)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  const mesh=box(kind,a[0]+dx*t-forward*dz/l,y,a[1]+dz*t+forward*dx/l,w,height,depth);
  mesh.rotation.y=Math.atan2(-dz,dx);
  return mesh;
 };
 const pane=(x:number,y:number,z:number,w:number,height:number)=>{
    box('frame',x,y,z,w,height,.082);
    box('glass',x,y,z+.055,w-.136,height-.14,.036);
    box('frame',x,y-.09,z+.075,w-.11,.061,.046);
 };
 // The winter photo gives five distinct gabled roof dormers from left to right.
 // Dimensions are authored estimates, not survey dimensions or exact joinery.
 const faceDatum=Math.min(...uv.slice(21,31).map(([x,z])=>h(x,z)))-.12;
 const dormerXs=[-13.6,-7.2,-.85,5.55,13.05];
 for(const x of dormerXs) {
  const w=1.32,s=.82,depth=1.9;
  const z=Math.min(wallAt(x-w),wallAt(x),wallAt(x+w))-.18, y=h(x,z);
  const e=y+2.37,peak=e+s,bz=z-depth;
  const bottom=y-.21;
  box('brick',x,(bottom+e)*.5,z,w*2,e-bottom,.21);
  const yLow=faceDatum-.35, seat=wallAt(x)+.085;
  const depthToPier=seat-z+.13;
  if(depthToPier<1.25&&y-yLow>.13){
   box('brick',x,(y-.030+yLow)*.5,z+(depthToPier-.13)*.5,w*2,y-.030-yLow,depthToPier);
   for(const side of [-1,1])
    box('brick',x+side*(w-.095),(yLow+e)*.5,z+(depthToPier-.13)*.5,.19,e-yLow,depthToPier);
  }
  for(const side of [-1,1])box('brick',x+side*(w-.056),(bottom+e)*.5,z-depth*.5,.112,e-bottom,depth);
  box('brick',x,(bottom+e)*.5,bz,w*2,e-bottom,.11);
  const items=[[-w,e,z],[w,e,z],[0,peak,z],[-w,e,bz],[w,e,bz],[0,peak,bz]];
  const facets=[0,1,2,3,5,4,0,2,5,0,5,3,2,1,4,2,4,5];
  const ps=new Float32Array(facets.flatMap(i=>[x+items[i][0],items[i][1],items[i][2]]));
  const us=new Float32Array(facets.flatMap(i=>[items[i][0],items[i][2]]));
  const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.BufferAttribute(ps,3));b.setAttribute('uv',new THREE.BufferAttribute(us,2));
  b.computeVertexNormals();b.addGroup(0,6,0);b.addGroup(6,12,1);
  g.add(new THREE.Mesh(b,[m.brick,m.slate]));
  pane(x-.43,y+1.04,z+.133,.69,1.48);pane(x+.43,y+1.04,z+.133,.69,1.48);
 }
 // Major period cue: a restrained central masonry portal and stone stair.
 const doorXs=entry?.upper[0]??-.82, d=wallAt(doorXs);
 const nearby=uv.map((p,i)=>[Math.abs(p[0]-doorXs)+Math.abs(p[1]-d)*2,floor[i]]).sort((a,b)=>a[0]-b[0]).slice(0,2);
 const base=entry?.groundM??((nearby[0][1]+nearby[1][1])*.5+.61);
 const rise=1.46,steps=entry?10:9;
 const topZ=entry?.upper[1]??d+.2, lowerZ=entry?.lower[1]??d+.2+steps*.265;
 const tread=entry?(lowerZ-topZ)/steps:.265;
 const stepX=(z:number)=>doorXs+((entry?.lower[0]??doorXs)-doorXs)*(z-topZ)/(lowerZ-topZ);
 if(!(topZ>d&&tread>.18&&tread<.51&&topZ-d<2.4))throw Error('unseated mapped stair');
 const deckY=base+rise-.09;
 const landing=topZ-d;
 if(entry){
  box('stone',doorXs,deckY,d+landing*.5,2.52,.18,landing+.01);
  for(const side of [-1,1])box('brick',doorXs+side*1.12,base+rise*.48,d+landing*.5,.27,rise*.96,landing);
 }else box('stone',doorXs,deckY,d+.08,2.52,.18,.36);

 for(let j=0;j<steps;j++){
  const y=rise*(j+1)/steps;
  const z=topZ+(steps-j-.5)*tread;
  box('stone',stepX(z),base+y*.5,z,2.51,y,tread+.007);
 }

 box('frame',doorXs,base+rise+1.23,d+.064,1.65,2.46,.128);
 pane(doorXs-.38,base+rise+1.37,d+.135,.61,1.5);pane(doorXs+.38,base+rise+1.37,d+.135,.61,1.5);
 for(const i of [-1,1]){
  const x=doorXs+i*1.08;
  box('stone',x,base+rise+1.28,d+.27,.43,2.67,.62);
  box('stone',x,base+rise+2.65,d+.32,.54,.16,.66);
  box('stone',x,base+rise+.116,d+.31,.51,.245,.65);
  for(let j=0;j<steps;j++){
   const y=rise*(j+1)/steps+.16, z=topZ+(steps-j-.5)*tread;
   box('brick',stepX(z)+i*1.27,base+y*.5,z,.24,y,tread+.007);
   box('stone',stepX(z)+i*1.27,base+y,z,.30,.105,tread+.009);
  }
 }
 box('stone',doorXs,base+rise+2.79,d+.29,2.62,.28,.61);
 box('stone',doorXs,base+rise+2.96,d+.31,2.75,.095,.62);
 // Outward geometric volume, not a painted dark square: three angular,
 // two-storey bays with masonry surrounds, dark reveals, sills and brackets.
 const bayStations=[-9.1,entry?doorXs:-.9,9.2];
 for(const [index,x]of bayStations.entries()){
  const a=wallAt(x), width=index===1?2.52:2.37, y=base+4.82, y2=base+11.61;
  const pL: XZ=[x-width*.5,a-.17],qL:XZ=[x-width*.5+.39,a+.63];
  const qR: XZ=[x+width*.5-.39,a+.63],pR:XZ=[x+width*.5,a-.17];
  for(const [j,[v,w]] of [[pL,qL],[qL,qR],[qR,pR]].entries()){
   const n=Math.hypot(w[0]-v[0],w[1]-v[1]),inner=j===1?n-.29:n-.25;
   const closed=(kind:keyof typeof m,t:number,top:number,bot:number,wide:number,depth:number,front=0)=>
     panel(kind,v,w,t,(top+bot)*.5,wide,top-bot,depth,front);
   closed('stone',.5,y+.20,y-.11,n+.06,.17,.012);
   closed('stone',.5,y2+.11,y2-.12,n+.05,.16,.012);
   closed('brick',.5,y2-.12,base+10.02,n,.24,-.09);
   closed('brick',.5,base+8.44,base+6.99,n,.24,-.09);
   closed('brick',.5,base+5.42,y+.20,n,.24,-.09);
   for(const [cy,ht] of [[base+6.19,1.52],[base+9.22,1.52]]){
    // Complete opaque window whole; the original blank backing is behind the deep bay.
    const wb=cy-ht/2,wt=cy+ht/2,stile=(n-inner)*.5;
    closed('stone',stile/(2*n),wt+.028,wb-.044,stile+.018,.22,-.006);
    closed('stone',1-stile/(2*n),wt+.028,wb-.044,stile+.018,.22,-.006);
    closed('frame',.5,wt+.044,wb-.038,inner,.09,-.035);
    closed('glass',.5,wt-.07,wb+.08,inner-.066,.044,.01);
    closed('frame',.5,cy-.02,cy-.086,inner-.06,.056,.05);
    closed('stone',.5,wb+.02,wb-.102,n+.09,.23,.011);
    closed('stone',.5,wt+.13,wt+.025,n+.05,.18,.014);
   }
  }
  for(let ledge=0;ledge<3;ledge++){
   const u=.62*(1-ledge*.23);
   box('stone',x,y-.15-ledge*.16,a+.08+u*.25,width*.87-ledge*.22,.162,u);
  }
 }
 // The dark eave and its narrow muted belt give the ground-facing wall
 // the continuous level read visible at the quad, under the independent measured cap.
 const solder:number[]=[],seams:number[]=[];
 const push=(a:number[],b:number[],c:number[],out:readonly [number,number])=>{
  const cross=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]));
  for(const v of (cross.x*out[0]+cross.z*out[1]>0?[a,b,c]:[a,c,b])){
   solder.push(...v);seams.push(v[0],v[1]);
  }
 };
 const cw=uv.reduce((s,a,i)=>{const b=uv[(i+1)%uv.length];return s+a[0]*b[1]-b[0]*a[1];},0);
 const unitOut=(i:number):XZ=>{
  const a=uv[(i+uv.length)%uv.length],b=uv[(i+1+uv.length)%uv.length];
  const x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z),s=cw>0?1:-1;
  return [s*z/l,-s*x/l];
 };
 const over=(i:number):XZ=>{
  const a=unitOut(i-1),b=unitOut(i),q=[a[0]+b[0],a[1]+b[1]] as const;
  const l=Math.hypot(...q),d=Math.max(.56,(q[0]*b[0]+q[1]*b[1])/l);
  return l<.001?[0,0]:[q[0]*.31/(l*d),q[1]*.31/(l*d)];
 };
 for(let i=21;i<30;i++){
  const a=uv[i],b=uv[i+1],k=over(i),n=over(i+1),N=unitOut(i);
  const Y=faceDatum,x0=a[0]+k[0],x1=b[0]+n[0],z0=a[1]+k[1],z1=b[1]+n[1];
  const y0=h(a[0],a[1])+.015,y1=h(b[0],b[1])+.015;
  const A=[x0,Y,z0],B=[x1,Y,z1],C=[x1,y1,z1],D=[x0,y0,z0];
  push(A,B,C,N);push(A,C,D,N);
  // Close the underside and join it to the original geometry.
  const E=[a[0],Y,a[1]],F=[b[0],Y,b[1]];
  if(cw>0){for(const v of [E,B,A,E,F,B]){solder.push(...v);seams.push(v[0],v[2]);}}
  else{for(const v of [E,A,B,E,B,F]){solder.push(...v);seams.push(v[0],v[2]);}}
  const I=[a[0],y0,a[1]],J=[b[0],y1,b[1]];
  const top=(p:number[],q:number[],r:number[])=>{
   const ay=(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]);
   for(const v of (ay>0?[p,q,r]:[p,r,q])){solder.push(...v);seams.push(v[0],v[2]);}
  };
  top(I,D,C);top(I,C,J);
  if(i===21){push(E,D,A,[-N[1],N[0]]);push(E,I,D,[-N[1],N[0]]);}
  if(i===29){push(F,B,C,[N[1],-N[0]]);push(F,C,J,[N[1],-N[0]]);}
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz), p=a[0]<b[0]?a:b,q=a[0]<b[0]?b:a;
  if(l>.35&&Math.abs(dx)>l*.65)panel('stone',p,q,.5,Y-.27,l,.092,.18,.027);
 }
 const skirt=new THREE.BufferGeometry();
 skirt.setAttribute('position',new THREE.Float32BufferAttribute(solder,3));
 skirt.setAttribute('uv',new THREE.Float32BufferAttribute(seams,2));
 skirt.computeVertexNormals();g.add(new THREE.Mesh(skirt,m.slate));
 // Same entrance outlined in historical and current imagery: painted iron
 // posts and angled handrail on the left and right edges of the stair.
 const near=entry?topZ+.08:d+.28,far=entry?lowerZ+.01:d+steps*tread+.21;
 const railMat=m.frame;
 const rail=(x:number,y:number,z:number,yy:number,zz:number,r:number)=>{
  const P=new THREE.Vector3(x+stepX(z)-doorXs,y,z),Q=new THREE.Vector3(x+stepX(zz)-doorXs,yy,zz),axis=Q.clone().sub(P);
  const obj=new THREE.Mesh(new THREE.CylinderGeometry(r,r,axis.length(),5,1),railMat);
  obj.position.copy(P).lerp(Q,.5);obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());g.add(obj);
 };
 for(const x of [doorXs-1.21,doorXs+1.21]){
  rail(x,base+rise+.88,near,base+.88,far,.027);
  for(let t=0;t<7;t++){
   const k=t/6,z=near+(far-near)*k,y=base+rise*(1-k);
   rail(x,y+.05,z,y+.9,z,.018);
  }
 }
 // Photo-read room groups: broad lower bays and upper paired openings around the central portal.
 // These closed-back study inserts do not cut the source wall or imply a modeled interior.
 const bands=[
  {y:3.23,w:.91,h:1.47,x:[-15.5,-12.83,-9.82,-7.18,-4.32,1.65,4.42,8.42,11.51,15.10]},
  {y:6.36,w:.91,h:1.48,x:[-7.08,-4.65,-1.03,1.58,4.38,8.37,11.51]},
  {y:9.48,w:.94,h:1.53,x:[-10.1,-7.02,-.96,4.57,8.46,11.6]}
 ];
 for(const {y,w,h:height,x:stations} of bands) for(const x of stations){
  const z=wallAt(x);
  if(y>4.5&&bayStations.some(p=>Math.abs(p-x)<1.68))continue;
  if(Math.max(Math.abs(wallAt(x-w*.49)-z),Math.abs(wallAt(x+w*.49)-z))>.30)continue;
  pane(x,base+y,z+.059,w,height);
  box('stone',x,base+y+height*.5+.057,z+.054,w+.16,.126,.18);
  box('stone',x,base+y-height*.5-.046,z+.067,w+.19,.106,.20);
 }
 // Low cellar transoms distinguish the brick plinth from open lawn.
 for(const x of [-13.45,-10.2,-7.6,-4.3,3.9,7.3,12.3,15.1]){
  const z=wallAt(x);
  if(Math.max(Math.abs(wallAt(x-.39)-z),Math.abs(wallAt(x+.39)-z))>.3)continue;
  pane(x,base+.59,z+.05,.88,.61);
  box('stone',x,base+.91,z+.05,.97,.10,.19);
 }
 for(const x of [-15.3,-4.5,4.16,15.36]){
  const z=wallAt(x),y=base+10.55;
  const stamp=(kind:keyof typeof m,rad:number,n:number,h:number)=>{
   const k=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,h,14,1),m[kind]);
   k.rotation.x=Math.PI*.5;k.position.set(x,y,z+n);g.add(k);
  };
  stamp('stone',.43,.061,.119);stamp('brick',.325,.143,.051);
 }
 const batches=new Map<THREE.Material,{p:number[];n:number[];uv:number[]}>();
 const p=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3();
 for(const child of g.children){
  if(!(child instanceof THREE.Mesh))throw Error('unexpected Dalton detail draw');
  const M=child.material as THREE.Material|THREE.Material[],G=child.geometry as THREE.BufferGeometry;
  const P=G.getAttribute('position'),N=G.getAttribute('normal'),UV=G.getAttribute('uv'),I=G.index;
  child.updateMatrix();nm.getNormalMatrix(child.matrix);
  const ranges=Array.isArray(M)?G.groups:[{start:0,count:I?.count??P.count,materialIndex:0}];
  for(const r of ranges){
   const use=Array.isArray(M)?M[r.materialIndex!]:M;
   if(!use)throw Error('missing Dalton authored material lane');
   let b=batches.get(use);if(!b){b={p:[],n:[],uv:[]};batches.set(use,b);}
   for(let j=r.start;j<r.start+r.count;j++){
    const ix=I?I.getX(j):j;
    p.fromBufferAttribute(P,ix).applyMatrix4(child.matrix);
    n.fromBufferAttribute(N,ix).applyNormalMatrix(nm);
    b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z);b.uv.push(UV.getX(ix),UV.getY(ix));
   }
  }
  G.dispose();
 }
 g.clear();
 for(const [material,b] of batches){
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
  geom.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));
  geom.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));
  geom.computeBoundingSphere();g.add(new THREE.Mesh(geom,material));
 }
 return g;
}
