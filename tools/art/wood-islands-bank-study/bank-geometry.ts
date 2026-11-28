/** An original, local-metre scenery rig. No map projection or samples from a real bank. */
import {BufferAttribute, BufferGeometry, Vector3} from 'three';

export const bankRoles = {sky:0, sea:1, beach:2, bank:3, turf:4} as const;
type P = readonly [number,number,number];
type V = {p:P, n:P, detail:readonly [number,number], role:number};
const mix=(a:number,b:number,t:number)=>a+t*(b-a);
const unit=(x:number)=>x-Math.floor(x);
const seed=(i:number)=>unit(Math.sin(i*24.8161+3.24)*43758.5453);
const sh=(x:number)=>x*x*(3-2*x);
function rough(x:number, salt:number){
  const i=Math.floor(x);
  return mix(seed(i+salt),seed(i+1+salt),sh(x-i))*2-1;
}
const pos=(x:number,y:number,z:number):P=>[x,y,z];
function cut(x:number,salt:number){
  const u=x+rough(x*.56,salt-12)*.26, n=Math.floor(u), t=unit(u);
  let val=0;
  for(let i=-1;i<=1;i++){
    const k=n+i, p=.21+.60*seed(k+salt), d=Math.abs(t-i-p);
    const span=.21+.305*seed(k+salt+712.69);
    const influence=1-Math.min(1,d/span);
    val+=influence*influence*(.49+.51*seed(k+salt-104.29));
  }
  return Math.min(1,val);
}
function base(x:number){
  const toeY=.24+.072*Math.sin(.104*x+1.2)+.071*rough(x*.25,491);
  const toeZ=1.4+2.72*Math.sin(x*.058+.5)+1.28*Math.sin(x*.101-.3)+.61*rough(x*.118,292)
    +.24*rough(x*.69,970.2);
  const h=2.66+.62*Math.sin(x*.082+1.4)+.34*Math.sin(x*.044-.9)+.53*rough(x*.187,80)
    +.18*rough(x*1.04,1.61)+.14*rough(x*.69,290.4);
  const inset=1.52+.63*Math.sin(.094*x-.36)+.75*rough(x*.093,882);
  const apron=2.82+1.54*Math.sin(x*.071+1.22)+.94*rough(x*.078,222)+.22*rough(x*.62,8.12);
  return {toeY,toeZ,h,inset,apron};
}
export function bankFixtureFace(x:number,t:number):P{
  const {toeY,toeZ,h,inset}=base(x);
  const scrape=rough(x*.238,188.1),weather=rough(x*.108,291.4);
  const channelA=cut(x*.57+t*.39,381.3),channelB=cut(x*.959-t*.49,73.1);
  const ridge= .13*rough(x*1.62-t*3.14,444.1);
  const rut=(.27*rough(x*.77+t*.43,174)+.29*rough(x*.347-t*.82,751)+ridge)
      *Math.sin(Math.PI*t);
  const scoop=-(.29+.54*channelA+.19*channelB+.31*Math.max(0.,weather))
    *Math.pow(Math.sin(Math.PI*t*.94),1.54);
  const lip=(.11+.25*Math.max(0.,scrape))*Math.pow(t,7)+.17*rough(x*1.47,461)*Math.pow(t,5);
  const toes=.18*(1+.57*rough(x*.347,92))*Math.sin(3*Math.PI*t)*Math.pow(1-t,2);
  const shelf=.26*rough(x*.11,59.72)*Math.exp(-14.4*(t-.39)*(t-.39))*Math.sin(Math.PI*t);
  return pos(x,toeY+h*t,toeZ-inset*t+rut+scoop+lip+toes+shelf);
}
function fixtureBeach(x:number,t:number):P{
  const {toeY,toeZ,apron}=base(x);
  const y=mix(toeY,-.18,t)+Math.sin(Math.PI*t)*(.061+.07*rough(x*.19,871));
  return pos(x,y,toeZ+apron*t);
}
function fixtureLand(x:number,d:number):P{
  const c=bankFixtureFace(x,1);
  const s=1-Math.exp(-d*.13);
  const y= (2.96+.044*d+1.43*Math.sin(.030*x-.016*d)+.61*Math.sin(.058*x+.028*d))*s+c[1]*(1-s);
  return pos(x,y,c[2]-d);
}
function diff(p:P,q:P){return new Vector3(p[0]-q[0],p[1]-q[1],p[2]-q[2]);}
function v3(v:Vector3):P{return [v.x,v.y,v.z];}
function outward(dx:Vector3,dv:Vector3,toward:Vector3):P{
  const a=dx.cross(dv).normalize();return v3(a.dot(toward)<0?a.negate():a);
}
/** All roles combined in a single opaque draw. Shared earth/beach/turf seam positions are byte-identical. */
export function makeBankFixtureGeometry(): BufferGeometry{
  const P:number[]=[],N:number[]=[],D:number[]=[],R:number[]=[],I:number[]=[];
  const count=864, xs=Array.from({length:count+1},(_,i)=>(i/count-.5)*490);
  function write(v:V){const i=R.length; P.push(...v.p);N.push(...v.n);D.push(...v.detail);R.push(v.role);return i;}
  function add(a:number,b:number,c:number,side?:P){
    const dx=new Vector3(P[3*b]-P[3*a],P[3*b+1]-P[3*a+1],P[3*b+2]-P[3*a+2]);
    const dv=new Vector3(P[3*c]-P[3*a],P[3*c+1]-P[3*a+1],P[3*c+2]-P[3*a+2]);
    if(dx.cross(dv).dot(new Vector3(...(side??[N[3*a],N[3*a+1],N[3*a+2]])))<0) I.push(a,c,b);
    else I.push(a,b,c);
  }
  function ribbon(vs:readonly number[],role:number,shape:(x:number,t:number)=>P,
    detail:(x:number,t:number,p:P)=>V['detail'],side:P,clamp01=false){
    const off=R.length;
    const face=new Vector3(...side), d=.002;
    for(const t of vs)for(const x of xs){
      const p=shape(x,t);
      const left=shape(x-d,t),right=shape(x+d,t);
      const low=shape(x,clamp01?Math.max(0,t-d):t-d),hi=shape(x,clamp01?Math.min(1,t+d):t+d);
      write({p,n:outward(diff(right,left),diff(hi,low),face),detail:detail(x,t,p),role});
    }
    for(let j=0;j<vs.length-1;j++)for(let i=0;i<count;i++){
      const a=off+j*(count+1)+i, b=a+count+1;
      add(a,a+1,b,side);add(a+1,b+1,b,side);
    }
  }
  const h=bankRoles;
  // Legs: exact first/last rings reused, not independently guessed cross sections.
  ribbon(Array.from({length:17},(_,k)=>k/16),h.bank,bankFixtureFace,(x,_,p)=>{
    return [p[1]-base(x).toeY,bankFixtureFace(x,1)[1]-p[1]];
  },[0,0,1],true);
  ribbon([0,.115,.24,.40,.57,.74,.89,1],h.beach,fixtureBeach,
    (x,t)=>[(1-t)*base(x).apron,t],[0,1,0],true);
  ribbon([0,.32,.9,2.1,3.6,6.4,12,23,47,84,140,265,490,940],h.turf,fixtureLand,
    (x,d)=>[d,base(x).h],[0,1,0]);
  // Open water exactly intersects the authored beach between its final rings (it has no shown gap).
  const water:[number,number,number][]=[[-1700,0,-740],[1700,0,-740],[-1700,0,1480],[1700,0,1480]];
  const w=water.map(p=>write({p,n:[0,1,0],detail:[0,0],role:h.sea}));
  add(w[0],w[1],w[2]);add(w[1],w[3],w[2]);
  // Enclosing atmosphere, shared by controls; inward, no zenith seam.
  const inside=(p:P)=>write({p,n:[-p[0]/1030,-p[1]/1030,-p[2]/1030],detail:[0,0],role:h.sky});
  const c=(k:number,s:number):P=>{
    const lat=Math.PI*(k/18-.5),th=2*Math.PI*s/42,r=1030*Math.cos(lat);
    return [r*Math.cos(th),1030*Math.sin(lat),r*Math.sin(th)];
  };
  const sky=R.length, stride=42;
  for(let k=1;k<18;k++)for(let i=0;i<stride;i++)inside(c(k,i));
  const south=inside([0,-1030,0]),north=inside([0,1030,0]);
  for(let i=0;i<stride;i++){const j=(i+1)%stride; add(south,sky+i,sky+j);add(north,sky+16*stride+i,sky+16*stride+j);}
  for(let k=0;k<16;k++)for(let i=0;i<stride;i++){
    const a=sky+k*stride+i,b=sky+k*stride+(i+1)%stride;
    add(a,b,a+stride);add(b,b+stride,a+stride);
  }
  const geo=new BufferGeometry();
  geo.name='Original synthetic bank/sea/turf lab rig, not Wood Islands map geometry';
  geo.setAttribute('position',new BufferAttribute(new Float32Array(P),3));
  geo.setAttribute('normal',new BufferAttribute(new Float32Array(N),3));
  geo.setAttribute('bankLocal',new BufferAttribute(new Float32Array(D),2));
  geo.setAttribute('bankRole',new BufferAttribute(new Uint8Array(R),1));
  geo.setIndex(new BufferAttribute(new Uint16Array(I),1));
  if(R.length>65535)throw new Error('studio u16 budget');
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}
