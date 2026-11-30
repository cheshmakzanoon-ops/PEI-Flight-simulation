import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import ts from 'typescript';
import * as profile from '../src/app/scenery-profile.ts';
import {LOCAL_BUILDING_SHADOWS as flag,localBuildingShadowControl as control,localBuildingShadowOption as option,
 localBuildingShadowRuntimeSearch as runtime,localBuildingShadowSupported as supported} from '../src/app/local-building-shadow-option.ts';
import {SITES,CAPITAL_NORTH_ROOFS_DEPARTURE,TIGNISH_NEIGHBOUR_ROOF_DEPARTURE} from '../src/sim/places.ts';
import {landmarkPreviewCard} from '../src/app/landmark-preview-dispatch.ts';
import {departureBriefing} from '../src/app/departure-briefing.ts';
import {dispatchStandPlan} from '../src/render/dispatch-stand-height.ts';
import {stDavidsRequested} from '../src/render/st-davids/admit.ts';
import {railRequested} from '../src/render/summerside-station/admit.ts';

const capital=CAPITAL_NORTH_ROOFS_DEPARTURE.id,harbour='harbour-low';
const base=(search='')=>'https://example.test/PEI-Flight-simulation/'+search+'#atlas';
const active='?departure='+capital+'&'+flag;
test('the UI-only switch feeds the exact old renderer profile, with a genuine clean hardware fallback',()=>{
 for(const ordinary of ['', '?scenery', '?scenery=', '?scenery=standard&diagnostics=read%20only',
  '?departure='+capital+'&diagnostics=1','?departure='+harbour]){
  const separator=ordinary?'&':'?',q=ordinary+separator+flag,w=option(q);
  assert(w.selected&&w.requested,q);
  assert.equal(runtime(w,1536),ordinary+separator+'buildingShadows');
  assert.deepEqual([...profile.sceneryOptions(runtime(w,8192))],[...profile.sceneryOptions(ordinary+separator+'buildingShadows')]);
  assert.equal(runtime(w,1535),ordinary);
  assert.equal(runtime(w,NaN),ordinary);
 }
 assert(!supported(Infinity));assert(supported(1536));
 assert(!profile.SCENERY_REVIEWS.some(x=>String(x.flag)===flag));
 assert(profile.canopyLightRequested(profile.sceneryOptions('')));
 assert(!profile.canopyLightRequested(profile.sceneryOptions(runtime(option(active),8192))));
});

test('plain, bare, valued, repeated and legacy combined links are byte-for-byte untouched',()=>{
 for(const search of ['', '?scenery=detail', '?buildingShadows', '?buildingShadows=', '?buildingShadows=0',
  '?buildingShadows=nope&stDavidsChurchReview', '?summersideStationReview&buildingShadows=legacy',
  '?departure='+capital+'&buildingShadows=0&buildingShadows=foo&scenery=detail', '?diagnostics=%20&%62uildingShadows=yes']){
  const q=option(search);assert(!q.selected&&!q.requested,search);
  for(const limit of [4096,1])assert.equal(runtime(q,limit),search);
  if(new URLSearchParams(search).has('buildingShadows'))assert.equal(control(base(search),capital,true).state,'legacy');
 }
 assert(stDavidsRequested(profile.sceneryOptions(runtime(option('?buildingShadows=0&stDavidsChurchReview'),1))));
 assert(railRequested(profile.sceneryOptions(runtime(option('?summersideStationReview&buildingShadows=0'),1))));
});

test('mixed, unknown, duplicate and noncanonical requests never strip raw peer consent or add a new shadow',()=>{
 for(const bad of ['buildingShadows=0','buildingShadows','scenery=detail','scenery=standard&scenery=detail',
  'woodlandView','seatedForestShadows','coastalOptics','cavendishDetail','sarFuture=1','stockNorthCapeLight',
  'diagnostics&diagnostics','departure=charlottetown&departure='+capital,'departure=dalton-studio-campus',
  'departure=montague-civic-bays','departure=northcape-light-low','departure=elmira-station-low','departure=made-up']){
  for(const query of ['?'+flag+'&'+bad,'?'+bad+'&'+flag]){
   const q=option(query);
   assert(q.selected&&!q.requested,query);
   assert.equal(runtime(q,4096),query);
   assert.equal(control(base(query),harbour,true).state,'held');
  }
 }
 for(const query of ['?'+flag+'=','?'+flag+'=true','?localBuildingShadow%73','?'+flag+'&'+flag]){
  assert(option(query).selected&&!option(query).requested,query);
  assert.equal(runtime(option(query),4096),query);
 }
 assert(!option('?LOCALBUILDINGSHADOWS').selected);
});

