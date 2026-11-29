import {test} from 'node:test';
import A from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {branchedCrown} from '../upstream/woodland-volume-geometry.ts';
import {normalizeFreshCrown} from '../upstream/bounded-crown.mts';
import {leafFragment} from '../upstream/stock-crown-program.ts';
import {medium,originalAmbientAt,recessStrength,prescribedVolume,dormantAmbientStatement} from '../src/lobe-medium.ts';
const path=(f:string)=>new URL('../'+f,import.meta.url),hash=(p:ArrayBufferView)=>createHash('sha256').update(new Uint8Array(p.buffer,p.byteOffset,p.byteLength)).digest('hex');
test('the four unchanged project-authored source shapes use their exact original P/E/N/UV/leaf words',()=>{
 const meta=JSON.parse(fs.readFileSync(path('upstream/template-seal.json'),'utf8'));
 for(let i=0;i<4;i++){
  const a=branchedCrown(i);normalizeFreshCrown(a);
  const roles=[a.getAttribute('position').array,a.index!.array,a.getAttribute('normal').array,a.getAttribute('uv').array,a.getAttribute('branchDetail').array];
  roles.forEach((v,j)=>{A.equal(hash(v),meta[i][j].sha);A.equal(v.byteLength,meta[i][j].bytes)});
  a.dispose();
 }
});
test('known solid mathematical lobe attenuates an inner below-canopy ray but does not reach behind card or outside original root',()=>{
 const q=prescribedVolume(new Float64Array(32**3).fill(.61),10,10);
 const stock=prescribedVolume(new Float64Array(32**3),10,10);
 A.ok(recessStrength(q,[0,3,-15],[0,0,1],17)>.4);
 A.equal(recessStrength(q,[0,3,-15],[0,0,1],5),0);
 A.equal(recessStrength(q,[8,3,-15],[0,0,1],17),0);
 A.equal(recessStrength(stock,[0,3,-15],[0,0,1],17),0);
 A.equal(recessStrength(q,[0,11,-15],[0,0,1],17),0);
 A.throws(()=>prescribedVolume(new Float64Array(32**3).fill(-.01),10,10));
});
test('actual area-backed crown profile is deterministic, nonnegative and does not add geometric leaves',()=>{
 const src=JSON.parse(fs.readFileSync(path('EXACT-BASELINE.json'),'utf8'));
 const r=src.views[0].admitted[0].tuple,a=medium(r),b=medium(r);
 A.ok(a.area>20);
 A.deepEqual(a.raw,b.raw);A.equal(a.raw.length,32**3);A.equal(a.h,r[3]);A.equal(a.w,r[4]);
 A.equal(recessStrength(a,[a.w*.55,a.h*.65,-60],[0,0,1],70),0);
});
test('old shader stays byte-source identical apart from one ambient scalar line; exact off and no brightness gain',()=>{
 const old=leafFragment,recipe=dormantAmbientStatement('oldRoleLobe');
 A.equal(recipe.replace('\n ambient*=1.-.175*clamp(oldRoleLobe,0.,1.);',''),old);
 A.equal(originalAmbientAt(1,0),1);A.equal(originalAmbientAt(1,1),.825);A.equal(originalAmbientAt(.92,-.2),.92);
 A.ok(originalAmbientAt(.92,.33)<.92);
 A.throws(()=>dormantAmbientStatement('bad;'));
});
test('the exact source-only headroom decision retains both real aperture controls with no halo extrapolation',()=>{
 const st=JSON.parse(fs.readFileSync(path('LOBE-CPU.json'),'utf8'));
 A.equal(st.passesScreen,true);
 A.deepEqual(st.modes.map(x=>x.robustStrong),[13057,7576]);
 A.deepEqual(st.modes.map(x=>x.fullQualifiedRoots),[4,5]);
 A.deepEqual(st.modes.map(x=>x.p99),[11,10]);A.deepEqual(st.modes.map(x=>x.peak),[13,13]);
 A.ok(st.modes.every(m=>!m.roles.some(r=>r.id===11)));
});
