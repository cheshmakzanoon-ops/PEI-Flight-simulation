import {
  BufferAttribute,BufferGeometry,DoubleSide,LessEqualDepth,Material,Mesh,NormalBlending,Object3D,
  PerspectiveCamera,Scene,ShaderMaterial,Vector3,Vector4,type IUniform,
} from 'three';

/** Verified exact ordinary World strings, not signatures of a known Wood Islands cohesion. */
export const woodCurtainProgramPins=Object.freeze({
  vertex:'a71f9476607f8cb5313693f8558281963fdffa6ec6cbc0c8591010505eba9496',
  plain:'0310018adbfc058c02372e855ed5b5e36b6aaa7b56aebd268b9cce89a1a0ee4b',
  aerial:'0e92b2fc24304ed5f47942b9581459391582224ee0dc96400a2caa1d98b92c66',
});
export const WOOD_CURTAIN_OCEAN_Y=-.055;
type Variant='plain'|'aerial';
const vMark='#include <logdepthbuf_vertex>';
const out:Record<Variant,string>={
 plain:'gl_FragColor=vec4(mist(col,d,p.y),1.);',
 aerial:'gl_FragColor=vec4(peiairSurface(mist(col,d,p.y),col,p,cameraPosition,d),1.);',
};
const exactly=(s:string,a:string)=>s.indexOf(a)!==-1&&s.indexOf(a)===s.lastIndexOf(a);
const hash=async(x:string|Uint8Array<ArrayBuffer>)=>{
 const v=typeof x==='string'?new TextEncoder().encode(x):x;
 const b=await crypto.subtle.digest('SHA-256',v);
 return Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
};

