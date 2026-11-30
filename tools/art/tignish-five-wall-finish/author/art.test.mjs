import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SOURCE} from './wall-pins.generated.ts';
import {exactTignishArtSources,enrolledStockWords,tignishArtRoleForVertex,stripTignishArtInsertions,
 ART_RULES,TIGNISH_FINISH,TIGNISH_ART_SCOPE,WEATHERED_WALL_GLSL} from './tignish-aged-walls.ts';
const actualOld=JSON.parse(readFileSync('inputs/OLD-WALL-WORDS.json','utf8'));
const s={vertexShader:readFileSync('inputs/stock.vert.glsl','utf8'), fragmentShader:readFileSync('inputs/stock.frag.glsl','utf8')};
const p={tile:'q22301',atlas:SOURCE.atlas,wire:SOURCE.pin.wire,vertexCount:33276,start:0,nonindexed:true,
 longitudeScale:SOURCE.pin.authorizedNodeUV,typedWords:SOURCE.pin.words};
test('every draw vertex and every three-word primitive, not just five positive canaries',async()=>{
 assert.deepEqual(TIGNISH_ART_SCOPE,[48,237,262,354,573]);
 const seen=new Int32Array(33276),editor=new Int32Array(33276);
 const sql=await exactTignishArtSources(s,p);assert(sql);
 const lines=sql.vertexShader.split('\n').filter(x=>x.includes(')tignishFinishRole='));
 assert.equal(lines.length,5);
 for(const [i,q]of actualOld.roles.entries()){
  const line=lines[i];
  for(const face of q.faces){
   const [a,b]=face.span;assert.equal(a%3,0);assert.equal(b-a,6);
   for(let t=a;t<b;t++){assert.equal(seen[t],0);seen[t]=q.ordinal;}
  }
  for(const a of line.matchAll(/gl_VertexID>=([0-9]+)&&gl_VertexID<([0-9]+)/g)){
   for(let i=+a[1];i<+a[2];i++){assert.equal(editor[i],0);editor[i]=q.ordinal;}
  }
 }
 assert.deepEqual(editor,seen);
 let sum=0;
 for(let t=0;t<seen.length;t++){
  assert.equal(tignishArtRoleForVertex(t),seen[t]);
  assert.equal(seen[t],seen[t-t%3]);sum+=Number(seen[t]>0);
 }
 assert.equal(sum,25*6);
 for(const x of [-1,33276,Infinity,NaN,0.5,5589,21918,21924,5640,10605,10745,6642,6806]){
  assert.equal(tignishArtRoleForVertex(x),0);
 }
});
test('exact two logical longitude/UV pairs only; reject any alternate tags or recursion',async()=>{
 assert(enrolledStockWords(p));assert(enrolledStockWords({...p,longitudeScale:SOURCE.pin.authorizedChromiumUV,
  typedWords:{...p.typedWords,uv:SOURCE.pin.nativeUV}}));
 for(const q of [{tile:'q221232'},{atlas:'x'},{wire:'x'},{nonindexed:false},{vertexCount:33275},{start:3},
 {longitudeScale:76762.59317717303},{longitudeScale:NaN},{longitudeScale:SOURCE.pin.authorizedChromiumUV},
 {typedWords:{...p.typedWords,uv:SOURCE.pin.nativeUV}},
 {typedWords:{...p.typedWords,normal:'x'}},{typedWords:{...p.typedWords,unknown:'x'}}]){
  assert(!enrolledStockWords({...p,...q}));assert.equal(await exactTignishArtSources(s,{...p,...q}),undefined);
 }
 for(const altered of [{...s,vertexShader:s.vertexShader+'\n'},{...s,fragmentShader:s.fragmentShader.replace('.61+.51*k','.60+.51*k')}])
  assert.equal(await exactTignishArtSources(altered,p),undefined);
 const q=await exactTignishArtSources(s,p);assert.equal(await exactTignishArtSources(q,p),undefined);
});
test('only five exact insertions; neutral route and protected stock direct/mist chain literal',async()=>{
 const q=await exactTignishArtSources(s,p);assert(q);
 assert.deepEqual(stripTignishArtInsertions(q),s);
 assert(q.vertexShader.includes('flat out int tignishFinishRole'));
 assert(q.fragmentShader.includes('flat in int tignishFinishRole'));
 assert(q.fragmentShader.includes('uniform float tignishFinishGain;'));
 const main=q.fragmentShader.slice(q.fragmentShader.lastIndexOf(' void main(){'));
 assert(main.indexOf('if(tignishFinishGain>0.)twFoot')<main.indexOf('float k=clamp'));
 const first=main.indexOf('if(tignishFinishGain>0.&&tignishFinishRole>0&&roof<.5&&abs(facade)<.1&&abs(n.y)<.01)');
 assert(first>0&&main.indexOf('twFoot')<first&&main.indexOf('c*=.61+.51*k;')>first);
 assert(!q.fragmentShader.includes('tignishOldMode')&&!q.vertexShader.includes('tignishOldMode'));
 assert(!/(gl_Frag|gl_Position|\bdiscard\b|\bsampler|\btexture\()/.test(WEATHERED_WALL_GLSL));
});
test('only graphic sash inside stock aperture and valid metre/course bounds',()=>{
 const [x,y,u,v]=ART_RULES.oldWindowXY;
 for(const key of ['casing','reveal','sash','sill','divider']){
  const [a,b,c,d]=ART_RULES[key];assert(x<a&&a<c&&c<u&&y<b&&b<d&&d<v);
 }
 const metres1000=n=>Math.round(n*1000);
 assert.equal(metres1000(ART_RULES.casing[0])+metres1000(ART_RULES.casing[2]),metres1000(x)+metres1000(u));
 for(const t of Object.values(TIGNISH_FINISH)){
  assert(t.lapM>.18&&t.lapM<.25&&t.pigment.every(v=>v>=.84&&v<1.10));
 }
 // Integrated period coverage approaches fixed duty cycle; no point-sample
 // sparkle when the course becomes subpixel. Fade reaches literal zero.
 const area=(p,a,b)=>Math.floor(p)*(b-a)+Math.min(b-a,Math.max(0,p-Math.floor(p)-a));
 const average=(p,w,a,b)=>(area(p+w*.5,a,b)-area(p-w*.5,a,b))/w;
 for(const p of [.00001,.21,.49,.765,.921,.9999,1061.31])
  for(const w of [1,2,10])assert(Math.abs(average(p,w,.768,.938)-.17)<1e-12);
 const str=WEATHERED_WALL_GLSL.replace(/\s+/g,' ');
 assert(str.includes('twFade=1.-smoothstep(.26,.95,twBandWidth)'));
 assert(str.includes('dot(twWorld.xz-vec2(-63974.98046875,-52595.58984375),vec2(.162,.224))'));
});