test('each card link keeps the current real departure, current origin/base/hash, and all other literal switches',()=>{
 const plain=base('?departure=charlottetown&scenery=standard&diagnostics=read%20only');
 const on=control(plain,capital,true);
 assert.equal(on.state,'available');
 assert.equal(on.href,base('?scenery=standard&diagnostics=read%20only&departure='+capital+'&'+flag));
 const off=control(on.href!,harbour,true);
 assert.equal(off.state,'selected');
 assert.equal(off.href,base('?scenery=standard&diagnostics=read%20only&departure='+harbour));
 assert.equal(control(on.href!,harbour,false).state,'unsupported-selected');
 assert.equal(control(plain,capital,false).state,'unsupported');
 assert.equal(control(plain,'northcape-light-low',true).state,'departure');
 const conflict=base('?departure=charlottetown&%62uildingShadows=custom+1&woodlandView=manual&'+flag);
 const removed=control(conflict,harbour,true);
 assert.equal(removed.state,'held');
 assert.equal(removed.href,base('?%62uildingShadows=custom+1&woodlandView=manual&departure='+harbour));
 assert.equal(control(base('?woodlandView=legacy'),capital,true).state,'settings');
 assert.equal(control(plain,capital,true,true).state,'pending');
});

// Exercise the actual UI constructor/event handlers without a browser. The
// stand-in only models literal element attributes and captured navigation.
const source=readFileSync(new URL('../src/app/ui.ts',import.meta.url),'utf8');
const uiCode=source.slice(source.indexOf('const $=')).replace(/^export /gm,'').replace('import.meta.env.BASE_URL','"/"');
const loadUI=new Script(ts.transpile(uiCode+'\nUI;', {target:ts.ScriptTarget.ES2022}));
class Element {
 value='';textContent='';checked=false;disabled=false;hidden=false;dataset={};attrs=new Map<string,string>();
 onclick?:()=>void;onchange?:()=>void;rendered='';
 readonly onHTML?:((s:string)=>void);
 constructor(onHTML?:((s:string)=>void)){this.onHTML=onHTML;}
 set innerHTML(x:string){this.rendered=x;this.onHTML?.(x);}
 setAttribute(key:string,value:string){this.attrs.set(key,value);}
 querySelector(){return new Element();}
}
function dispatch(search:string,hardware=true){
 const href=base(search),url=new URL(href),navigation:string[]=[],fields=new Map<string,Element>(),els=new Map<string,Element>();
 const get=(id:string)=>{const v=els.get(id);assert(v,'element '+id);return v;};
 const parse=(html:string)=>{
  for(const [,tag] of html.matchAll(/<([a-z][-\w]*\b[^<>]*)>/gi)){
   const id=/\bid="([^"]+)"/.exec(tag)?.[1],name=/\bname="([^"]+)"/.exec(tag)?.[1];
   if(!id&&name!=='scenery-review')continue;
   const el=new Element();el.disabled=/\sdisabled(?:\s|$)/.test(tag);el.checked=/\schecked(?:\s|$)/.test(tag);
   if(id)els.set(id,el);
   if(name==='scenery-review'){el.value=/\bvalue="([^"]+)"/.exec(tag)![1];fields.set(el.value,el);}
  }
 };
 els.set('ui',new Element(parse));
 const location={href,search:url.search,assign:(next:string)=>navigation.push(next)};
 const document={getElementById:get,querySelectorAll:(s:string)=>{assert.equal(s,'input[name="scenery-review"]');return [...fields.values()];}};
 const pageShows:((ev:{persisted:boolean})=>void)[]=[];
 const window={addEventListener:(name:string,fn:(ev:{persisted:boolean})=>void)=>{assert.equal(name,'pageshow');pageShows.push(fn);}};
 const UI=loadUI.runInNewContext({...profile,landmarkPreviewCard,departureBriefing,dispatchStandPlan,SITES,document,window,location,
  localBuildingShadowControl:control,localBuildingShadowOption:option,URL,URLSearchParams,Image:class{}});
 const sites=[...SITES,CAPITAL_NORTH_ROOFS_DEPARTURE,TIGNISH_NEIGHBOUR_ROOF_DEPARTURE],paintSearch=runtime(option(url.search),hardware?4096:1);
 const ui=new UI({}, {clear:()=>{}},{}, sites,{search:paintSearch,url:href,landmarkURL:href,shadowPreview:{url:href,supported:hardware}});
 const setRoute=(id:string)=>{get('site').value=String(sites.findIndex(s=>s.id===id));get('site').onchange!();};
 return {get,fields,navigation,ui,setRoute,restored:()=>pageShows.forEach(f=>f({persisted:true}))};
}
const toggle='local-building-shadows-toggle',info='local-building-shadows-info',apply='apply-scenery-reviews',detail='switch-scenery';
test('only the admitted new preview describes the original roofs at both surveyed-roof departures',()=>{
 const tignish='tignish-rooftops';
 for(const id of [capital,tignish]){
  const search='?departure='+id+'&',ordinary=dispatch('?departure='+id);
  const stockNote=ordinary.get('site-note').textContent;
  assert.match(stockNote,/2020 LiDAR/);
  assert.equal(dispatch(search+'buildingShadows=legacy').get('site-note').textContent,stockNote);
  assert.equal(dispatch(search+flag,false).get('site-note').textContent,stockNote);
  assert.equal(dispatch(search+flag+'&cropRowsReview').get('site-note').textContent,stockNote);
  assert.match(dispatch(search+flag).get('site-note').textContent,/original roof shapes, without the measured roof detail/);
 }
});
test('real Dispatch events preserve selected departure and pending study in either order, including queued clicks',()=>{
 let d=dispatch('?departure='+capital);
 assert.equal(d.get(toggle).textContent,'Preview shadows');
 assert.match(d.get(info).textContent,/alternate.*adds GPU work.*turns off some other scenery effects/i);
 const coastal=d.fields.get('coastalOptics')!;coastal.checked=true;coastal.onchange!();
 assert(d.get(toggle).disabled&&!d.get(apply).disabled);assert.match(d.get(info).textContent,/apply or undo/i);
 d.get(toggle).onclick!();assert.equal(d.navigation.length,0);assert(coastal.checked);
 d.setRoute(harbour);d.get(apply).onclick!();d.get(toggle).onclick!();
 assert.deepEqual(d.navigation,[base('?departure='+harbour+'&coastalOptics=')]);

 d=dispatch('?departure='+capital);
 d.setRoute(harbour);d.get(toggle).onclick!();
 // As the same-page reload settles, an already queued click cannot replace it.
 const queued=d.fields.get('coastalOptics')!;queued.checked=true;queued.onchange!();
 d.get(apply).onclick!();d.get(detail).onclick!();
 assert.deepEqual(d.navigation,[base('?departure='+harbour+'&'+flag)]);
 d.restored();assert(d.get(toggle).disabled); // Back preserves the pending draft.
 queued.checked=false;queued.onchange!();assert(!d.get(toggle).disabled);

 d=dispatch('?departure='+capital);d.get(detail).onclick!();d.get(toggle).onclick!();
 assert.deepEqual(d.navigation,[base('?departure='+capital+'&scenery=detail')]);
});