const faceGLSL=`
flat varying int peiwcFacet;
uniform float peiwcGain;
uniform vec4 peiwcAxis;
vec2 peiwcHash(vec2 p){
 vec3 h=fract(p.xyx*vec3(.10713,.11369,.13873));
 h+=dot(h,h.yzx+17.46);
 return fract((h.xx+h.yz)*h.zy);
}
float peiwcFoot(vec2 dx,vec2 dy){
 float r=dot(dx,dx),q=dot(dy,dy),t=dot(dx,dy);
 return sqrt(max(0.,.5*(r+q+sqrt((r-q)*(r-q)+4.*t*t))));
}
vec3 peiwcSilts(vec2 q,vec2 dx,vec2 dy,vec2 scale,vec2 salt){
 vec2 z=q*scale+salt,b=floor(z),t=fract(z),u=t*t*(3.-2.*t),du=6.*t*(1.-t);
 float a=peiwcHash(b).x,c=peiwcHash(b+vec2(1.,0.)).x;
 float e=peiwcHash(b+vec2(0.,1.)).x,g=peiwcHash(b+vec2(1.,1.)).x;
 float keep=1.-smoothstep(.20,.61,peiwcFoot(dx*scale,dy*scale));
 return keep*vec3(mix(mix(a,c,u.x),mix(e,g,u.x),u.y)-.5,
  du.x*mix(c-a,g-e,u.y)*scale.x,du.y*mix(e-a,g-c,u.x)*scale.y);
}
vec3 peiwcEdge(vec2 w,vec2 dX,vec2 dY,vec2 size,vec2 salt,float penetration){
 // Original abstract erosion cells in metres. No site-assigned seams or stratigraphic claim.
 float projected=peiwcFoot(dX/size,dY/size);
 float band=1.-smoothstep(.19,.57,projected);
 if(band<.0001)return vec3(0.);
 vec2 q=w/size+salt,cell=floor(q),rel=fract(q);
 vec2 a=vec2(0.),b=vec2(0.),ka=vec2(0.),kb=vec2(0.);
 float s=128.,t=128.;
 for(int j=-1;j<=1;++j)for(int i=-1;i<=1;++i){
  vec2 id=cell+vec2(float(i),float(j));
  vec2 delta=vec2(float(i),float(j))+.24+.52*peiwcHash(id)-rel;
  float r=dot(delta,delta);
  if(r<s){t=s;b=a;kb=ka;s=r;a=delta;ka=id;}
  else if(r<t){t=r;b=delta;kb=id;}
 }
 vec2 run=(a-b)/size;
 float inv=1./max(length(run),.001);
 float gap=(t-s)*inv*.5;
 vec2 r=peiwcHash(1.23*min(ka,kb)+.69*max(ka,kb)+vec2(17.2,-42.6));
 float footprint=peiwcFoot(dX,dY);
 float span=penetration*(1.25+r.y*1.35)+footprint*.63;
 float f=clamp(gap/span,0.,1.);
 float strand=(1.-smoothstep(penetration*.22,penetration+footprint*.78,gap));
 // Many edge candidates are simply absent; remaining edges do not enclose all cells.
 float live=smoothstep(.31,.74,r.x);
 // Decaying slope and shallow depression: ink-like dark lines are not introduced.
 float dp=penetration*(6.*f*(1.-f)/span);
 return band*vec3(run*inv*dp*live, strand*live*penetration/(penetration+.55*footprint));
}
vec3 peiwcFinish(vec3 col,vec3 W,vec3 dx,vec3 dy,vec3 Sun){
 // At and under the literal stock ocean level, unchanged. Above it the tiny
 // inset is based on sample width, not an interpreted wet toe or water mark.
 float lowerY=W.y-(-.055);
 float guard=max(.001,length(vec2(dx.y,dy.y)));
 float fromSea=smoothstep(guard,2.*guard,lowerY);
 if(fromSea<=0.)return col;
 vec3 surface=cross(dx,dy);
 float nn=dot(surface,surface);
 if(nn<1e-16||nn>100000.)return col;
 vec3 outward=surface*inversesqrt(nn)*(gl_FrontFacing?1.:-1.);
 vec3 sheet=vec3(peiwcAxis.z,0.,peiwcAxis.w);
 vec3 hori=sheet-outward*dot(sheet,outward);
 float h=dot(hori,hori);
 if(h<.72)return col;
 hori*=inversesqrt(h);
 vec3 rise=vec3(0.,1.,0.)-outward*outward.y;
 float rn=dot(rise,rise);
 if(rn<.97)return col;
 rise*=inversesqrt(rn);
 // Use the same signed axis in reciprocal views. Coordinates originate from
 // the selected original packed plane, not an authored geospatial location.
 vec2 q=vec2(dot(W.xz-peiwcAxis.xy,peiwcAxis.zw),W.y);
 vec2 dxQ=vec2(dot(dx.xz,peiwcAxis.zw),dx.y),dyQ=vec2(dot(dy.xz,peiwcAxis.zw),dy.y);
 // Cohesive exposed patches grade into friable earth. All strengths are surface
 // radiance only, and not tied to an elevation band other than the hard ocean guard.
 vec3 broad=peiwcSilts(q,dxQ,dyQ,vec2(.48,.89),vec2(21.23,-27.14));
 vec3 soft=peiwcSilts(q,dxQ,dyQ,vec2(1.38,2.31),vec2(-87.64,14.61));
 vec3 fine=peiwcSilts(q,dxQ,dyQ,vec2(4.9,4.1),vec2(92.4,71.68));
 vec3 cohesion=peiwcSilts(q,dxQ,dyQ,vec2(.82,1.13),vec2(-31.9,44.41));
 float rock=smoothstep(-.19,.47,.63*broad.x+.53*cohesion.x+.39*soft.x+.04);
 // A piece of partly consolidated earth has blunt, intermittent sub-metre
 // fracture edges. The wider bands mostly turn normals instead of printing cracks.
 vec2 u=q+vec2(broad.x*.19,cohesion.x*.11);
 vec2 a=dxQ+vec2(dot(broad.yz,dxQ)*.19,dot(cohesion.yz,dxQ)*.11);
 vec2 b=dyQ+vec2(dot(broad.yz,dyQ)*.19,dot(cohesion.yz,dyQ)*.11);
 vec3 coarse=peiwcEdge(u,a,b,vec2(1.19,.53),vec2(11.6,3.21),.056);
 vec2 uf=vec2(q.x*.918+q.y*.396,-q.x*.396+q.y*.918);
 vec2 xf=vec2(dxQ.x*.918+dxQ.y*.396,-dxQ.x*.396+dxQ.y*.918);
 vec2 yf=vec2(dyQ.x*.918+dyQ.y*.396,-dyQ.x*.396+dyQ.y*.918);
 vec3 grains=peiwcEdge(uf,xf,yf,vec2(.46,.275),vec2(-17.3,43.1),.018);
 vec2 e=coarse.xy*(rock*.85)+soft.yz*(.092-.034*rock)+fine.yz*.027+
   .44*vec2(.918*grains.x-.396*grains.y,.396*grains.x+.918*grains.y);
 vec3 perturbed=normalize(outward-hori*(.72*e.x)-rise*(.72*e.y));
 float light=clamp(dot(perturbed,Sun),-.45,1.)-clamp(dot(outward,Sun),-.45,1.);
 float occlusion=.027*coarse.z*rock+.024*grains.z-.011*soft.x;
 float relief=clamp(light*.55-occlusion,-.135,.126);
 return col*(1.+fromSea*relief);
}
`;

