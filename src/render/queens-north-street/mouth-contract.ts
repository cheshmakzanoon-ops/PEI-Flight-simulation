import {BufferAttribute,Vector3} from 'three';
const LEAST=.00030;
type XY=readonly [number,number];
type Quad=readonly [number,number,number,number];
type Mouth=Readonly<{face:number;family:number;origin:XY;axis:XY;range:Quad;depth:number;mullion:number}>;
type ShaderFace=Readonly<{first:number;origin:XY;direction:XY;family:number;mouth:readonly Quad[]}>;
const equal=(x:readonly number[],y:readonly number[])=>x.length===y.length&&x.every((v,i)=>v===y[i]);
const width=(a:BufferAttribute|undefined,n:number,b:number)=>!!a&&a.count===n&&a.itemSize===b;

export function exactBackedMouths(t:Readonly<Record<string,BufferAttribute>>,auth:readonly Mouth[],shader:readonly ShaderFace[]){
 const n=auth.length*30;
 if(n<=0||n>48000||!width(t.position,n,3)||!width(t.normal,n,3)||!width(t.r1538Look,n,4)||!width(t.uv,n,2)||
    shader.reduce((a,f)=>a+f.mouth.length,0)!==auth.length)return false;
 const count=new Map<number,Set<Quad>>();
 const p=new Vector3(),q=new Vector3(),r=new Vector3(),X=new Vector3(),Y=new Vector3(),N=new Vector3();
 for(const [i,c] of auth.entries()){
  const f=shader.find(x=>x.first===c.face);
  if(!f||f.family!==c.family||!equal(f.origin,c.origin)||!equal(f.direction,c.axis)||
     c.depth<.10||c.depth>.40||!Number.isFinite(c.depth)||!Number.isFinite(c.mullion))return false;
  let seen=count.get(c.face);
  if(!seen){seen=new Set();count.set(c.face,seen);}
  const matches=f.mouth.find(d=>!seen.has(d)&&equal(d,c.range));
  if(!matches)return false;
  seen.add(matches);
  const [l,b,h,t0]=c.range;
  for(let j=0;j<30;j++){
   const ik=i*30+j;
   const role=j<6?2:j<24?1:3;
   if(t.r1538Look.getX(ik)!==role||t.r1538Look.getY(ik)!==c.family||t.r1538Look.getZ(ik)!==Math.fround(c.mullion))return false;
   p.fromBufferAttribute(t.position,ik);
   const u=(p.x-c.origin[0])*c.axis[0]+(p.z-c.origin[1])*c.axis[1];
   const depth=-(p.x-c.origin[0])*c.axis[1]+(p.z-c.origin[1])*c.axis[0];
   if(u<l-LEAST||u>h+LEAST||p.y<b-LEAST||p.y>t0+LEAST||
      !(Math.abs(depth)<=LEAST||Math.abs(depth-c.depth)<=LEAST)||role===3&&Math.abs(depth-c.depth)>LEAST)return false;
   const normU=Math.max(0,Math.min(1,(u-l)/(h-l))), normY=Math.max(0,Math.min(1,(p.y-b)/(t0-b)));
   if(Math.abs(t.uv.getX(ik)-normU)>.001||Math.abs(t.uv.getY(ik)-normY)>.001)return false;
   if(j%3===0){
    q.fromBufferAttribute(t.position,ik+1);r.fromBufferAttribute(t.position,ik+2);
    X.subVectors(q,p);Y.subVectors(r,p);N.crossVectors(X,Y);
    if(N.lengthSq()<1e-5)return false;N.normalize();
    for(let a=0;a<3;a++)if(p.fromBufferAttribute(t.normal,ik+a).dot(N)<.9999)return false;
   }
  }
 }
 return true;
}
