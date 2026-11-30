/** Detached original alternate face finish only; no live app or draw enrollment. */
import {SOURCE} from './wall-pins.generated.ts';

type ShaderStrings=Readonly<{vertexShader:string;fragmentShader:string}>;
type WordName=keyof typeof SOURCE.pin.words;
type StockWords=Readonly<Record<WordName,string>>;
export type TignishStudyProof=Readonly<{
 tile:string; atlas:string; wire:string; vertexCount:number; start:number; nonindexed:boolean;
 longitudeScale:number; typedWords:StockWords
}>;
export const TIGNISH_ART_SCOPE=Object.freeze(SOURCE.roles.map(r=>r.ordinal));
export const ART_GAIN_NAME='tignishFinishGain';
const PREVIEW_ROLES=SOURCE.roles.map((q,i)=>{return {...q,role:i+1};});
const once=(s:string,k:string)=>s.includes(k)&&s.indexOf(k)===s.lastIndexOf(k);
const replaceOne=(s:string,a:string,b:string)=>{if(!once(s,a))throw Error('Tignish original shader anchor differs');return s.replace(a,b);};

export function enrolledStockWords(p:TignishStudyProof){
 const {pin}=SOURCE;
 if(p.tile!==pin.id||p.atlas!==SOURCE.atlas||p.wire!==pin.wire||p.start!==0||p.vertexCount!==pin.drawingVertexCount||p.nonindexed!==true||
  Object.keys(p.typedWords).length!==6)return false;
 const uv=p.longitudeScale===pin.authorizedChromiumUV?pin.nativeUV:p.longitudeScale===pin.authorizedNodeUV?pin.words.uv:null;
 return uv!==null&&(Object.entries(pin.words) as [WordName,string][]).every(([k,h])=>p.typedWords[k]===(k==='uv'?uv:h));
}
export function tignishArtRoleForVertex(id:number){
 if(!Number.isSafeInteger(id)||id<0||id>=SOURCE.pin.drawingVertexCount)return 0;
 for(const q of PREVIEW_ROLES)if(q.spans.some(([lo,hi])=>id>=lo&&id<hi))return q.ordinal;
 return 0;
}

// Handmade muted derived-tint treatments. These values are illustration,
// not actual paint/gps/individual opening or historical material evidence.
export const TIGNISH_FINISH=Object.freeze({
 48:Object.freeze({lapM:.203,phase:1.61,pigment:Object.freeze([.996,.951,.935] as const),casement:1.00}),
 237:Object.freeze({lapM:.225,phase:3.08,pigment:Object.freeze([.975,.931,.859] as const),casement:.96}),
 262:Object.freeze({lapM:.184,phase:5.88,pigment:Object.freeze([.874,.952,.926] as const),casement:1.05}),
 354:Object.freeze({lapM:.244,phase:4.21,pigment:Object.freeze([.999,.927,.894] as const),casement:.99}),
 573:Object.freeze({lapM:.194,phase:.57,pigment:Object.freeze([.887,.973,1.097] as const),casement:.93})
});