/** Pure source preparation. No program/asset changes, never changes stock strings. */
export async function woodCurtainShaderSource(vertex:string,fragment:string,variant:Variant){
 if(!globalThis.crypto?.subtle||!(variant==='plain'||variant==='aerial')||!exactly(vertex,vMark)||!exactly(fragment,'void main(){')||
    !exactly(fragment,out[variant])||!exactly(fragment,'#include <logdepthbuf_fragment>'))return;
 if((await hash(vertex))!==woodCurtainProgramPins.vertex||
    (await hash(fragment))!==woodCurtainProgramPins[variant])return;
 const declarations='flat varying int peiwcFacet; uniform int peiwcFirst,peiwcEnd;\n';
 const candidateV=declarations+vertex.replace(vMark,
  'peiwcFacet=int(gl_VertexID>=peiwcFirst&&gl_VertexID<peiwcEnd);\n '+vMark);
 const candidateF=fragment.replace('void main(){',faceGLSL+'\nvoid main(){')
  .replace(out[variant],`if(peiwcGain==1.){
   // The uniform branch is coherent before the primitive-selection test.
   vec3 peiwcDx=dFdx(p), peiwcDy=dFdy(p);
   if(peiwcFacet==1)col=peiwcFinish(col,p,peiwcDx,peiwcDy,sun);
  }
  ${out[variant]}`);
 return Object.freeze({vertex:candidateV,fragment:candidateF});
}

export type CurtainSlicePin={
 readonly variant:Variant; readonly vertices:number; readonly first:number; readonly end:number;
 readonly positionSHA256:string; readonly uvSHA256:string; readonly slicePositionSHA256:string;
};
type K=ShaderMaterial;
type Actor=Mesh<BufferGeometry,K>;
export type CurtainDraw={
 readonly renderer:object;readonly scene:Scene;readonly camera:PerspectiveCamera;
 readonly object:Object3D;readonly geometry:BufferGeometry;readonly material:Material;
 readonly group:null|undefined|object;
};
export type CurtainSeat={
 readonly owner:Actor;readonly renderer:object;readonly scene:Scene;readonly camera:PerspectiveCamera;
 /** Future caller must attest literal default opaque list draw/program/VBO and real frame custody.
     Undefined or false always means untouched stock. This does not establish live ownership. */
 readonly attest:(draw:CurtainDraw)=>boolean;
};
const sameIdentity=(m:readonly number[])=>m.every((x,i)=>x===((i%5===0)?1:0));
const exactM=(m:K)=>
 m instanceof ShaderMaterial&&m.type==='ShaderMaterial'&&m.side===DoubleSide&&m.shadowSide===null&&m.visible&&
 !m.transparent&&m.alphaTest===0&&!m.alphaHash&&!m.alphaToCoverage&&m.opacity===1&&m.forceSinglePass&&
 m.depthWrite&&m.depthTest&&m.depthFunc===LessEqualDepth&&m.colorWrite&&m.blending===NormalBlending&&
 !m.dithering&&!m.stencilWrite&&!m.wireframe&&!m.polygonOffset&&m.clippingPlanes===null&&!m.clipping&&
 !m.lights&&!m.fog&&m.toneMapped&&!m.vertexColors&&m.glslVersion===null&&m.precision===null&&
 Object.keys(m.defines).length===0&&Object.values(m.extensions).every(v=>!v)&&m.uniformsGroups.length===0&&
 m.onBeforeCompile===Material.prototype.onBeforeCompile&&m.customProgramCacheKey===Material.prototype.customProgramCacheKey;
