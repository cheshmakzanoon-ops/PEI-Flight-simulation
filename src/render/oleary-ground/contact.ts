import {
 ClampToEdgeWrapping, DataTexture, LinearFilter, NoColorSpace, RedFormat, ShaderMaterial, UnsignedByteType, Vector4,
} from 'three';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';

export type GroundMaskPlan=Readonly<{
 // Piecewise-planar existing regular N112 local metres (x/z south).
 box:readonly [minX:number,minZ:number,maxX:number,maxZ:number];
 width:number;height:number;rawSHA:string;
}>;
const prefix='uniform sampler2D imageMap,coverMap,detailMap,paintMap;';
const varying='varying vec3 p; varying vec2 vuv;';
const worldPosition='p=w.xyz;vuv=uv;';
const receiver='olearyDryContactPoint', map='olearyDryContactMask';
const outputs=[
 'gl_FragColor=vec4(mist(col,d,p.y),1.);',
 'gl_FragColor=vec4(peiairSurface(mist(col,d,p.y),col,p,cameraPosition,d),1.);',
] as const;
const sunResponse='col*=.90+.31*light;';
const count=(s:string,t:string)=>s.split(t).length-1;
export function localContactShaders(vertex:string,fragment:string){
 const outputsFound=outputs.filter(marker=>count(fragment,marker)===1);
 if(outputsFound.length!==1||outputs.some(marker=>count(fragment,marker)>1)||
  count(vertex,varying)!==1||count(vertex,worldPosition)!==1||count(fragment,varying)!==1||count(fragment,prefix)!==1||
  count(fragment,sunResponse)!==1||!fragment.includes('if(coast<0.)discard;')||vertex.includes(receiver)||fragment.includes(receiver)||fragment.includes(map))return;
 return {
  vertex:vertex.replace(varying,varying+'\n centroid varying vec3 '+receiver+';')
   .replace(worldPosition,worldPosition+receiver+'=p;'),
  fragment:fragment.replace(varying,varying+'\n centroid varying vec3 '+receiver+';').replace(prefix,prefix+
   '\n uniform sampler2D '+map+';uniform vec4 olearyDryContactWorld;uniform float olearyDryContactGain;').replace(sunResponse,`
    // Only the one ground draw samples the bounded original-shell shadow footprint.
    // A covered centroid prevents MSAA slivers sampling outside their live terrain triangle.
    float olearyCast=0.;
    if(olearyDryContactGain>0.&&coast>28.&&d<430.){
     vec2 fit=(${receiver}.xz-olearyDryContactWorld.xy)*olearyDryContactWorld.zw;
     if(all(greaterThan(fit,vec2(0.)))&&all(lessThan(fit,vec2(1.)))){
      olearyCast=textureLod(${map},fit,0.).r*olearyDryContactGain*(1.-smoothstep(350.,430.,d));
     }
    }
    if(olearyCast>0.)col*=.90+.31*light*(1.-.78*olearyCast);
    else col*=.90+.31*light;
    `),
 };
}
export async function buildLocalContactFork(stock:ShaderMaterial,plan:GroundMaskPlan,mask:Uint8Array<ArrayBuffer>){
 const {box,width,height,rawSHA}=plan;
 if(!globalThis.crypto?.subtle||!(stock instanceof ShaderMaterial)||!stock.depthTest||!stock.depthWrite||stock.transparent||
  !Number.isInteger(width)||!Number.isInteger(height)||width<4||height<4||width>1024||height>1024||
  mask.length!==width*height||!box.every(Number.isFinite)||box[2]<=box[0]||box[3]<=box[1]||
  !/^[a-f0-9]{64}$/.test(rawSHA))return;
 const fields=[map,'olearyDryContactWorld','olearyDryContactGain'];
 if(fields.some(k=>k in stock.uniforms))return;
 const v=stock.vertexShader,f=stock.fragmentShader,u=stock.uniforms;
 const source=localContactShaders(v,f);if(!source)return;
 const raw=Uint8Array.from(mask),actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
 if(actual!==rawSHA||stock.vertexShader!==v||stock.fragmentShader!==f||stock.uniforms!==u||!raw.some(Boolean))return;
 // An exactly zero border on every side prevents clamped edges from carrying shade farther.
 for(let y=0;y<height;y++)if(raw[y*width]||raw[y*width+width-1])return;
 for(let x=0;x<width;x++)if(raw[x]||raw[(height-1)*width+x])return;
 const texture=new DataTexture(raw,width,height,RedFormat,UnsignedByteType);
 texture.name='O’Leary · bounded dry land shadow footprint';
 texture.flipY=false;texture.generateMipmaps=false;texture.unpackAlignment=1;texture.colorSpace=NoColorSpace;
 texture.minFilter=texture.magFilter=LinearFilter;texture.wrapS=texture.wrapT=ClampToEdgeWrapping;texture.needsUpdate=true;
 const gain={value:0},world=new Vector4(box[0],box[1],1/(box[2]-box[0]),1/(box[3]-box[1]));
 const material=forkLiveShaderUniforms(stock,{
  [map]:{value:texture},olearyDryContactWorld:{value:world},olearyDryContactGain:gain,
 });
 material.vertexShader=source.vertex;material.fragmentShader=source.fragment;
 material.name='O’Leary · signed dry land colour-only receiver';
 let live=true;
 return {material,gain,texture,
  current:()=>live&&stock.vertexShader===v&&stock.fragmentShader===f&&stock.uniforms===u&&
   Object.entries(u).every(([k,ptr])=>ptr===material.uniforms[k]),
  dispose(){if(!live)return;live=false;gain.value=0;material.dispose();texture.dispose();}};
}
