/**
 * Marker-free East Kensington shader, detached until checked in the real player.
 * All original non-target operations stay byte-exact, including clip/depth.
 */
import {Matrix3,Matrix4,Vector3, Vector4} from 'three';
type Tuple2=readonly [number,number];
type Tuple3=readonly [number,number,number];
type Mouth=readonly [number,number,number,number];
export type SignedWall=Readonly<{
 id:426|493|312; sourceFront:Tuple2; trayRange:Tuple2;
 mouthOrigin:Tuple3; faceAlong:Tuple3; sourcePlanNormal:Tuple3; widthM:number;
 baseY:number; oldSideEaveY:Tuple2; mouths:readonly Mouth[];
 groundUpper:Tuple2;
}>;
const EXPECT=[426,493,312] as const;
const exactRoles=[
 [24372,24378,28686,28878],[27222,27228,28878,29070],[19548,19554,29070,29334]
]as const;
function signedShape(x:readonly SignedWall[]){
 return x.length===3&&x.every((q,i)=>{
  const row=exactRoles[i];
  return q.id===EXPECT[i]&&q.sourceFront[0]===row[0]&&q.sourceFront[1]===row[1]&&q.trayRange[0]===row[2]&&q.trayRange[1]===row[3]&&
   [...q.mouthOrigin,...q.faceAlong,...q.sourcePlanNormal,...q.oldSideEaveY,...q.groundUpper,q.baseY,q.widthM].every(v=>Number.isFinite(v))&&
   q.widthM>12&&q.widthM<18&&q.mouths.length===(i===2?3:2)&&q.groundUpper[0]>0&&q.groundUpper[0]<1.5&&Math.abs(q.groundUpper[1])<.25&&
   Math.abs(q.faceAlong[1])<1e-6&&Math.abs(q.sourcePlanNormal[1])<1e-6&&
   Math.abs(Math.hypot(...q.faceAlong)-1)<1e-6&&Math.abs(Math.hypot(...q.sourcePlanNormal)-1)<1e-6&&
   Math.abs(q.faceAlong[0]*q.sourcePlanNormal[0]+q.faceAlong[2]*q.sourcePlanNormal[2])<1e-6&&
   q.mouths.every((m,k)=>m.every(Number.isFinite)&&m[0]>1&&m[0]+.6<m[2]&&m[2]<q.widthM-1&&
    m[1]>.9&&m[1]+.45<m[3]&&m[3]<Math.min(...q.oldSideEaveY)-q.baseY-.45&&(!k||q.mouths[k-1][2]+.6<m[0]));
 });
}
export const OPT=Object.freeze({lipInset:.047,chartReserve:.032,gradeStock:.65,sideStock:.33,full:.79,width:1200,height:760});
const unique=(s:string,k:string,v:string)=>s.split(k).length===2?s.replace(k,()=>v):undefined;
const HEAD='varying vec3 tint,wp,normalW;varying float roof,facade;';
const OUT='gl_Position=projectionMatrix*viewMatrix*p;';
const LIGHT=' c*=.61+.51*k;';
const signedRaw=['0d53b72c008f4b429c6569b02263f2c8e25a99c6ccbc344b4dbdebb607c20ac5','cfc44caaca0bf2cdb0e2ba67800b16be29e16b4605d35d07b91422f27e1bae5d'];
const signedNative=['5525932130cc7d2aa34bf5b58f83fb48b956fad3f60c6f617b39ca96e857875d','3f9e34cf6b5792411a4e7452dc984a1870239cf5e75ed07b775ef2bd25745c92'];
const sha=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),k=>k.toString(16).padStart(2,'0')).join('');
export function finiteMat3s(P:readonly number[],V:readonly number[],M:readonly number[],walls:readonly SignedWall[],w:number,h:number){
 if(P.length!==16||V.length!==16||M.length!==16||w!==OPT.width||h!==OPT.height||
    ![...P,...V,...M].every(Number.isFinite)||!signedShape(walls)||P[11]!==-1||P[15]!==0||
    P[0]<1.2||P[0]>1.4||P[5]<1.9||P[5]>2.1)return;
 const pm=new Matrix4().fromArray(P),vm=new Matrix4().fromArray(V),mm=new Matrix4().fromArray(M);
 if(Math.abs(vm.determinant())<1e-8||Math.abs(mm.determinant())<1e-8)return;
 const change=new Matrix4().multiplyMatrices(pm,vm).multiply(mm),result:number[][]=[];
 const eye=new Vector3().applyMatrix4(vm.clone().invert()).applyMatrix4(mm.clone().invert());
 for(const a of walls){
  const [u,o,n]=[a.faceAlong,a.mouthOrigin,a.sourcePlanNormal];
  const oe=eye.clone().sub(new Vector3(...o));
  const depth=oe.dot(new Vector3(...n));
  if(![...u,...o,...n,a.widthM].every(Number.isFinite)||depth<=62||depth>=250||a.widthM<=12||a.widthM>=18)return;
  const [i,j,k]=[new Vector4(...u,0),new Vector4(0,1,0,0),new Vector4(...o,1)].map(x=>x.applyMatrix4(change));
  const mat=new Matrix3().set(i.x,j.x,k.x,i.y,j.y,k.y,i.w,j.w,k.w);
  if(!Number.isFinite(mat.determinant())||Math.abs(mat.determinant())<1e-8)return;
  mat.invert();
  const x=mat.elements,normal=Math.abs(x[8]);if(!Number.isFinite(normal)||normal<1e-8)return;
  const f=x.map(y=>Math.fround(y/normal));if(!f.every(Number.isFinite))return;
  result.push(f);
 }
 return Object.freeze(result.map(m=>Object.freeze(m)));
}
const literal=(x:number)=>{
 if(!Number.isFinite(x)||Math.abs(x)>65536)throw new Error('chart digit');
 return x.toFixed(9);
};
function chartConstants(walls:readonly SignedWall[]){
 const f=walls.map(a=>[a.widthM,a.oldSideEaveY[0]-a.baseY,(a.oldSideEaveY[1]-a.oldSideEaveY[0])/a.widthM,a.groundUpper[0]]);
 const vert=(q:readonly number[])=>'vec'+q.length+'('+q.map(literal).join(',')+')';
 const body=`
 const vec4 eastWall[3]=vec4[3](${f.map(vert).join(',')});
 const float eastGradeSlope[3]=float[3](${walls.map(x=>literal(x.groundUpper[1])).join(',')});
 ${walls.map((x,i)=>`const vec4 eastMouth${i}[${x.mouths.length}]=vec4[${x.mouths.length}](${x.mouths.map(vert).join(',')});`).join('\n')}
 bool eastMouthBounds(vec4 r,vec2 lo,vec2 hi){
  const float pad=.047+.032;
  if(eaReveal>=1.) return all(greaterThanEqual(lo,r.xy+pad))&&all(lessThanEqual(hi,r.zw-pad));
  if(eaReveal<=0.)return false;
  vec2 centre=(r.xy+r.zw)*.5;
  vec2 radius=((r.zw-r.xy)*.5-pad)*eaReveal;
  return all(greaterThanEqual(lo,centre-radius))&&all(lessThanEqual(hi,centre+radius));
 }
 bool eastCoveredOpening(int i,vec2 lo,vec2 hi){
  ${walls.map((x,i)=>`if(i==${i}){${x.mouths.map((_,j)=>`if(eastMouthBounds(eastMouth${i}[${j}],lo,hi))return true;`).join('')}return false;}`).join('\n')}
  return false;
 }
 bool eastSquare(int i,out vec2 center,out float interior,out bool opened){
  vec3 h0=eaInverse[i]*vec3(floor(gl_FragCoord.xy)*vec2(2./1200.,2./760.)-1.,1.);
  vec3 dx=eaInverse[i][0]*(2./1200.),dy=eaInverse[i][1]*(2./760.);
  center=vec2(0.);interior=0.;opened=false;
  vec2 lo=vec2(1e4),hi=vec2(-1e4);
  vec4 wall=eastWall[i];float gap=1.e4;
  for(int j=0;j<4;j++){
   vec3 a=h0+((j==1||j==3)?dx:vec3(0.))+((j>=2)?dy:vec3(0.));
   if(a.z<=.01)return false; // reject behind or transformed singular wall
   vec2 q=a.xy/a.z;
   lo=min(lo,q);hi=max(hi,q);
   float grade=wall.w+q.x*eastGradeSlope[i];
   float eave=wall.y+q.x*wall.z;
   gap=min(gap,min(min(q.x,wall.x-q.x),min(q.y-grade-.32,eave-q.y)));
  }
  if(gap<=.33+.032)return false;
  vec3 hc=h0+.5*(dx+dy);center=hc.xy/hc.z;
  interior=smoothstep(.33,.79,gap-.032);
  opened=eastCoveredOpening(i,lo,hi);
  return true;
 }`;
 return body;
}
const vals=String.raw`
 const vec3 clean[3]=vec3[3](vec3(.352,.402,.305),vec3(.479,.381,.283),vec3(.448,.429,.356));
 vec3 authoredEast(int i,vec3 oldTint,vec2 q) {
   float hill=eastWall[i].w+q.x*eastGradeSlope[i];
   float height=q.y-hill;float eave=eastWall[i].y+q.x*eastWall[i].z-q.y;
   float fields=.61*sin(.63*q.x+.31*q.y)+.39*sin(1.11*q.x-.54*q.y+.9);
   float toe=(1.-smoothstep(.64,1.38,height))*(.94+.06*fields);
   float soffit=1.-smoothstep(.33,1.03,eave);
   vec3 base=mix(oldTint,clean[i],.28);
   // Stronger mid-wall matte on the naturally palest ash facade only.
   // Preserve the exact old verge/eave edge; no saturated coating or new bays.
   float ash=i==2?(.811+.023*fields):1.;
   return base*(ash+.033*fields-.20*soffit-.13*toe)*vec3(1.-.041*toe,1.-.023*toe,1.-.012*toe);
 }`;