const exactA=(o:Actor,g:BufferGeometry,scene:Scene)=>o.type==='Mesh'&&o.parent===scene&&
 o.material instanceof ShaderMaterial&&o.geometry===g&&o.visible&&!o.castShadow&&!o.receiveShadow&&
 o.onBeforeRender===Object3D.prototype.onBeforeRender&&o.onAfterRender===Object3D.prototype.onAfterRender&&
 sameIdentity(o.matrix.elements)&&sameIdentity(o.matrixWorld.elements)&&o.position.lengthSq()===0&&
 o.quaternion.x===0&&o.quaternion.y===0&&o.quaternion.z===0&&o.quaternion.w===1&&
 o.scale.x===1&&o.scale.y===1&&o.scale.z===1;
const all=(n:number,...h:number[])=>[n,...h].every(Number.isFinite);
function attrs(g:BufferGeometry,n:number){
 if(g.index!==null||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
   Object.keys(g.attributes).sort().join()!=='position,uv'||Object.keys(g.morphAttributes).length)return;
 const p=g.attributes.position,u=g.attributes.uv;
 if(!(p instanceof BufferAttribute)||!(u instanceof BufferAttribute)||!(p.array instanceof Float32Array)||
    !(u.array instanceof Float32Array)||p.itemSize!==3||u.itemSize!==2||p.count!==n||u.count!==n||
    p.normalized||u.normalized)return;
 return [p,u] as const;
}
function approvedAxis(p:Float32Array,start:number,end:number){
 const x=p[start*3],z=p[start*3+2];
 const a=p[start*3+3]-x,b=p[start*3+5]-z,h=Math.hypot(a,b);
 if(!all(h,x,z)||h<.02)return;
 const i=a/h,j=b/h;
 for(let v=start;v<end;v+=6){
  const at=(k:number,d:number)=>p[(v+k)*3+d];
  const s=at(1,0)-at(0,0),t=at(1,2)-at(0,2),L=Math.hypot(s,t);
  if(!(L>=.02&&L<=128&&(i*s+j*t)/L>=.85)||!all(at(0,0),at(0,2),at(1,0),at(1,2),
    at(0,1),at(1,1),at(2,1),at(5,1)))return;
  if(at(0,1)!==at(1,1)||at(2,1)<WOOD_CURTAIN_OCEAN_Y+.023||at(5,1)<WOOD_CURTAIN_OCEAN_Y+.023||
    at(0,1)>=WOOD_CURTAIN_OCEAN_Y||at(2,1)!==at(3,1)||at(1,1)!==at(4,1))return;
  for(const d of [0,2]){
   if(at(0,d)!==at(2,d)||at(0,d)!==at(3,d)||at(1,d)!==at(4,d)||at(1,d)!==at(5,d))return;
  }
 }
 return new Vector4(x,z,i,j);
}
const raw=(a:Float32Array)=>new Uint32Array(a.buffer,a.byteOffset,a.length);
const bytes=(a:Uint32Array<ArrayBuffer>)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const exactWords=(local:Uint32Array,copy:Uint32Array)=>local.length===copy.length&&local.every((x,i)=>x===copy[i]);

/** Fail-closed non-installing post-sort carrier. Nothing mounts or replaces any object.
 * Off refuses without reading geometry; the same supplied draw is called exactly once.
 */