export const ART_RULES=Object.freeze({
 gridMetres:Object.freeze([2.62,3.08] as const),oldWindowXY:Object.freeze([.17,.23,.79,.82] as const),
 casing:Object.freeze([.205,.247,.755,.803] as const),
 reveal:Object.freeze([.248,.286,.712,.764] as const),
 sash:Object.freeze([.290,.320,.670,.730] as const),
 divider:Object.freeze([.454,.320,.506,.730] as const),
 sill:Object.freeze([.213,.252,.747,.289] as const),
 maxLinearDelta:Object.freeze([-.079,.083] as const)
});
const gfloat=(n:number)=>Number.isInteger(n)?n.toFixed(1):String(n);
const four=(z:readonly number[])=>z.map(gfloat).join(',');
const bodyCases=PREVIEW_ROLES.map(({ordinal,eaveY,role})=>{
 const c=TIGNISH_FINISH[ordinal];
 return ` if(twId==${role}){twData=vec4(${four([eaveY,c.lapM,c.phase,c.casement])});twPigment=vec3(${four(c.pigment)});}`;
}).join('\n');
/** All sizes are from the old meter-like UV / world Y, not screen or guessed geometry. */
export const WEATHERED_WALL_GLSL=/* glsl */`
uniform float tignishFinishGain;

float twInterval(float twX,float twDx,float twLo,float twHi){
 return clamp((area(twX+twDx*.5,twLo,twHi)-area(twX-twDx*.5,twLo,twHi))/twDx,0.,1.);
}
float twRect(vec2 twP,vec2 twDx,vec4 twAB){
 return twInterval(twP.x,twDx.x,twAB.x,twAB.z)*twInterval(twP.y,twDx.y,twAB.y,twAB.w);
}
vec3 twSiding(vec3 twStock,vec3 twTint,vec2 twUV,vec3 twWorld,vec3 twFoot,float twSun,int twId){
 vec4 twData=vec4(0.);
 vec3 twPigment=vec3(1.);
${bodyCases}
 float twAlong=dot(twWorld.xz-vec2(-63974.98046875,-52595.58984375),vec2(.162,.224));
 float twHigh=twUV.y;
 // Continuous gentler changes at scale; no per-frame/blinking grain or copied map.
 float twCloud=.5+.5*sin(twAlong+twData.z+twWorld.y*.191);
 float twWeather=.976+.047*(twCloud-.5)+.018*sin(twAlong*.33-twData.z);
 float twBase=1.-smoothstep(.21,1.49,twHigh);
 float twToe=1.-(.052+.062*twCloud)*twBase;
 vec3 twBody=twTint*twPigment*twWeather*twToe*(.824+.176*smoothstep(0.,3.8,twHigh));
 // True horizontal wall courses; the elevation phase is the existing same
 // old cap on each side of the same shell, rather than a ground slope.
 float twLap=twData.y;
 float twHeight=(twWorld.y-twData.x)/twLap;
 float twBandWidth=max(.004,twFoot.z/twLap);
 float twFade=1.-smoothstep(.26,.95,twBandWidth);
 float twLapLow=twInterval(twHeight,twBandWidth,.768,.938);
 float twLapEdge=twInterval(twHeight,twBandWidth,.046,.184);
 twBody*=1.+twFade*(.040*twLapEdge-.113*twLapLow);
 vec2 twP=twUV/vec2(${four(ART_RULES.gridMetres)});
 vec2 twPixels=max(vec2(.004),twFoot.xy/vec2(${four(ART_RULES.gridMetres)}));
 float twCasing=twRect(twP,twPixels,vec4(${four(ART_RULES.casing)}));
 float twPocket=twRect(twP,twPixels,vec4(${four(ART_RULES.reveal)}));
 float twSash=twRect(twP,twPixels,vec4(${four(ART_RULES.sash)}));
 float twSplit=twRect(twP,twPixels,vec4(${four(ART_RULES.divider)}));
 float twSill=twRect(twP,twPixels,vec4(${four(ART_RULES.sill)}));
 // Subdued painted wood relief. The old pane centres and density remain;
 // bright trim never extends beyond the original stylized window chart.
 float twUp=smoothstep(2.80,4.60,twHigh);
 vec3 twTrim=twBody*(twData.w*(1.18+.09*twSun)+.059*twCloud)+vec3(.010,.010,.008);
 vec3 twPane=mix(vec3(.038,.051,.055),vec3(.073,.101,.108),.28+.51*twSun+.10*twCloud);
 twPane*=.94+.065*twUp+.085*twCloud;
 vec3 twResult=mix(twBody,twTrim,twCasing*(.88-.11*twUp));
 twResult=mix(twResult,twTrim*.48,twPocket*.78);
 twResult=mix(twResult,twPane,twSash*.88);
 twResult=mix(twResult,twTrim*.82,twSplit*.90);
 twResult=mix(twResult,twTrim*(1.01+.06*twSun),twSill*.69);
 float twDistant=1.-smoothstep(.77,2.15,max(twFoot.x,twFoot.y));
 vec3 twChange=clamp(twResult-twStock,vec3(${gfloat(ART_RULES.maxLinearDelta[0])}),vec3(${gfloat(ART_RULES.maxLinearDelta[1])}));
 return twStock+twChange*(.91*twDistant*clamp(tignishFinishGain,0.,1.));
}
`;

