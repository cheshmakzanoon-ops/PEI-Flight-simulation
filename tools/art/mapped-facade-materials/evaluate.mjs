/** Deterministic original/rival display of full analytic material samples, not images of the game. */
import {readFileSync as read} from 'node:fs';
import {compare,periodic} from './facade.ts';
const source=JSON.parse(read(new URL('PANELS.json',import.meta.url)));
const sat=x=>Math.max(0,Math.min(1,x)), lerp=(a,b,u)=>a+(b-a)*u;
const map=(c,f)=>c.map(f), mix=(a,b,u)=>map(a,(x,i)=>lerp(x,b[i],u)),sc=(c,t)=>map(c,x=>x*t);
const luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
const sm=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t);};
const tone=c=>{
 const x=[.59719*c[0]+.35458*c[1]+.04823*c[2],.076*c[0]+.90834*c[1]+.01566*c[2],.0284*c[0]+.13383*c[1]+.83777*c[2]]
  .map(v=>v/.6).map(v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081));
 return [1.60475*x[0]-.53108*x[1]-.07367*x[2],-.10208*x[0]+1.10813*x[1]-.00605*x[2],-.00327*x[0]-.07276*x[1]+1.07602*x[2]].map(sat);
};
const srgb=x=>x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055;
function stock(tint,u,v,ux,vy,k,d){
 const x=u/2.62,y=v/3.08,px=ux/2.62,py=vy/3.08;
 const glass=periodic(x,px,.17,.79)*periodic(y,py,.23,.82);
 const reveal=periodic(y,py,.19,.24)*periodic(x,px,.145,.815);
 const sill=periodic(y,py,.81,.86)*periodic(x,px,.135,.84);
 const mullion=periodic(x,px,.465,.495)*periodic(y,py,.25,.80);
 const glassCol=mix([.030,.054,.062],[.12,.17,.18],.35+.5*k);
 let c=map(sc(mix(tint,glassCol,glass*.88),1-reveal*.24),z=>z+.028*(sill+mullion));
 const fine=1-sm(220,1250,d);
 return sc(c,(1-.11*fine*periodic(v*4.5,vy*4.5,.0,.18))*(.81+.19*sm(0,3.8,v)));
}
function output(linear,k,d){
 const mist=1-Math.exp(-d*.000022);
 const lit=mix(sc(linear,.61+.51*k),[.56,.68,.72],mist);
 return tone(lit).map(x=>Math.round(255*srgb(x)));
}
export const sampleScales=[{m:.25,d:162.5},{m:.65,d:422.5},{m:1,d:650}];
export function sample(kind,{m,d},phase=[.5,.5],k=.38){
 const p=source.roleSamples[kind],foot=Math.min(p.y0,p.y1),head=Math.max(p.e0,p.e1);
 const columns=Math.ceil(p.W/m),rows=Math.ceil((head-foot)/m);
 const array=[];
 for(let iy=rows-1;iy>=0;iy--)for(let ix=0;ix<columns;ix++){
  const x=(ix+phase[0])*m,y=foot+(iy+phase[1])*m;
  const q=[x-m*.5,x+m*.5], b=x0=>lerp(p.y0,p.y1,x0/p.W),t=x0=>lerp(p.e0,p.e1,x0/p.W);
  if(q[0]< -1e-7||q[1]>p.W+1e-7||y-m*.5<Math.max(...q.map(b))-1e-7||y+m*.5>Math.min(...q.map(t))+1e-7){
   array.push(null);continue;
  }
  const original=stock(p.oldTint,x,y-b(x),m,m*(1+Math.abs(p.y1-p.y0)/p.W),k,d),
   controls={gain:1,roof:0,facade:0,d,lane:p.style},
   active=compare(original,p.oldTint,controls,x,y,m,m),neutral=compare(original,p.oldTint,{...controls,gain:0},x,y,m,m);
  array.push({old:output(original,k,d),art:output(active,k,d),linear:active,exactNeutral:neutral===original});
 }
 return {width:columns,height:rows,array};
}
export function assess(kind,scale){
 const original=sample(kind,scale),closed=original.array.filter(Boolean);
 const delta=closed.map(({old,art})=>Math.max(...old.map((v,i)=>Math.abs(v-art[i]))));
 const bright=closed.filter(v=>luma(v.art)-luma(v.old)>=4).length,dark=closed.filter(v=>luma(v.old)-luma(v.art)>=4).length;
 const strong=delta.filter(v=>v>=10).length;
 return {closed:closed.length,strong,strongRatio:strong/closed.length,bright,dark,bounds:[Math.min(...closed.flatMap(x=>x.linear)),Math.max(...closed.flatMap(x=>x.linear))],
  oldMeanLuma:closed.map(x=>luma(x.old)).reduce((s,x)=>s+x,0)/closed.length,
  newMeanLuma:closed.map(x=>luma(x.art)).reduce((s,x)=>s+x,0)/closed.length,
  exactNeutral:closed.every(x=>x.exactNeutral),deterministic:JSON.stringify(original)===JSON.stringify(sample(kind,scale))};
}
export const kinds=Object.keys(source.roleSamples);
if(process.argv[2]==='meta')console.log(JSON.stringify({scope:'double precision CPU material prediction on actual source panel widths/rims; not game imagery/GPU',
  controls:{stockSolarCosine:.38,scales:sampleScales,deviceProjection:'flat unrolled panel, conservative pure-side box'},
  cases:Object.fromEntries(kinds.map(k=>[k,sampleScales.map(s=>assess(k,s))]))},null,2));
if(process.argv[2]==='art')console.log(JSON.stringify(kinds.map(k=>({kind:k,key:source.roleSamples[k].key,W:source.roleSamples[k].W,panels:sampleScales.map(s=>({...s,...sample(k,s)}))}))));
