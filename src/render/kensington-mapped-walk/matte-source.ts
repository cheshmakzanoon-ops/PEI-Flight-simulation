/** Neutral artist finish for one mapped corridor. Shape and surveyed material are not inferred from this shader. */
export type Stages=Readonly<{vertex:string;fragment:string}>;
export const sourceWalkReceipt={
 osmWay:1285029106,clip:'cd6640bfb465d0bc8f2f378be6110f6a46df023d14aa0c6fb5430aaa99c0c29b',
 geometry:'f588a10bc83f9739dac5f8989fa2c7428369e34e3f5848d0485e9893b87666d8',
 rows:[84,240],widthRepresentationalM:1.2,
}as const;
export const stockPins={
 vertex:{bytes:316,sha:'0ed8339d0bcc55df61b77e4bb9cb0d416db8c061329b389371525a60514d7d5a'},
 fragment:{bytes:3487,sha:'8015889deffe0a57968c712b1df4ba55db3d79f491fb43100a8c87746a7ae1fe'},
}as const;
const first='  vec3 c=vec3(.284,.284,.253);';
const last='  c*=.655+.44*slope;';
const pigment=`
  // Unclassified dry matte material for one source-aligned virtual sidewalk.
  // Not a material survey: no assigned concrete/asphalt, joint or curb.
  vec3 c=vec3(.174,.168,.154);
  float body=wNoise(wp.xz*.173+vec2(-9.15,4.51))-.5;
  float mineral=wNoise(vec2(coords.x*.68+1.86,coords.y*.46+2.70))-.5;
  float pebbles=wNoise(wp.xz*2.28+vec2(11.4,-7.31))-.5;
  float micro=1.-smoothstep(.11,.53,spectral);
  c*=1.+.079*body+.047*mineral*(1.-smoothstep(.49,1.64,spectral))+.061*pebbles*micro;
  float wear=(.65+.35*body)*smoothstep(.62,1.,lip);
  c=mix(c,.858*c+vec3(.009,.006,.001),wear*.37);
  if(walk.y>.5)c*=.89+.040*body;
  // The measured drawable tract already stops here. Only modest pigment
  // darkening within the existing encoded chainage; exact stock alpha.
  float toEnd=min(coords.y-8.9289894104,121.5973663330-coords.y);
  c*=1.-.073*(1.-smoothstep(.10,1.85,toEnd));
`;
const text=new TextEncoder();
const sha=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),
 x=>x.toString(16).padStart(2,'0')).join('');
export async function composeMutedWalk(raw:Stages,proof:typeof sourceWalkReceipt):Promise<Stages|undefined>{
 try{
  if(!globalThis.crypto?.subtle||!proof||proof.osmWay!==sourceWalkReceipt.osmWay||proof.geometry!==sourceWalkReceipt.geometry||
   proof.clip!==sourceWalkReceipt.clip||proof.widthRepresentationalM!==sourceWalkReceipt.widthRepresentationalM||
   proof.rows?.length!==2||proof.rows[0]!==84||proof.rows[1]!==240)return;
  for(const k of ['vertex','fragment']as const){
   const b=text.encode(raw[k]),pin=stockPins[k];if(b.length!==pin.bytes||await sha(b)!==pin.sha)return;
  }
  if(raw.fragment.split(first).length!==2||raw.fragment.split(last).length!==2)return;
  const a=raw.fragment.indexOf(first),z=raw.fragment.indexOf(last);
  if(a<0||z<=a)return;
  return Object.freeze({vertex:raw.vertex,fragment:raw.fragment.slice(0,a)+pigment+raw.fragment.slice(z)});
 }catch{return;}
}