test('selected and held aliases cannot stack via any actual Dispatch control, and removal is specific',()=>{
 let d=dispatch(active);
 assert.equal(d.get(toggle).textContent,'Turn off');
 assert.match(d.get('ui').rendered,/id="local-building-shadows-toggle" aria-describedby="local-building-shadows-info"/);
 assert([...d.fields.values()].every(v=>v.disabled));assert(d.get(apply).disabled);
 const peers=[detail,apply,'landmark-preview-switch','cavendish-package-switch','cape-rock-switch','basin-inlet-switch',
  'indian-river-lens-switch','kings-ridge-lens-switch','prince-landscape-switch'];
 for(const id of peers)d.get(id).onclick!();
 assert.equal(d.navigation.length,0);
 d.setRoute(harbour);d.get(toggle).onclick!();assert.deepEqual(d.navigation,[base('?departure='+harbour)]);

 d=dispatch(active+'&woodlandView=manual&buildingShadows=0');
 assert(d.fields.get('woodlandView')!.checked);assert(d.get(apply).disabled);
 assert.equal(d.get(toggle).textContent,'Remove switch');assert.match(d.get(info).textContent,/did not enable the local shadow preview/);
 d.get(toggle).onclick!();assert.deepEqual(d.navigation,[base('?woodlandView=manual&buildingShadows=0&departure='+capital)]);

 d=dispatch(active,false);assert.match(d.get(info).textContent,/Standard scenery is in use/);
 d.get(toggle).onclick!();assert.deepEqual(d.navigation,[base('?departure='+capital)]);

 d=dispatch('?departure='+capital+'&buildingShadows=0');
 assert(d.get(toggle).disabled);assert.match(d.get(info).textContent,/legacy/);
 assert(!d.get(detail).disabled);d.get(detail).onclick!();
 assert.deepEqual(d.navigation,[base('?departure='+capital+'&buildingShadows=0&scenery=detail')]);
});
