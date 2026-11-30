import {BufferAttribute,BufferGeometry,ClampToEdgeWrapping,LinearFilter,LinearMipmapLinearFilter,ShaderMaterial,SRGBColorSpace,Texture, type Mesh, type Scene} from 'three';

/** One literal original street-facing wall, no new shell/facade geometry. */
export const SOURIS_CIVIC_FRONT=Object.freeze({
 atlas:'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557',
 tile:'q130331',ordinal:72,wire:'a7ee1263f0c19b2b570f24cf1874c0e882b895d778ad63ab3939d8adcaca7d55',
 row:'4a8640174516455adddabd75df45ba8e9210719180287a31a3f2814991350df1',
 P:'147766e2211c88bfcfbf2ffccbbb652b2ae8031adf9a249847658ec25723cacd',
 top:'5ccbd1960a79bb3063f462165e58d6f1bc31f6e2c51cb422b7e17543fb5cf5bc',
 E:'0c77660bb3d009ed83d18c28328a1c8535e6d43fa8ad8fe1b61c3092f771e731',
 first:4890,end:4896,indexCount:34203,world:[71652.8143997415,0,16878.58779610625] as const,
 face:[889.14111328125,12.564253807067871,-770.902099609375,889.14111328125,27.310401916503906,-770.902099609375,
  880.4669189453125,27.310401916503906,-773.4588012695312,889.14111328125,12.564253807067871,-770.902099609375,
  880.4669189453125,27.310401916503906,-773.4588012695312,880.4669189453125,12.44512939453125,-773.4588012695312] as const,
 u0:-4.45,u1:4.45,y0:12.58,y1:21.69,width:512,height:544,
 bytes:220774,image:'art/souris-town-front.webp',imageSHA:'96ffd6946cec9c34da093c78b75af257c3579e4b5f593361e96de64075c36f25',
});
type Token=Readonly<{atlas:string;tile:string;ordinal:number;wire:string;row:string}>;
export type FrontOwner=Mesh<BufferGeometry,ShaderMaterial>;
const geometries=(o:FrontOwner,parent:Scene)=>{
 const g=o.geometry,m=o.material,M=o.matrixWorld.elements,K=SOURIS_CIVIC_FRONT;
 const p=g.getAttribute('position'),tag=g.getAttribute('topFlag'),idx=g.index;
 if(o.parent!==parent||!o.visible||o.layers.mask!==1||!(m instanceof ShaderMaterial)||m.transparent||!m.depthTest||!m.depthWrite||
    m.uniformsGroups.length||o.renderOrder!==0||g.groups.length||g.indirect||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
    !(p instanceof BufferAttribute)||p.itemSize!==3||p.normalized||!(p.array instanceof Float32Array)||p.count!==34251||
    !(tag instanceof BufferAttribute)||tag.itemSize!==1||tag.normalized||!(tag.array instanceof Float32Array)||tag.count!==p.count||
    !idx||idx.count!==K.indexCount||idx.itemSize!==1||idx.normalized||!(idx.array instanceof Uint16Array)||
    ![1,0,0,0,0,1,0,0,0,0,1,0,...K.world,1].every((v,i)=>M[i]===v))return;
 for(let i=0;i<K.end-K.first;i++){
  const v=K.first+i,base=i*3;
  if(p.getX(v)!==K.face[base]||p.getY(v)!==K.face[base+1]||p.getZ(v)!==K.face[base+2]||tag.getX(v)!==0)return;
 }
 if(!idx.array.includes(K.first)||!idx.array.includes(K.end-1))return;
 return {p,tag,idx};
};
const h=async(raw:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
const hashAttr=(a:BufferAttribute)=>h(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength).slice().buffer);

