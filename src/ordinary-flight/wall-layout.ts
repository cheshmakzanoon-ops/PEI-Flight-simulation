import {BufferAttribute,BufferGeometry,Float32BufferAttribute} from 'three';

/** Fixture-only carrier. A supplied complete shell is ancestry, not a building-use tag. */
export type ShellSpan=Readonly<{start:number;end:number}>;
type Face={lo:number;w:number;nx:number;nz:number;top:number;toeA:number;toeB:number};
type Shape=1|2|3;
const ABI=['position','normal','uv','color','topFlag','facadeStyle'] as const;
const WIDE=[3,3,2,3,1,1] as const;
const EPS=.001;
const fin=(x:number)=>Number.isFinite(x);
const delta=(a:number,b:number)=>Math.abs(a-b)<=EPS;
function mix32(x:number){
 x=(x^x>>>16)>>>0;x=Math.imul(x,0x7feb352d)>>>0;
 x=(x^x>>>15)>>>0;x=Math.imul(x,0x846ca68b)>>>0;
 return (x^x>>>16)>>>0;
}
export function shellWallLane(g:BufferGeometry,spans:readonly ShellSpan[],gx:number,gz:number,
 // Optional known front reference in this synthetic scene (not a rule for real properties).
 fixtureFront?:readonly [number,number]){
 const n=g.getAttribute('position')?.count;
 if(n===undefined||n%3||n<=0||g.index!==null||g.groups.length||!fin(gx)||!fin(gz)||
  Object.keys(g.attributes).sort().join()!==[...ABI].sort().join()||
  (fixtureFront&&(!fin(fixtureFront[0])||!fin(fixtureFront[1])||Math.abs(Math.hypot(...fixtureFront)-1)>1e-6)))return;
 let consumed=0;
 for(const s of spans){
  if(s.start!==consumed||!Number.isSafeInteger(s.end)||s.end<=s.start||s.end%3||s.end>n)return;
  consumed=s.end;
 }
 if(consumed!==n||spans.length===0)return;
 for(let i=0;i<ABI.length;i++){
  const a=g.getAttribute(ABI[i]);
  if(!(a instanceof BufferAttribute)||a.count!==n||a.itemSize!==WIDE[i]||a.normalized||
   !(i===5?a.array instanceof Uint8Array:a.array instanceof Float32Array))return;
 }
 const p=g.getAttribute('position'),v=g.getAttribute('uv'),normal=g.getAttribute('normal'),
  top=g.getAttribute('topFlag'),facade=g.getAttribute('facadeStyle');
 const values=new Float32Array(n*4),summary=[];
 for(const s of spans){
  const roofs:number[]=[],faces:Face[]=[];
  let supported=true;
  for(let i=s.start;i<s.end;i+=3){
   const r=top.getX(i);
   if((r!==0&&r!==1)||[i,i+1,i+2].some(k=>facade.getX(k)!==0||top.getX(k)!==r||
    !fin(p.getX(k))||!fin(p.getY(k))||!fin(p.getZ(k)))){
    supported=false;break;
   }
   if(r===1){roofs.push(i,i+1,i+2);continue;}
   if(i+6>s.end||[i+3,i+4,i+5].some(k=>top.getX(k)!==0||facade.getX(k)!==0))continue;
   const x=(j:number)=>p.getX(i+j),y=(j:number)=>p.getY(i+j),z=(j:number)=>p.getZ(i+j);
   const u=(j:number)=>v.getX(i+j),h=(j:number)=>v.getY(i+j),same=(a:number,b:number)=>
    x(a)===x(b)&&y(a)===y(b)&&z(a)===z(b)&&u(a)===u(b)&&h(a)===h(b);
   if(!same(0,3)||!same(2,4)||x(0)!==x(1)||z(0)!==z(1)||x(2)!==x(5)||z(2)!==z(5)||
    u(0)!==0||u(1)!==0||h(0)!==0||h(5)!==0||u(2)!==u(5)||
    !delta(h(1),y(1)-y(0))||!delta(h(2),y(2)-y(5))||Math.min(h(1),h(2))<2.4||
    Math.abs(y(1)-y(2))>.025||Math.abs(y(0)-y(5))>1.35)continue;
   const dx=x(5)-x(0),dz=z(5)-z(0),w=Math.hypot(dx,dz),nx=dz/w,nz=-dx/w;
   if(!delta(w,u(5))||w<.15||w>150||[i,i+1,i+2,i+3,i+4,i+5].some(k=>
      Math.abs(normal.getY(k))>1e-5||nx*normal.getX(k)+nz*normal.getZ(k)<.9999))continue;
   faces.push({lo:i,w,nx,nz,top:(y(1)+y(2))*.5,toeA:y(0),toeB:y(5)});i+=3;
  }
  if(!supported||roofs.length<6||faces.length<4||roofs.length>3072){
   summary.push({shape:0,accepted:0});continue;
  }
  const y0=Math.min(...roofs.map(i=>p.getY(i))),y1=Math.max(...roofs.map(i=>p.getY(i)));
  // Stable tie, derived from the first literal longest eligible exterior side.
  const main=faces.reduce((a,b)=>b.w>a.w+EPS?b:a,faces[0]);
  const a=roofs.map(i=>[-main.nz*p.getX(i)+main.nx*p.getZ(i),main.nx*p.getX(i)+main.nz*p.getZ(i)]);
  const ranges=([0,1] as const).map(j=>Math.max(...a.map(t=>t[j]))-Math.min(...a.map(t=>t[j])));
  const length=Math.max(...ranges),depth=Math.min(...ranges),rise=y1-y0,
    centreY=faces.map(f=>f.top-(f.toeA+f.toeB)*.5).sort((a,b)=>a-b)[Math.floor(faces.length/2)];
  const shape:Shape|0=rise>=.65&&rise<4.4&&length>=6&&length<20&&depth>=4.5&&centreY>=3.15&&centreY<8.5?1:
    rise<=.32&&length>=15&&length/depth>=1.62&&depth>=5&&centreY>=4.5&&centreY<=10.5?2:
    rise<=.32&&length>=13&&depth>=8&&centreY>=10.4&&centreY<=36?3:0;
  const cx=(Math.min(...roofs.map(i=>p.getX(i)))+Math.max(...roofs.map(i=>p.getX(i))))*.5+gx,
        cz=(Math.min(...roofs.map(i=>p.getZ(i)))+Math.max(...roofs.map(i=>p.getZ(i))))*.5+gz,
        seed=mix32((Math.round(cx*32)^Math.imul(Math.round(cz*32),0x45d9f3b))>>>0),
        shellKey=seed&0xfff,phase=(1+shellKey)/4098;
  let accepted=0,primary=0;
  const physical:Readonly<Face&{focus:boolean,phaseWord:number}>[]=[];
  for(const f of faces){
   if(!shape||Math.abs(f.top-y0)>.029||f.w<2.75)continue;
   const focus=!!fixtureFront&&f.w>=5.5&&f.nx*fixtureFront[0]+f.nz*fixtureFront[1]>.73;
   const cornerHash=mix32((Math.round((p.getX(f.lo)+gx)*32)^Math.imul(Math.round((p.getZ(f.lo)+gz)*32),0x27d4eb2d))>>>0);
   const phaseWord=shellKey*1024+(cornerHash&1023);
   for(let i=f.lo;i<f.lo+6;i++)values.set([f.w,f.top,shape+4*Number(focus),phaseWord],i*4);
   accepted++;primary+=Number(focus);physical.push({...f,focus,phaseWord});
  }
  summary.push({shape,accepted,primary,length,depth,rise,stockWallHeight:centreY,phase,faces:physical});
 }
 return {attribute:new Float32BufferAttribute(values,4,false),summary};
}
