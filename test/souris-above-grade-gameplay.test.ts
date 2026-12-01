import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Mesh,Scene,PerspectiveCamera,BufferGeometry,ShaderMaterial,DataTexture,BufferAttribute,type WebGLRenderer} from 'three';
import {SourisHarbourSession} from '../src/render/souris-harbour/session.ts';
const mock=()=>{
 const scene=new Scene(),c=new PerspectiveCamera(),old=new BufferGeometry(),base=new BufferGeometry(),edit=new BufferGeometry();
 base.setIndex(new BufferAttribute(new Uint16Array(22065),1));edit.setIndex(new BufferAttribute(new Uint16Array(23667),1));
 const donor=new ShaderMaterial(),capGain75={value:0},srsWestLive={value:1},capMap75={value:new DataTexture()};
 const roof=new ShaderMaterial({uniforms:{capGain75,srsWestLive,capMap75}});
 const gain={value:0};
 const art=new ShaderMaterial({uniforms:{capGain75,srsWestLive,capMap75,srsV5CutPermit:gain}});
 const mesh=new Mesh(old,donor);scene.add(mesh);
 const s=new SourisHarbourSession<object>(),f={};
 const sessionState=s as unknown as {ready:unknown;paint:boolean};
 const sightings:Array<{g:BufferGeometry;m:ShaderMaterial;range:number;gain:number;roof:number;contact:boolean}>=[],disposes:string[]=[];let peers=true;
 const r={renderBufferDirect(_camera:PerspectiveCamera,_world:Scene,g:BufferGeometry,m:ShaderMaterial,_mesh:Mesh,_group:null){
  sightings.push({g,m,range:g.drawRange.count,gain:gain.value,roof:capGain75.value,contact:s.contactRoofDuringDraw});
 }};
 const built={
  owner:{mesh,scene,current:()=>mesh.parent===scene&&mesh.material===donor},
  renderer:r as unknown as WebGLRenderer,camera:c,linked:()=>true,
  lease:{old,geometry:base,donor,material:roof,current:()=>mesh.geometry===old,submitting:()=>mesh.geometry===base,exact:()=>true,dispose(){}},
  roof:{seat:{material:roof,gain:capGain75,dispose(){}},linked:()=>true},
  aboveGrade:{geometry:edit,material:art,gain,current:()=>mesh.parent===scene,submitting:()=>mesh.geometry===edit,dispose(){disposes.push('art');}}
 };
 const draw=()=>r.renderBufferDirect(c,scene,mesh.geometry,donor,mesh,null);
 return {s,sessionState,built,f,old,base,edit,mesh,donor,roof,art,gain,sightings,disposes,draw,peer:()=>peers,loseGround(){peers=false;}};
};
test('V5 only mounts on the original selected draw: same protected roof and ground, exact restoration',()=>{
 const q=mock();q.sessionState.ready=q.built;q.sessionState.paint=true;
 const begin=q.s.start(true,()=>true,true);assert.ok(begin);begin(q.f);
 q.s.draw(q.f,()=>true,q.draw,q.peer);
 assert.equal(q.sightings.length,1);
 const d=q.sightings[0];assert.equal(d.g,q.edit);assert.equal(d.m,q.art);
 assert.equal(d.gain,1);assert.equal(d.roof,1);assert.equal(d.contact,true);
 assert.equal(q.mesh.geometry,q.old);assert.equal(q.mesh.material,q.donor);
 assert.equal(q.gain.value,0);assert.equal(q.s.contactRoofDuringDraw,false);
});
test('missing signed ground at the real Begin keeps previous published buildings and roof',()=>{
 const q=mock();q.sessionState.ready=q.built;q.sessionState.paint=true;
 const begin=q.s.start(true,()=>true,false);assert.ok(begin);begin(q.f);
 q.s.draw(q.f,()=>true,q.draw,q.peer);
 assert.equal(q.sightings.length,1);assert.equal(q.sightings[0].g,q.base);
 assert.equal(q.sightings[0].m,q.roof);assert.equal(q.sightings[0].roof,1);
 assert.equal(q.sightings[0].gain,0);assert.equal(q.disposes.length,1);
});
test('loss of ground after real start retires V5 only, without replaying the original painter',()=>{
 const q=mock();q.sessionState.ready=q.built;q.sessionState.paint=true;
 const begin=q.s.start(true,()=>true,true);assert.ok(begin);begin(q.f);
 q.s.draw(q.f,()=>true,q.draw,q.peer);q.loseGround();
 q.s.draw(q.f,()=>true,q.draw,q.peer);q.s.draw(q.f,()=>true,q.draw,()=>true);
 assert.deepEqual(q.sightings.map(x=>x.m),[q.art,q.roof,q.roof]);
 assert.deepEqual(q.disposes,['art']);assert.equal(q.mesh.geometry,q.old);
});

test('in-frame readiness race uses uploaded exact old E prefix and old roof, no second paint',()=>{
 const q=mock();q.sessionState.ready=q.built;q.sessionState.paint=true;
 const begin=q.s.start(true,()=>true,true);assert.ok(begin);begin(q.f);
 let calls=0;
 q.s.draw(q.f,()=>true,q.draw,()=>++calls===1);
 assert.equal(q.sightings.length,1);
 assert.equal(q.sightings[0].g,q.edit);
 assert.equal(q.sightings[0].m,q.roof);assert.equal(q.sightings[0].range,22065);assert.equal(q.sightings[0].roof,1);
 assert.equal(q.edit.drawRange.count,Infinity);assert.equal(q.mesh.geometry,q.old);
 q.s.draw(q.f,()=>true,q.draw,()=>true);
 assert.equal(q.sightings[1].g,q.base);
 assert.deepEqual(q.disposes,['art']);
});