export async function prepareWoodCurtain(seat:CurtainSeat,pin:CurtainSlicePin){
 const {owner:o,renderer,scene,camera,attest}=seat,g=o.geometry,m=o.material;
 const {first,end,vertices,variant,positionSHA256,uvSHA256,slicePositionSHA256}=pin;
 if(![first,end,vertices].every(Number.isSafeInteger)||first%6!==0||end%6!==0||vertices%6!==0||
    first<0||end<=first||end>vertices||end-first>96||vertices>300000||
    !exactA(o,g,scene)||!exactM(m)||scene.overrideMaterial!==null)return;
 const ab=attrs(g,vertices);if(!ab)return;
 const [pa,ua]=ab, px=pa.array as Float32Array, ux=ua.array as Float32Array;
 const axis=approvedAxis(px,first,end);if(!axis)return;
 const pRaw=raw(px),uRaw=raw(ux),oldP=pRaw.slice(),oldU=uRaw.slice(),pv=pa.version,uv=ua.version,ver=m.version;
 const vert=m.vertexShader,frag=m.fragmentShader,uniforms=m.uniforms,wrappers=Object.entries(uniforms);
 const sun=uniforms.sun?.value;
 if(!(sun instanceof Vector3)||!all(sun.x,sun.y,sun.z)||Math.abs(sun.lengthSq()-1)>3e-7||
    wrappers.some(([key])=>key.startsWith('peiwc')))return;
 const stock=()=>{
   const live=attrs(g,vertices);
   return live?.[0]===pa&&live[1]===ua&&pa.array===px&&ua.array===ux&&pa.version===pv&&ua.version===uv&&
     exactA(o,g,scene)&&o.material===m&&exactM(m)&&m.version===ver&&g===o.geometry&&
     m.vertexShader===vert&&m.fragmentShader===frag&&m.uniforms===uniforms&&Object.keys(uniforms).length===wrappers.length&&
     wrappers.every(([k,u])=>uniforms[k]===u)&&uniforms.sun.value===sun&&all(sun.x,sun.y,sun.z)&&
     Math.abs(sun.lengthSq()-1)<=3e-7&&exactWords(pRaw,oldP)&&exactWords(uRaw,oldU);
 };
 if(!globalThis.crypto?.subtle)return;
 const authenticated=await Promise.all([
  woodCurtainShaderSource(vert,frag,variant),hash(bytes(oldP)),hash(bytes(oldU)),hash(bytes(oldP.slice(first*3,end*3))),
 ]).catch(()=>undefined);
 if(!authenticated)return;
 const [source,pSha,uSha,sSha]=authenticated;
 if(!source||pSha!==positionSHA256||uSha!==uvSHA256||sSha!==slicePositionSHA256||!stock())return;
 const gain={value:0};
 const privateUniforms:Record<string,IUniform>={...uniforms,peiwcFirst:{value:first},peiwcEnd:{value:end},peiwcAxis:{value:axis},peiwcGain:gain};
 const cand=new ShaderMaterial({side:DoubleSide,vertexShader:source.vertex,fragmentShader:source.fragment,
  uniforms:privateUniforms,name:'Detached original curtain roughness proof'});
 const ca=[...axis.toArray()], origin=privateUniforms.peiwcAxis;
 const sourceVersion=cand.version, keys=Object.keys(privateUniforms).length;
 const firstU=privateUniforms.peiwcFirst,endU=privateUniforms.peiwcEnd;
 const candidateStill=()=>exactM(cand)&&cand.version===sourceVersion&&cand.fragmentShader===source.fragment&&
   cand.vertexShader===source.vertex&&cand.uniforms===privateUniforms&&Object.keys(privateUniforms).length===keys&&
   wrappers.every(([k,u])=>privateUniforms[k]===u)&&privateUniforms.peiwcGain===gain&&gain.value===0&&
   privateUniforms.peiwcAxis===origin&&origin.value===axis&&
   axis.x===ca[0]&&axis.y===ca[1]&&axis.z===ca[2]&&axis.w===ca[3]&&
   privateUniforms.peiwcFirst===firstU&&firstU.value===first&&privateUniforms.peiwcEnd===endU&&endU.value===end;
 let inside=false,disposed=false;
 return {
  withDraw<T>(d:CurtainDraw,mode:'off'|'neutral'|'active',draw:(material:Material)=>T):T{
   if((mode!=='neutral'&&mode!=='active')||inside||disposed||d.renderer!==renderer||d.scene!==scene||d.camera!==camera||
     d.object!==o||d.geometry!==g||d.material!==m||(d.group!==null&&d.group!==undefined)||
     scene.overrideMaterial!==null||camera.reversedDepth||camera.near!==.08||camera.far!==350000)
    return draw(d.material);
   let permitted=false;
   try{permitted=attest(d)===true&&stock()&&candidateStill();}catch{permitted=false;}
   if(!permitted)return draw(d.material);
   inside=true;gain.value=mode==='active'?1:0;cand.uniformsNeedUpdate=true;
   try{return draw(cand);}
   finally{gain.value=0;cand.uniformsNeedUpdate=true;inside=false;if(disposed)cand.dispose();}
  },
  dispose(){if(!disposed){disposed=true;gain.value=0;if(!inside)cand.dispose();}},
 };
}
