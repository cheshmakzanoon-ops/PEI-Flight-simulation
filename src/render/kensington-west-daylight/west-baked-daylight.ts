/** Detached installation-free option for one exact original Kensington ground program. */
import {DataTexture,LinearFilter,NoColorSpace,RedFormat,UnsignedByteType} from 'three';
type Stages=Readonly<{vertex:string;fragment:string}>;
type Form='raw'|'linked';
const W=176,H=180;
const raster='cc055fbf109377469f32bc919d4d12ec6f27c05dac8bbf605bb951992816c1c4';
const enc=new TextEncoder();
const pins={
 raw:['a71f9476607f8cb5313693f8558281963fdffa6ec6cbc0c8591010505eba9496','549b8630e8923a73d570fb931553a443763419daef5c14be3678458cf70bf84c'],
 linked:['82b0e70cfb51e1520b71a2ed51c58567aec062d3571606ee8a5d11ddfa9e1c48','e8177237a5a26adb4b477d43ef43a4470ea0aae4ca8c0d6992324cddc1787d54'],
}as const;
const bytes=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
const attach=(source:string,key:string,text:string)=>{
 if(source.split(key).length!==2)throw Error('Unexpected original ground shader boundary');
 return source.replace(key,()=>key+text);
};
export async function traceWestDaylight(source:Stages,form:Form){
 if(form!=='raw'&&form!=='linked')return;
 try{
  const [v,f]=await Promise.all([bytes(enc.encode(source.vertex)),bytes(enc.encode(source.fragment))]);
  if(v!==pins[form][0]||f!==pins[form][1])return;
  const slot=' varying vec3 p; varying vec2 vuv;';
  const factor=' col*=.90+.31*light;';
  const frag=attach(attach(source.fragment,slot,'\nuniform highp sampler2D westBakedDaylight;'),factor,`
 vec2 westLightXZ=p.xz-vec2(-33754.,7080.);
 if(d<265.&&n.y>.74&&all(greaterThan(westLightXZ,vec2(0.)))&&all(lessThan(westLightXZ,vec2(88.,90.)))){
  float k=textureLod(westBakedDaylight,westLightXZ/vec2(88.,90.),0.).r;
  float strength=k*(1.-smoothstep(150.,265.,d))*smoothstep(.74,.93,n.y);
  // The established ambient .90 floor stays intact. Attenuate only the direct .31 term.
  if(strength>0.)col*=(.90+.31*light*(1.-strength))/(.90+.31*light);
 }
`);
  return Object.freeze({vertex:source.vertex,fragment:frag});
 }catch{return;}
}
export async function loadWestDaylight(bytesR8:Uint8Array){
 if(bytesR8.length!==W*H)return;
 const copy=Uint8Array.from(bytesR8);
 if(await bytes(copy)!==raster)return;
 const texture=new DataTexture(copy,W,H,RedFormat,UnsignedByteType);
 texture.colorSpace=NoColorSpace;texture.generateMipmaps=false;texture.flipY=false;
 texture.minFilter=texture.magFilter=LinearFilter;texture.unpackAlignment=1;texture.needsUpdate=true;
 return texture;
}
