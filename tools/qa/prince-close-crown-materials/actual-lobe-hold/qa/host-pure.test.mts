import {test} from 'node:test';
import A from 'node:assert/strict';
import * as T from '../app/node_modules/three/build/three.module.js';
import {scoreLobe,certifyOld,EXACT_ROLES,forkLobe} from '../app/src/render/qa-prince-current-lobe.ts';
import {leafVertex,leafFragment} from '../app/src/render/stock-crown-program.ts';
const W=1200,H=760,N=W*H;
test('screen controls require all exact fresh arms and roles before chart',()=>{
 A.deepEqual(EXACT_ROLES,[[2,3,5,6,8,10],[1,4,7,9,12,13]]);
 A.throws(()=>certifyOld({},[],0,[],[],[],[]),/incomplete current native old controls/);
});
test('coherent four-group baseline rejects forbidden same-frame raw effect on protected/exterior/alpha/brightness',()=>{
 const old=new Uint8Array(N*4).fill(120),a=old.slice(),c=new Uint8Array(N*2),p=new Uint8Array(N);
 for(let i=0;i<4;i++)for(let y=200;y<225;y++)for(let x=60*i;x<25+60*i;x++){
  let b=y*W+x;c[2*b]=EXACT_ROLES[0][i];c[2*b+1]=126;a[4*b]=116;
 }
 let v=scoreLobe(old,a,c,p);A.equal(v.pass,true);A.equal(v.strong,2500);A.equal(v.qualified,4);
 p[W*200]=1;a[0]=126;a[3]=119;
 v=scoreLobe(old,a,c,p);A.equal(v.pass,false);A.equal(v.spill,2);A.equal(v.alpha,1);A.equal(v.bright,1);
});
test('alternate is dormant, exact old image/slots/ambient only, no role 11',()=>{
 const b=new T.ShaderMaterial({vertexShader:leafVertex,fragmentShader:leafFragment,uniforms:{canopy:{value:new T.Texture()},canopySun:{value:new T.Vector3()}}});
 const slots=new Int32Array(13).fill(-1),t=new T.DataTexture(),m=forkLobe(b,slots,t);
 A.equal(m.uniforms.peiLobeOn.value,0);A.equal(m.uniforms.canopy,b.uniforms.canopy);A.equal(m.uniforms.canopySun,b.uniforms.canopySun);
 A.ok(m.fragmentShader.includes('ambient*=1.-.175*clamp(peiLobeSupport,0.,1.)')&&m.fragmentShader.includes('peiLobeId!=11'));
 slots[10]=7;A.throws(()=>forkLobe(b,slots,t));
});