const effect=String.raw`
 if(eaOwner>0&&roof<.5){
  int i=eaOwner-1;
  if(eaPart>1){
   // Preserve front/edge exact even if an adjacent shape is depth-culled.
   // The closed screen-space rays must physically pass inside this old E2
   // aperture. Captured forward P/V and gain have a separate external gate.
   vec2 q;float force;bool open;
   if(eaArt!=1||eaReveal<=0.||!eastSquare(i,q,force,open)||!open)discard;
   c=tint;
   if(eaPart==5){
    float fields=.61*sin(.63*eaCoord.x+.31*eaCoord.y)+.39*sin(1.11*eaCoord.x-.54*eaCoord.y+.9);
    float reflectSky=smoothstep(1.12,2.72,eaCoord.y+.24*fields);
    c=c*(.91+.27*reflectSky)+vec3(.007,.012,.016)*reflectSky;
   }
  }else if(eaArt==1&&eaReveal>0.&&gl_FrontFacing){
   vec2 q;float force;bool open;
   if(eastSquare(i,q,force,open)){
    if(open)discard;
    c=mix(c,authoredEast(i,tint,q),force*eaReveal);
   }
  }
 }`;
export async function makeCleanIntactStages(v:string,f:string,shape:readonly SignedWall[]) {
 try{
  if(!signedShape(shape))return;
  const pinned=await Promise.all([sha(v),sha(f)]),is=(s:readonly string[])=>pinned.every((x,i)=>x===s[i]);
  if(!is(signedRaw)&&!is(signedNative))return;
  let vv=unique(v,HEAD,HEAD+'\nattribute vec4 eastLook;flat out highp int eaOwner,eaPart;out highp vec3 eaCoord;');
  if(!vv)return;
  const intervals=shape.map((q,i)=>`if(gl_VertexID>=${q.sourceFront[0]}&&gl_VertexID<${q.sourceFront[1]})eaOwner=${i+1};\nif(gl_VertexID>=${q.trayRange[0]}&&gl_VertexID<${q.trayRange[1]}){eaOwner=${i+1};eaPart=int(eastLook.w+.5);}`);
  vv=unique(vv,OUT,'eaOwner=0;eaPart=0;eaCoord=eastLook.xyz;\n'+intervals.join('\n')+'\n'+OUT);
  let ff=unique(f,HEAD,HEAD+'\nflat in highp int eaOwner,eaPart;in highp vec3 eaCoord;uniform int eaArt;uniform highp float eaReveal;uniform highp mat3 eaInverse[3];\n'+chartConstants(shape)+vals);
  if(!vv||!ff)return;
  ff=unique(ff,LIGHT,effect+'\n'+LIGHT);if(!ff)return;
  return {vertex:vv,fragment:ff};
 }catch{return;}
}
