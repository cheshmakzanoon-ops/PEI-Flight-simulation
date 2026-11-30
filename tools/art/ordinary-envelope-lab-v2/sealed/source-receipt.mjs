import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {makeLab,views,fixedCamera,screenFootprint,screenEligible} from './model.ts';
const sha=x=>createHash('sha256').update(x).digest('hex');
const lab=makeLab();
const a=lab.owner.geometry.attributes;
const lenses=Object.keys(views).map(view=>{
 const {camera,crop,mpp}=fixedCamera(view);
 return {view,crop,mpp,subjectBounds:screenFootprint(lab,camera),eligibleTriangles:screenEligible(lab,camera),P:camera.projectionMatrix.toArray(),V:camera.matrixWorldInverse.toArray()};
});
console.log(JSON.stringify({scope:'V2 offline procedural stock-emitter lab; never gameplay or GPU evidence',base:'48ea742478b71a774347a924353ae5bdef6d7fe3',
 three:THREE.REVISION,
 stock:{V:sha(lab.stock.vertexShader),F:sha(lab.stock.fragmentShader)},
 coat:{V:sha(lab.coat.vertexShader),F:sha(lab.coat.fragmentShader)},
 lanes:Object.fromEntries(Object.entries(a).map(([k,v])=>[k,{type:v.array.constructor.name,width:v.itemSize,count:v.count,normalized:v.normalized,sha256:sha(Buffer.from(v.array.buffer,v.array.byteOffset,v.array.byteLength))}])),
 frozenRoles:lab.roles.summary,geometry:lab.probes.map(p=>({key:p.key,first:p.first,count:p.count,localBounds:p.bounds})),lenses},null,2));
