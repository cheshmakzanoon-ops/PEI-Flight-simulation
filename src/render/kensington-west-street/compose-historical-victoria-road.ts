/** Dated road-marking study, as virtual artwork only. Geometry and traffic semantics unchanged. */
type Pair=Readonly<{vertex:string;fragment:string}>;
const originalR='781b840e4e36db964e4cf2f54f00fb786b2e6521853222445d9e5a56a9a65423';
const source='5131b73594adabc5266c2d04e877927694c0de869da2c3f13d8879ff74810f82';
const expected=[
 'baef5875cc2ed943578d1c324103f1d5a29b972d2bd430567ea4771ab123e881',
 '86af7550ddc2865bf77ea56d28ef6e74602b73d395ccd5a6842a7faabb9cee30',
]as const;
const hash=async(a:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(a))),b=>b.toString(16).padStart(2,'0')).join('');
const set=(s:string,k:string,w:string)=>{
 if(s.split(k).length!==2)throw Error('Unexpected original R shader');
 return s.replace(k,()=>k+w);
};
const header=`
flat in highp int westVicPaintRoute;
float westVicStripe(float x,float center,float width,float fw){
 float p=x-center;float r=width*.5;
 return max(0.,min(p+fw*.5,r)-max(p-fw*.5,-r))/fw;
}
vec3 westVicPaint(vec3 base,vec2 p,float segmentFootprint,float latWidth,float dist){
 if(westVicPaintRoute==0||dist>=290.||segmentFootprint>=3.7)return base;
 // The source-aligned western span uses the existing modeled width. Neither
 // virtual lateral offset nor line start is claimed as a survey dimension.
 vec2 start=vec2(-33707.2222900284,7110.9745277359);
 vec2 end=vec2(-33801.4483731533,7165.1655560659);
 vec2 along=normalize(end-start);
 vec2 loc=p-start;
 float d=dot(loc,along),n=dot(loc,vec2(-along.y,along.x));
 if(d<=9.5||d>=length(end-start)-1.5||abs(n)>4.7)return base;
 float gate=smoothstep(9.5,15.0,d)*smoothstep(1.5,7.5,length(end-start)-d)
   *(1.-smoothstep(160.,290.,dist))*(1.-smoothstep(1.15,3.7,segmentFootprint));
 if(gate<=0.)return base;
 float fw=max(latWidth,.015);
 float wear=.93+.07*sin(d*.73+cos(d*.12)*.5);
 float center=(westVicStripe(n,.118,.115,fw)+westVicStripe(n,-.118,.115,fw))*gate*wear;
 float edge=(westVicStripe(n,4.28,.105,fw)+westVicStripe(n,-4.28,.105,fw))*gate*wear;
 return mix(mix(base,vec3(.61,.385,.041),clamp(.91*center,0.,1.)),vec3(.61,.59,.52),clamp(.78*edge,0.,1.));
}
`;
export async function composeHistoricalVictoriaRoad(a:Pair,receipt:{positions:string;source:string;vertices:number}){
 if(receipt.positions!==originalR||receipt.source!==source||receipt.vertices!==9258)return;
 try{
  const [v,f]=await Promise.all([hash(a.vertex),hash(a.fragment)]);
  if(v!==expected[0]||f!==expected[1])return;
  let vertex=set(a.vertex,'#include <common>','\nflat out highp int westVicPaintRoute;');
  vertex=set(vertex,'#include <begin_vertex>',`
westVicPaintRoute=(gl_VertexID>=198&&gl_VertexID<222)?1:0;
`);
  let fragment=set(a.fragment,'#include <common>','\n'+header);
  fragment=set(fragment,'#include <roughnessmap_fragment>',`
 // Evaluate the chart derivative uniformly before per-span conditions.
 vec2 westSide=normalize(vec2(54.1910283300,94.2260831249));
 float westVicDx=fwidth(dot(vRoadWorld,westSide));
 diffuseColor.rgb=westVicPaint(diffuseColor.rgb,vRoadWorld,px,westVicDx,distance(cameraPosition.xz,vRoadWorld));
`);
  return Object.freeze({vertex,fragment});
 }catch{return;}
}
