import * as T from 'three';import calibrations from '../calibration.json' with {type:'json'};
type V=T.Vector3;const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
export const controlled=calibrations.fixedPrimitives;
export function syntheticDonor(root:1|2,tie=false){
 const P:number[]=[],N:number[]=[],RGB:number[]=[],ids:number[]=[];const row=(p:V,n:V,c:readonly number[],id:number)=>{P.push(...p.toArray());N.push(...n.toArray());RGB.push(...c);ids.push(id);};
 function tri(a:V,b:V,c:V,col:readonly number[],id:number){const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();for(const p of[a,b,c])row(p,n,col,id);}
 function plate(center:number[],h:number,id:number,col:readonly number[]){const [x,y,z]=center;const a=v(x-h,y-h,z),b=v(x+h,y-h,z),c=v(x+h,y+h,z),d=v(x-h,y+h,z);tri(a,b,c,col,id);tri(a,c,d,col,id);}
 function bough(a:V,b:V,r0:number,r1:number,col:readonly number[],id:number){const n=b.clone().sub(a).normalize(),u=n.clone().cross(Math.abs(n.y)>.91?v(1,0,0):v(0,1,0)).normalize(),q=n.clone().cross(u);
  for(let j=0;j<8;j++){const ring=(i:number)=>u.clone().multiplyScalar(Math.cos(i*Math.PI/4)).addScaledVector(q,Math.sin(i*Math.PI/4));const n0=ring(j),n1=ring(j+1),p0=a.clone().addScaledVector(n0,r0),p1=a.clone().addScaledVector(n1,r0),t0=b.clone().addScaledVector(n0,r1),t1=b.clone().addScaledVector(n1,r1);for(const[p,w]of[[p0,n0],[p1,n1],[t0,n0],[p1,n1],[t1,n1],[t0,n0]])row(p,w,col,id);}
 }
 function leaves(c:V,scale:number,conifer:boolean,base:number,id:number){
  const col=conifer?[.050,.154,.063]:[.105,.227,.069];let k=0;
  for(let j=0;j<(conifer?14:19);j++){const a=j*2.399963+base,w=scale*(.19+.105*((j*7)%8)/7),d=scale*(.31+.19*((j*5)%6)/5),u=v(Math.cos(a),.18*Math.sin(a*2),Math.sin(a)).normalize(),p=v(-Math.sin(a),.76+.1*Math.cos(a),Math.cos(a)).normalize(),v0=c.clone().add(v(Math.cos(a)*scale*.48,scale*(-.32+.70*((j*5)%13)/12),Math.sin(a)*scale*.42)),m=v0.clone().addScaledVector(u,d*.8),end=v0.clone().addScaledVector(u,d*1.8).addScaledVector(p,-d*.22);
    const wing=w*(conifer?.45:1),c0=col.map((x,ch)=>x*(.78+.24*((j*11+ch*3)%17)/16));const l=m.clone().addScaledVector(p,wing),r=m.clone().addScaledVector(p,-wing*.9),ridge=m.clone().add(v(0,scale*.114,0));tri(v0,l,ridge,c0,id);tri(v0,ridge,r,c0,id);tri(l,end,ridge,c0,id);tri(ridge,end,r,c0,id);k++;}
  return k;
 }
 const colors:{[key:number]:number[]}={5:[.47,.16,.055],6:[.11,.39,.12],8:[.49,.28,.075],9:[.06,.26,.38],12:[.53,.075,.33],14:[.68,.50,.02]};
 for(const q of controlled){if(q.root===(root===1?'A':'B'))plate(q.center,q.half,q.id,colors[q.id]);}
 if(root===1){
  const bark=[.217,.099,.043],twig=[.26,.13,.052];const p0=v(-1.85,-4.9,-.25),p1=v(-1.66,-2.45,-1.44),p2=v(-2.12,-.80,-2.22),p3=v(-2.33,.95,-2.29),p4=v(-1.77,2.46,-2.48);
  bough(p0,p1,.18,.145,bark,20);bough(p1,p2,.145,.114,bark,21);bough(p2,p3,.112,.085,bark,22);bough(p3,p4,.083,.040,twig,23);
  for(const [i,x,y,z]of [[0,-3.33,-1.83,-2.1],[1,-.53,-1.99,-2.92],[2,-3.18,.25,-2.68],[3,-3.01,2.11,-2.92],[4,-.77,2.59,-3.11],[5,-2.35,3.55,-2.41]]){
   const a=[p1,p1,p3,p3,p4,p4][i],b=v(x,y,z),m=a.clone().lerp(b,.55).add(v(0,-.10,.06));bough(a,m,.07,.044,twig,24+i);bough(m,b,.042,.014,twig,24+i);leaves(b,.69+.09*(i%3),false,i*.7,34+i);}
 }else{
  const s=v(4.5,-4.95,.45),top=v(4.07,3.02,-.95),bark=[.128,.082,.055];bough(s,top,.16,.025,bark,45);
  for(let ring=0;ring<4;ring++){const t=(ring+1)/5,c=s.clone().lerp(top,t);for(let j=0;j<5;j++){const a=j*1.25664+ring*.47,r=1.48-ring*.25,b=c.clone().add(v(Math.cos(a)*r,-.25-ring*.03,Math.sin(a)*r*.74-.25));bough(c,b,.045-.005*ring,.014,bark,46+ring);leaves(b,.61-ring*.07,true,j+ring*.15,53+ring);}}
 }
 if(tie&&root===1){const q=controlled.find(i=>i.id===5)!;plate(q.center,q.half,99,[.9,.02,.15]);}
 const g=new T.BufferGeometry();for(const [k,n,x]of[['position',3,P],['normal',3,N],['dColor',3,RGB],['dID',1,ids]] as const)g.setAttribute(k,new T.Float32BufferAttribute(x,n));g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function syntheticMap(){
 const cell=64,W=cell*4,H=cell*2,b=new Uint8Array(W*H*4);for(let z=0;z<H;z++)for(let x=0;x<W;x++){
 const u=(x%cell+.5)/cell,t=(z%cell+.5)/cell,f=Math.floor(x/cell),side=z>=cell,dx=u-.5,dy=t-.55;
 const foliage=1-Math.sqrt((dx/(f===2?.46:.485))**2+(dy/(side?.430:.48))**2);
 const tip=.043*Math.sin(36*u+3*Math.sin(t*7))*Math.sin(t*46+f)+.020*Math.sin(u*77+t*39);
 const trunk=(.047*(1-t*.65)-Math.abs(dx+.02*Math.sin(7*t)))*2.9;
 let alpha=Math.max(foliage+tip,side&&t<.39?trunk:-1);for(const [hx,hy,rx,ry]of[[.22,.76,.030,.034],[.73,.44,.038,.047],[.43,.27,.041,.025],[.59,.83,.025,.031]])alpha=Math.min(alpha,(Math.hypot((u-hx)/rx,(t-hy)/ry)-1)*.11);
 const a=Math.max(0,Math.min(1,(alpha+.021)/.073)),noise=.5+.5*Math.sin(139*u+5*Math.sin(19*t))*Math.sin(127*t+9*u),light=.78+.17*t+.095*noise+(.045*Math.sin(u*42+t*23));const stem=side&&t<.27&&trunk>foliage;
 const col=stem?[98,75,52]:f===2?[60,96,70]:[82,115,67];const i=(z*W+x)*4;for(let c=0;c<3;c++)b[i+c]=Math.round(col[c]*light);b[i+3]=Math.round(a*255);}
 const tx=new T.DataTexture(b,W,H,T.RGBAFormat,T.UnsignedByteType);tx.colorSpace=T.SRGBColorSpace;tx.minFilter=tx.magFilter=T.LinearFilter;tx.generateMipmaps=false;tx.needsUpdate=true;return tx;
}
