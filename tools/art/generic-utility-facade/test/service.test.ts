import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DoubleSide,ShaderMaterial} from 'three';
import {averagedBand,makeServiceMaterial,makeStockGeometry,makeStockMaterial,stock,studioPose,utilitySample} from '../src/service.ts';
const H=(x:BufferSource|string)=>createHash('sha256').update(x).digest('hex');
test('six exact original attributes, role-zero wall and opaque roof, no vertex or silhouette difference',()=>{
 const g=makeStockGeometry();
 for(const [name,row] of Object.entries(stock.geo)){
  assert.equal(H(g.getAttribute(name).array),row.hash,name);
  assert.equal(g.getAttribute(name).count,42);
 }
 const r=g.getAttribute('topFlag');
 assert.equal(g.index,null);assert.equal(g.groups.length,0);
 assert.equal([...r.array].filter(x=>x===0).length,30);assert.equal([...r.array].filter(x=>x===1).length,12);
 assert.equal(H(stock.shader.fragment),stock.shader.fragmentHash);
 assert.equal(H(stock.shader.vertex),stock.shader.vertexHash);
});
test('matching arms only patch prior generic walls, retain every downstream shader/alpha and fail closed for unknown stock',()=>{
 const old=makeStockMaterial();
 const neutral=makeServiceMaterial(old,0),d=makeServiceMaterial(old,1);
 assert.equal(old.fragmentShader,stock.shader.fragment);
 assert.equal(neutral.fragmentShader,d.fragmentShader);
 assert.equal(neutral.uniforms.detachedServiceGain.value,0);
 assert.equal(d.uniforms.detachedServiceGain.value,1);
 assert.equal(d.vertexShader,old.vertexShader);
 const main=d.fragmentShader.slice(d.fragmentShader.indexOf(' void main(){'));
 assert(main.indexOf('fwidth(uv2d)')<main.indexOf('if(detachedServiceGain==1.'));
 assert.equal(main.split('}else if(facade>5.5){').slice(-1)[0],old.fragmentShader.split('}else if(facade>5.5){').slice(-1)[0]);
 assert.equal(d.side,DoubleSide);assert(d.depthWrite&&d.depthTest&&!d.transparent&&d.opacity===1);
 assert.throws(()=>makeServiceMaterial(new ShaderMaterial()));
 assert.throws(()=>makeServiceMaterial(old,.1));
});
test('finite deterministic wall finish, anti-aliased ribs converge and no stochastic pattern',()=>{
 for(let i=-30;i<=110;i++){
  const u=i/7;
  for(const px of [.0001,.02,.30,1.2,5]){
   const t=[.42,.36,.31],v=1.75;
   const a=utilitySample(t,u,v,px,px);
   assert.deepEqual(a,utilitySample(t,u,v,px,px));
   assert(a.every((x,j)=>Number.isFinite(x)&&x>.49*t[j]&&x<1.21*t[j]));
  }
  assert(Math.abs(averagedBand(u,4*.285,.285,.078,.158)-.08)<1e-12);
 }
 assert.deepEqual(utilitySample([.42,.36,.31],.1,1.8,2,2),utilitySample([.42,.36,.31],7.3,1.8,2,2));
});
test('fixed repeatable actual detached eye positions only',()=>{
 for(const v of ['joinery','low','return'] as const)assert.deepEqual(studioPose(v),studioPose(v));
});
