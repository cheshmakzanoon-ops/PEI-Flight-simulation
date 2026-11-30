import {readFileSync as read}from'node:fs';import{test}from'node:test';import assert from'node:assert/strict';
import {createHash}from'node:crypto';import {MeshStandardMaterial,ShaderLib,FrontSide}from'three';
import {payload,create,matrix,plan}from'./fixture.mjs';
import {buildPortFacadeBatch,AUTHORED_TRIANGLES,V3_RESERVED,STOCK_LANES}from'./batch.ts';
import {COLORS,designFace}from'./design.ts';
import {analyticBand,portWallFinish}from'./finish.ts';
const H=x=>createHash('sha256').update(x).digest('hex');
test('four signed profiles, exact 10 unchanged outside rails, 38 recessed windows, one opaque batch',async()=>{
 const {art,g,m}=await create(),p=JSON.parse(plan());
 assert.equal(art.triangleCount,AUTHORED_TRIANGLES);assert.equal(AUTHORED_TRIANGLES,932);
 assert.equal(art.group.children.length,1);assert(art.group.parent===null&&!art.group.visible);
 assert(art.mesh.matrixWorld.equals(m));assert(art.mesh.material.side===FrontSide&&art.mesh.material.depthWrite&&!art.mesh.material.transparent);
 assert(art.mesh.material.map===null&&art.mesh.material.normalMap===null&&art.mesh.material.opacity===1);
 const count=art.roles.reduce((s,x)=>s+x.art.apertures.length,0);
 assert.equal(count,38);
 assert.deepEqual(art.roles.map(x=>[x.id,x.side,x.art.apertures.length]),
  [[64,2,6],[64,3,3],[64,5,5],[64,7,3],[206,0,2],[206,3,3],[59,4,2],[59,5,6],[5,4,8],[5,7,0]]);
 const key=x=>Array.from(new Uint32Array(Float32Array.from(x).buffer)).join(':');
 for(const [i,a] of art.roles.entries()){
  const e=p.owners.flatMap(x=>x.faces)[i];const old=e.oldRect;
  assert.deepEqual(a.exactBoundaryWords,[old[0],old[3],old[2],old[1]].map(key));
  assert(Math.abs(a.originalPlaneAreaM2-a.projectedHullAreaM2)<1e-8);
  assert(a.maxRoundedOutwardM<=.00006&&a.maxQuantizationM<=.00006);
  assert(a.art.apertures.every(q=>q.bottom>=e.maxGround+.47&&q.top<=old[1][1]-.50&&q.depth>=.15&&q.depth<=.197));
  assert.equal(a.triangles,2+24*a.art.apertures.length);
 }
 for(const [name] of STOCK_LANES){
  const a=g.getAttribute(name).array;assert.equal(H(Buffer.from(a.buffer,a.byteOffset,a.byteLength)),p.inputSHA[name]);
 }
 assert(art.still());assert.equal(g.index,null);art.dispose();assert(!art.still());
});
test('exact residual complement or separate V3 union preserves all other vertices and all original roof words',async()=>{
 const {art}=await create(),d=JSON.parse(plan());
 const retained=(n,r)=>Array.from({length:n},(_,i)=>i).filter(x=>!r.includes(x));
 const old=Array.from(art.indexCopy('stock')),stack=Array.from(art.indexCopy('exact-v3-complement'));
 assert.deepEqual(art.removed,d.removed);assert.equal(old.length,28626);assert.equal(stack.length,28524);
 assert.deepEqual(old,retained(28686,d.removed));
 assert.deepEqual(stack,retained(28686,[...d.removed,...V3_RESERVED]));
 for(const o of d.owners)for(let i=o.roof[0];i<o.roof[1];i++)assert(old.includes(i)&&stack.includes(i));
 assert(V3_RESERVED.every(i=>old.includes(i)&&!stack.includes(i)&&!art.removed.includes(i)));
 assert.throws(()=>art.indexCopy('guess'));
 art.dispose();
});
test('reject nearby unowned facade, altered original buffers, an already-swapped index and 1ULP anchor',async()=>{
 assert.equal(designFace(85,2,7,33,44),undefined);assert.equal(designFace(5,5,8,39,48),undefined);
 assert.equal(await buildPortFacadeBatch(payload(),matrix(),plan()+' '),undefined);
 const v=payload();v.getAttribute('position').array[8]+=1;
 assert.equal(await buildPortFacadeBatch(v,matrix(),plan()),undefined);
 const i=payload();i.setIndex([0,1,2]);assert.equal(await buildPortFacadeBatch(i,matrix(),plan()),undefined);
 const mm=matrix();mm.elements[12]+=2**-37;
 assert.equal(await buildPortFacadeBatch(payload(),mm,plan()),undefined);
});
test('real stock PBR hooks, linear matte palette distinctions and bandlimited crispness',()=>{
 const s={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader};
 const m=portWallFinish(new MeshStandardMaterial());
 m.onBeforeCompile(s,undefined);
 assert(s.vertexShader.includes('ptFacadeChart')&&s.fragmentShader.includes('ptPeriodicIntegral'));
 assert(s.fragmentShader.indexOf('dFdx(ptFacade.xy)')<s.fragmentShader.indexOf('if(ptRole<.5)'));
 assert(s.fragmentShader.includes('ptRowBlend')&&s.fragmentShader.includes('roughnessFactor=mix(.83,.48,ptGlazed)'));
 const x=[.25,.75,2.4];assert(x.map(p=>analyticBand(p,.35,.16,.37)).every(y=>y>=0&&y<=1));
 assert(analyticBand(.28,.08,.12,.43)>analyticBand(.28,.78,.12,.43));
 const distinct=new Set(COLORS.map(x=>x.skin.join(',')));assert.equal(distinct.size,4);assert(COLORS.every(c=>c.pane.every(x=>x>=.06)));
 m.dispose();
});
