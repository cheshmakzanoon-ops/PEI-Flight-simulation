import {pathToFileURL} from 'node:url';
const app=process.argv[2];
const T=await import(pathToFileURL(app+'/node_modules/three/build/three.module.js').href);
const {addConfederationBridge}=await import(pathToFileURL(app+'/src/render/confederation.ts').href);
const {BRIDGE_SUPPORTS}=await import(pathToFileURL(app+'/src/sim/confederation.ts').href);
const scene=new T.Scene(),bridge=addConfederationBridge(scene);scene.updateMatrixWorld(true);
const shafts=bridge.getObjectByName('main bridge shafts'),soffit=bridge.children[2],asphalt=bridge.children[0];
const mat=new T.Matrix4(),q=new T.Vector3();
const tri=(b,k,m)=>[0,1,2].map(i=>q.fromBufferAttribute(b,k+i).applyMatrix4(m??new T.Matrix4()).toArray());
const surf=(m)=>{const a=m.geometry.attributes.position;
 return Array.from({length:a.count/3},(_,i)=>tri(a,i*3,m.matrixWorld));};
const above=[surf(soffit),surf(asphalt)],mains=BRIDGE_SUPPORTS.filter(s=>s.section==='main');
const p=shafts.geometry.attributes.position;
const headings=[];for(let k=0;k<p.count;k+=3)if(p.getY(k)>.5&&p.getY(k)===p.getY(k+1)&&p.getY(k)===p.getY(k+2))headings.push(k);
if(headings.length!==6)throw Error('Unexpected main shaft cap topology');

function xz(a,origin){return [a[0]-origin[0],a[2]-origin[2],a[1]];}
function orient(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function area(P){return Math.abs(P.reduce((t,v,i)=>{const n=P[(i+1)%P.length];return t+v[0]*n[1]-v[1]*n[0];},0)*.5);}
function clip(P,F){
 const sign=Math.sign(orient(...F));if(!sign)return [];
 for(let k=0;k<3&&P.length;k++){
  const a=F[k],b=F[(k+1)%3],Q=[];
  for(let i=0;i<P.length;i++){
   const d=P[i],e=P[(i+1)%P.length],x=sign*orient(a,b,d),y=sign*orient(a,b,e);
   if(x>=-1e-10)Q.push(d);
   if((x>=-1e-10)!==(y>=-1e-10)){
    const t=x/(x-y);Q.push([d[0]+(e[0]-d[0])*t,d[1]+(e[1]-d[1])*t]);
   }
  }
  P=Q;
 }
 return P;
}
function plane(F,u){
 const d=orient(...F);return (F[0][2]*orient(F[1],F[2],u)+F[1][2]*orient(F[2],F[0],u)+F[2][2]*orient(F[0],F[1],u))/d;
}
function extremes(cap,source,origin){
 let lo=Infinity,hi=-Infinity,coverage=0,rootArea=0,intersections=0,atLo=null,atHi=null;
 const local=source.filter(f=>f.some(x=>Math.abs(x[0]-origin[0])<=50&&Math.abs(x[2]-origin[2])<=50)).map(f=>f.map(a=>xz(a,origin)));
 for(const points of cap){
  const Q=points.map(u=>xz(u,origin));rootArea+=area(Q);
  for(const F of local){
   const poly=clip(Q.map(v=>[v[0],v[1]]),F);if(poly.length<3||area(poly)<1e-9)continue;
   intersections++;coverage+=area(poly);
   for(const a of poly){
    const yh=plane(F,a)-plane(Q,a);
    if(yh<lo){lo=yh;atLo=a;}
    if(yh>hi){hi=yh;atHi=a;}
   }
  }
 }
 return {minOfSourceMinusCap:lo,maxOfSourceMinusCap:hi,minimumAt:atLo,maximumAt:atHi,coverage:coverage/rootArea,intersections};
}
const out=[];
for(let i=0;i<mains.length;i++){
 shafts.getMatrixAt(i,mat);mat.premultiply(shafts.matrixWorld);
 const center=q.set(0,0,0).applyMatrix4(mat).toArray(),cap=headings.map(k=>tri(p,k,mat));
 const bottom=extremes(cap,above[0],center),deck=extremes(cap,above[1],center);
 const minLap=-bottom.maxOfSourceMinusCap,raise=Math.max(0,.1-minLap);
 out.push({id:mains[i].id,originalMinLap:minLap,minCover:deck.minOfSourceMinusCap,bottomCoverage:bottom.coverage,deckCoverage:deck.coverage,
  suggestedDeltaY:raise>0?raise/1.045:0,capRaiseToPoint10M:raise,remainingClearance:deck.minOfSourceMinusCap-raise,criticalCapOffsetXZ:bottom.maximumAt,
  centreMatY:mat.elements[13],unraisedScaleY:mat.elements[5]});
}
console.log(JSON.stringify({source:'Native Three r187 cap×both exact Float32 rendered triangles, continuous piecewise plane extrema',mains:out},null,2));