const MAIN=' void main(){';
const ATTR=' attribute float topFlag, facadeStyle;';
const ASSIGN=' void main(){vec4 p=modelMatrix*vec4(position,1.);';
const LEGACY='  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);';
const DERIV=' vec3 c=tint,n=normalize(normalW);';
const select=PREVIEW_ROLES.map(q=>{
 const passages:{lo:number;hi:number}[]=[];
 for(const [lo,hi]of q.spans){
  const last=passages.at(-1);
  if(last&&last.hi===lo)last.hi=hi;
  else passages.push({lo,hi});
 }
 return ' if('+passages.map(({lo,hi})=>'(gl_VertexID>='+lo+'&&gl_VertexID<'+hi+')').join('||')+')tignishFinishRole='+q.role+';';
}).join('\n');
const declaration='\n flat out int tignishFinishRole;\n';
const route='\n tignishFinishRole=0;\n'+select+'\n';
const frag='\n flat in int tignishFinishRole;\n'+WEATHERED_WALL_GLSL;
const foot=' vec3 twFoot=vec3(.004);\n if(tignishFinishGain>0.)twFoot=max(vec3(.004),vec3(fwidth(uv2d),fwidth(wp.y)));\n';
const write='\n  if(tignishFinishGain>0.&&tignishFinishRole>0&&roof<.5&&abs(facade)<.1&&abs(n.y)<.01)\n   c=twSiding(c,tint,uv2d,wp,twFoot,k,tignishFinishRole);\n';
const sha=async(s:string)=>{
 const x=new TextEncoder().encode(s);
 const v=await crypto.subtle.digest('SHA-256',x);
 return Array.from(new Uint8Array(v),a=>a.toString(16).padStart(2,'0')).join('');
};
/**
 * Prepare one checked detached shader pair. A convenient proof tuple is
 * provenance, not a runtime lease. This API never attaches material or data.
 */
export async function exactTignishArtSources(stock:ShaderStrings,p:TignishStudyProof,
 target:'unexpanded-three'|'exact-expanded-offline'= 'unexpanded-three'){
 if(!enrolledStockWords(p))return;
 const expected=target==='unexpanded-three'?[SOURCE.pin.stockV,SOURCE.pin.stockF]:
  target==='exact-expanded-offline'?SOURCE.native:[];
 const got=await Promise.all([sha(stock.vertexShader),sha(stock.fragmentShader)]);
 if(got[0]!==expected[0]||got[1]!==expected[1])return;
 const v=replaceOne(replaceOne(stock.vertexShader,ATTR,ATTR+declaration),ASSIGN,ASSIGN+route);
 const f=replaceOne(replaceOne(replaceOne(stock.fragmentShader,MAIN,frag+MAIN),DERIV,foot+DERIV),LEGACY,LEGACY+write);
 return Object.freeze({vertexShader:v,fragmentShader:f,scope:'exact old 25 Tignish wall quads; no wall data replaced' as const});
}
/** Verification only: all original source outside the four splices is literal. */
export function stripTignishArtInsertions(p:ShaderStrings){
 let a=p.vertexShader,b=p.fragmentShader;
 for(const s of [declaration,route])a=replaceOne(a,s,'');
 for(const s of [frag,foot,write])b=replaceOne(b,s,'');
 return {vertexShader:a,fragmentShader:b};
}