export async function issueSourisFront(o:FrontOwner,parent:Scene,t:Token,signal?:AbortSignal) {
 const K=SOURIS_CIVIC_FRONT;
 if(!t||t.atlas!==K.atlas||t.tile!==K.tile||t.ordinal!==K.ordinal||t.wire!==K.wire||t.row!==K.row||signal?.aborted)return;
 const b=geometries(o,parent);if(!b)return;
 const g=o.geometry,m=o.material,V=m.vertexShader,F=m.fragmentShader;
 const attrs=Object.entries(g.attributes).map(([k,a])=>({k,a,array:a.array,version:a instanceof BufferAttribute?a.version:a.data.version}));
 const e=b.idx.array,v=b.idx.version;
 const live=()=>{
  const a=geometries(o,parent);
  return !!a&&o.geometry===g&&o.material===m&&m.vertexShader===V&&m.fragmentShader===F&&
   a.idx===b.idx&&a.idx.array===e&&a.idx.version===v&&a.p===b.p&&a.tag===b.tag&&
   Object.keys(g.attributes).length===attrs.length&&attrs.every(({k,a,array,version})=>g.getAttribute(k)===a&&a.array===array&&
    (a instanceof BufferAttribute?a.version:a.data.version)===version);
 };
 try{
  const [p,t,e]=await Promise.all([hashAttr(b.p),hashAttr(b.tag),hashAttr(b.idx)]);
  if(signal?.aborted||!live()||p!==K.P||t!==K.top||e!==K.E)return;
  return {owner:o,material:m,geometry:g,isLive:live};
 }catch{return;}
}
const vertexKey='gl_Position=projectionMatrix*viewMatrix*p;';
const colorKey='\n }else{c*=1.-.11*fine*band(uv2d.x*1.8,.0,.17);}';
const valid=(s:string,k:string)=>s.indexOf(k)>=0&&s.indexOf(k)===s.lastIndexOf(k);
const plateGLSL=`
 flat varying int sourisCivicWallRole;
 uniform sampler2D sourisCivicPlate;
 uniform float sourisCivicFrontGain;

 float sourisCivicPaint(vec3 host,vec3 cameraRel,inout vec3 stock,float d){
   if(sourisCivicWallRole!=1||sourisCivicFrontGain!=1.||roof>.5)return 0.;
   const vec2 origin=vec2(72537.61841585,16106.40734567);
   const vec2 U=vec2(.9592016581,.2827227955);
   vec2 xy=vec2((dot(host.xz-origin,U)+4.45)/8.90,(21.69-host.y)/9.11);
   vec2 dx=dFdx(xy),dy=dFdy(xy);
   if(dot(cameraRel.xz,vec2(-U.y,U.x))<=0.||any(lessThanEqual(xy,vec2(0.)))||
      any(greaterThanEqual(xy,vec2(1.))))return 0.;
   // Original authored relief plate provides restrained surface albedo.
   // The original material still performs its own sun, shade, fog, output
   // conversion and coverage exactly once.
   vec4 plate=textureGrad(sourisCivicPlate,xy,dx,dy);
   float gain=plate.a*(1.-smoothstep(220.,480.,d));
   if(gain>0.)stock=mix(stock,plate.rgb,gain);
   return gain;
 }
`;
export function patchSourisCivicFront(V:string,F:string){
 if(V.includes('sourisCivicWallRole')||F.includes('sourisCivicPlate')||
    !valid(V,vertexKey)||!valid(F,colorKey)||!valid(F,'\n void main(){')||
    V.includes('#version')||F.includes('#version'))return;
 const k=F.indexOf('\n void main(){');
 const v='flat varying int sourisCivicWallRole;\n'+V.replace(vertexKey,
  'sourisCivicWallRole=(gl_VertexID>=4890 && gl_VertexID<4896)?1:0;'+vertexKey);
 const f=F.slice(0,k)+plateGLSL+F.slice(k).replace(colorKey,colorKey+
  '\n if(sourisCivicFrontGain==1.)sourisCivicPaint(wp,cameraPosition-wp,c,d);');
 return {vertexShader:v,fragmentShader:f};
}
export async function readSourisCivicPlate(base:string,signal:AbortSignal,request:typeof fetch=fetch){
 const K=SOURIS_CIVIC_FRONT;
 try{
  if(signal.aborted)return;
  const res=await request(base+K.image,{signal,mode:'same-origin'});
  if(!res.ok)return;
  const bytes=await res.arrayBuffer();
  if(signal.aborted||bytes.byteLength!==K.bytes||await h(bytes)!==K.imageSHA)return;
  const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/webp'}),
    {premultiplyAlpha:'none',imageOrientation:'none',colorSpaceConversion:'none'});
  if(signal.aborted||bitmap.width!==K.width||bitmap.height!==K.height){bitmap.close();return;}
  const t=new Texture(bitmap);
  t.colorSpace=SRGBColorSpace;t.flipY=false;t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;
  t.magFilter=LinearFilter;t.wrapS=ClampToEdgeWrapping;t.wrapT=ClampToEdgeWrapping;
  t.addEventListener('dispose',()=>bitmap.close());
  t.needsUpdate=true;return t;
 }catch{return;}
}
export function makeSourisCivicFront(before:ShaderMaterial,plate:Texture){
 const s=patchSourisCivicFront(before.vertexShader,before.fragmentShader);
 if(!s||before.uniformsGroups.length||!before.depthWrite||before.transparent)return;
 const copy=new ShaderMaterial().copy(Object.create(before,{uniforms:{value:{}}}) as ShaderMaterial);
 const gain={value:0};
 copy.vertexShader=s.vertexShader;copy.fragmentShader=s.fragmentShader;
 copy.uniforms={...before.uniforms,sourisCivicPlate:{value:plate},sourisCivicFrontGain:gain};
 return {material:copy,gain,release(){copy.dispose();plate.dispose();}};
}
