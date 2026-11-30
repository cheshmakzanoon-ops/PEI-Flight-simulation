import {strict as a}from'node:assert';import{test}from'node:test';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';
import{BufferAttribute,BufferGeometry,Mesh,ShaderMaterial}from'three';import{prepareExactRoofFork}from'./roof-fork.ts';
const original=JSON.parse(readFileSync('ORIGINAL-STOCK.json'));
const data=(name,T)=>{const k=readFileSync('bank/'+name);return new T(k.buffer.slice(k.byteOffset,k.byteOffset+k.byteLength));};
const hash=x=>createHash('sha256').update(new Uint8Array(x.buffer,x.byteOffset,x.byteLength)).digest('hex');
const f=readFileSync(process.env.PEI_PACK).subarray(3127037,3143291);
const wire=f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength);
function create(residual=true){
 const p=data('q.position',Float32Array),t=data('q.topFlag',Float32Array),i=data('q.index',Uint16Array);
 let e=i;if(residual){e=new Uint16Array(34197);e.set(i.subarray(0,3525));e.set(i.subarray(3531),3525);}
 if(residual)a.equal(hash(e),'bea4766fb41c969cafbef8ba60b810f4705cbfac41e51f4731e2a47a303870af');
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(p,3));g.setAttribute('topFlag',new BufferAttribute(t,1));
 g.setAttribute('townWallFit',new BufferAttribute(new Int16Array(34251*3),3));g.setIndex(new BufferAttribute(e,1));
 const mat=new ShaderMaterial({vertexColors:true,vertexShader:original.vertex,fragmentShader:original.fragment,uniforms:{townWallGain:{value:1}}});
 const mesh=new Mesh(g,mat);
 return {g,mat,mesh};
}
test('combined fork requires the signed relocated EBO and exclusively marks the 12 original flat roof vertices',async()=>{
 const {g,mat}=create(),r=await prepareExactRoofFork(g,mat,wire);a.ok(r);
 a.equal(r.geometry.index,g.index);a.equal(r.geometry.getAttribute('townWallFit'),g.getAttribute('townWallFit'));
 const tag=r.geometry.getAttribute('peiRoofStockMark');a.equal(tag.count,34251);
 for(let i=0;i<tag.count;i++)a.equal(tag.getX(i),+(i>=3537&&i<3549));
 a.equal(r.material.uniforms.townWallGain,mat.uniforms.townWallGain);
 a.ok(r.material.vertexShader.includes('townWall=townWallFit*.01;'));a.equal(r.strength.value,0);
 r.dispose();a.ok(g.index);a.equal(r.valid(),false);
});
test('neutral, drawn and thrown closures restore the exact original geometry/material without altering its uniforms',async()=>{
 const {g,mat,mesh}=create(),r=await prepareExactRoofFork(g,mat,wire);a.ok(r);
 for(const level of [0,1]){
  a.ok(r.use(mesh,()=>{a.equal(mesh.material,r.material);a.equal(mesh.geometry,r.geometry);a.equal(r.strength.value,level);},level));
  a.equal(mesh.geometry,g);a.equal(mesh.material,mat);
 }
 a.throws(()=>r.use(mesh,()=>{r.dispose();throw Error('test callback');},1),/test callback/);
 a.equal(mesh.geometry,g);a.equal(mesh.material,mat);a.equal(r.strength.value,0);a.ok(g.index&&r.geometry.index===null);
});
test('old no-wall owner, stale posed source and any other program or wire fail closed',async()=>{
 const x=create(false);a.equal(await prepareExactRoofFork(x.g,x.mat,wire),undefined);
 const y=create();y.mat.fragmentShader+='\n';a.equal(await prepareExactRoofFork(y.g,y.mat,wire),undefined);
 const z=create();const w=wire.slice(0);new Uint8Array(w)[2]^=1;
 a.equal(await prepareExactRoofFork(z.g,z.mat,w),undefined);
 const r=await prepareExactRoofFork(z.g,z.mat,wire);a.ok(r);
 z.g.index.needsUpdate=true;a.equal(r.valid(),false);let stock=0;
 a.equal(r.use(z.mesh,()=>{a.equal(z.mesh.geometry,z.g);stock++;},1),false);a.equal(stock,1);r.dispose();
});
