import fs from 'node:fs';
import {createHash} from 'node:crypto';
import A from 'node:assert/strict';
import * as T from 'three';
import {oldCard,radiometricCrown,shadeSite,type V,type Row} from '../src/physics.ts';
import {diffuseratio,invACES,outACES} from '../src/albedo.ts';
const data=JSON.parse(fs.readFileSync('EXACT-BASELINE.json','utf8')),modes=[];
const H=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
for(const [i,f]of data.views.entries()){
 const v=new T.Matrix4().fromArray(f.V),P=new T.Matrix4().fromArray(f.P).multiply(v),VP=P.clone().invert(),
 eye=new T.Vector3(...f.eye),sun=new T.Vector3(...f.sun),S=sun.toArray() as unknown as V;
 A.ok(eye.clone().distanceTo(new T.Vector3().setFromMatrixPosition(v.clone().invert()))<1e-8);
 const pix=fs.readFileSync('samples-'+i+'.bin');A.equal(H(pix),f.pointsSHA256);A.equal(pix.length,f.rows*8);
 const by=new Map<number,{card:ReturnType<typeof oldCard>;tree:ReturnType<typeof radiometricCrown>;old:number;center:number;coherent:number;strongCenter:number;strongRobust:number;max:number}>();
 for(const r of f.admitted){
  const row=r.tuple as Row;A.notEqual(r.id,11);
  by.set(r.id,{card:oldCard(row,eye,sun),tree:radiometricCrown(row),old:0,center:0,coherent:0,strongCenter:0,strongRobust:0,max:0});
 }
 const offsets=[[.5,.5],[0,0],[1,0],[0,1],[1,1]];
 for(let b=0;b<pix.length;b+=8){
  const x=pix.readUInt16LE(b),y=pix.readUInt16LE(b+2),id=pix[b+4],rgb=[pix[b+5],pix[b+6],pix[b+7]],own=by.get(id)!;
  A.ok(own&&id!==11);own.old++;
  const C=own.card,e=eye.clone().sub(C.stem).toArray(),ph=C.center.clone().sub(eye).dot(C.depth);
  let lead=-1,block=-1,passes=0,impact=Infinity;
  const rgb0=invACES(rgb);
  for(const [j,[ox,oy]]of offsets.entries()){
   const d=new T.Vector3((x+ox)/600-1,1-(y+oy)/380,.70).applyMatrix4(VP).sub(eye).normalize();
   const t=ph/d.dot(C.depth);if(!(t>0&&t<120))break;
   const h=shadeSite(own.tree,e as unknown as V,d.toArray() as unknown as V,t,S);
   if(!h||j!==0&&(h.front!==lead||h.blocker!==block))break;
   const rel=eye.clone().addScaledVector(d,t).sub(C.center),u=.5+rel.dot(C.right)/C.w,w=.5+rel.dot(C.up)/C.portrait;
   if(u<0||u>1||w<0||w>1)break;
   if(j===0){lead=h.front;block=h.blocker;own.center++;}
   passes++;
   if(rgb0){
    const all=outACES(rgb0.clone().multiplyScalar(diffuseratio(u,w,C.exposure)));
    const diff=Math.max(...rgb.map((r,i)=>r-all[i]));
    own.max=Math.max(own.max,diff);
    if(j===0&&diff>2)own.strongCenter++;
    impact=Math.min(impact,diff);
   }else impact=-Infinity;
  }
  if(passes===5){own.coherent++;if(impact>2)own.strongRobust++;}
 }
 const summary=[...by.values()].map(({card,tree,...v})=>v);
 const total=(k:'old'|'center'|'coherent'|'strongCenter'|'strongRobust')=>summary.reduce((a,b)=>a+b[k],0);
 const q={distance:f.distance,old:total('old'),possibleShadowCenter:total('center'),samePhysicalLobesInAllFive:total('coherent'),
  rimFreeStrongCenter:total('strongCenter'),rimFreeStrongAllFive:total('strongRobust'),
  rootsAt96Center:summary.filter(a=>a.strongCenter>=96).length,rootsAt96AllFive:summary.filter(a=>a.strongRobust>=96).length,
  roles:Object.fromEntries([...by.keys()].map((k,i)=>[k,summary[i]]))};
 modes.push(q);console.log(q);
}
fs.writeFileSync('DIRECTIONAL-RECESS-CPU.json',JSON.stringify({
 scope:'Blackout of a portion of the original variable directional term under same-root front-of-card donor recess. Known archived old pure endpoints only. F64 ray projection and original coded pixels are numerical prospect, not actual WebGL output or proof of exact future atlas/filter/driver. No new candidate was rendered.',
 modes,passesScreen:modes.every(m=>m.rimFreeStrongAllFive>=2000&&m.rootsAt96AllFive>=4)},null,2)+'\n');
