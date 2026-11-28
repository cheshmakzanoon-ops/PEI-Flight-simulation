import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {makeConfederationDetached as make, ferryScale, ferryStudioSea, ferryPart} from './confederation.ts';

const open='static-raised-negative-end';
const c=make(),r=make({studyPose:open});
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const hash=b=>createHash('sha256').update(b).digest('hex');
const local=n=>readFileSync(new URL('./'+n,import.meta.url));
const parse=n=>JSON.parse(local(n));
const key=(a,i)=>a.getX(i)+','+a.getY(i)+','+a.getZ(i);
const P=(a,i)=>new T.Vector3(a.getX(i),a.getY(i),a.getZ(i));
const almost=(x,y,eps=2e-5)=>assert(Math.abs(x-y)<eps,`${x} ≠ ${y}`);
const m=(obj,n)=>obj.geometry.attributes[n];

test('original scale locks, materials and well-oriented actual Float32 triangles',()=>{
  assert.deepEqual(Object.keys(c.material.uniforms).sort(),['ferryProof','ferrySun']);
  assert.deepEqual(c.material.defines,{});
  assert.equal(c.material.transparent,false);assert.equal(c.material.depthWrite,true);
  assert.equal(c.mesh.parent,null);assert.equal(c.mesh.children.length,0);
  assert.equal(c.geometry.index,null);assert.equal(c.geometry.groups.length,0);
  almost(c.geometry.boundingBox.max.x-c.geometry.boundingBox.min.x,ferryScale.registeredBreadthM);
  almost(c.geometry.boundingBox.max.z-c.geometry.boundingBox.min.z,ferryScale.illustratedLengthM);
  assert.equal(ferryScale.registeredLengthM,96.012);
  assert.equal(m(c,'position').count,32316);
  let minArea=Infinity,minN=Infinity;
  for(const s of [c,r]){
    const x=m(s,'position'),n=m(s,'normal'),a=m(s,'paintRole');
    assert(x.array.every(Number.isFinite)&&n.array.every(Number.isFinite)&&m(s,'pigment').array.every(Number.isFinite));
    for(let i=0;i<x.count;i+=3){
      const w=P(x,i+1).sub(P(x,i)).cross(P(x,i+2).sub(P(x,i)));
      minArea=Math.min(minArea,w.length());w.normalize();
      for(let j=0;j<3;j++){
        const v=P(n,i+j);
        almost(v.length(),1,2e-7);
        minN=Math.min(minN,w.dot(v));assert.equal(a.getX(i),a.getX(i+j));
      }
    }
  }
  assert(minArea>1e-5);assert(minN>.60,`bad submitted face normal ${minN}`);
  const sea=ferryStudioSea();
  assert.equal(sea.attributes.position.count,6);
  assert(sea.attributes.paintRole.array.every(n=>n===ferryPart.water));sea.dispose();
});

test('closed base hull is a literal oppositely paired 2-manifold in packed coordinates',()=>{
  const p=m(c,'position'),s=c.spans[0],edges=new Map(),verts=new Set();
  for(let i=s.start;i<s.end;i+=3) {
    const q=[key(p,i),key(p,i+1),key(p,i+2)];
    for(let j=0;j<3;j++){
      const a=q[j],b=q[(j+1)%3],r=[a,b].sort().join('|');
      assert.notEqual(a,b);verts.add(a);verts.add(b);
      const v=edges.get(r)??[0,0];
      v[0]++;v[1]+=a<b?1:-1;edges.set(r,v);
    }
  }
  assert([...edges.values()].every(([n,w])=>n===2&&w===0));
  assert.equal(verts.size-edges.size+(s.end-s.start)/3,2);
});

test('true glazing reveal rather than a flat decal or mirrored empty surface',()=>{
  c.mesh.updateMatrixWorld();
  const y=8.73,v=(y-6.62)/(10.16-6.62),t=.055+.50*(.332-.055)/8,z=(1-v)*(-26.13+52.26*t)+v*(-25.87+51.74*t);
  const shoot=z=>new T.Raycaster(new T.Vector3(25,y,z),new T.Vector3(-1,0,0)).intersectObject(c.mesh,false)[0];
  const glass=shoot(z);assert(glass);
  assert.equal(m(c,'paintRole').getX(glass.face.a),ferryPart.glass);
  const shell=shoot(0);assert(shell);
  assert.equal(m(c,'paintRole').getX(shell.face.a),ferryPart.shell);
  const xx=8.83*(1-v)+8.68*v;
  almost(glass.point.x,xx-.16);almost(shell.point.x,xx);
});

test('static visor shares the retained packed lip, creates real depth and keeps the opposite and lower shell',()=>{
  c.mesh.updateMatrixWorld();r.mesh.updateMatrixWorld();
  const hits=(s,y,k)=>new T.Raycaster(new T.Vector3(0,y,k*105),new T.Vector3(0,0,-k)).intersectObject(s.mesh,false);
  for(const [y,k] of [[4.92,1],[2.60,-1]]){
    const a=hits(c,y,k)[0],b=hits(r,y,k)[0];assert(a&&b);almost(a.point.z,b.point.z,2e-7);
    assert.equal(m(c,'paintRole').getX(a.face.a),m(r,'paintRole').getX(b.face.a));
  }
  const a=hits(c,4.92,-1)[0],b=hits(r,4.92,-1)[0];assert(a&&b);
  assert(b.point.z-a.point.z>8);
  assert.equal(m(c,'paintRole').getX(a.face.a),ferryPart.shell);
  assert.equal(m(r,'paintRole').getX(b.face.a),ferryPart.visorInside);
  const gp=m(r,'position'),rr=m(r,'paintRole'),shellKeys=new Set(),liftKeys=new Set(),s=r.spans[1];
  for(let i=s.start;i<s.end;i++)if(rr.getX(i)===ferryPart.shell)shellKeys.add(key(gp,i));
  for(let i=r.spans[2].start;i<r.spans[2].end;i++)if(rr.getX(i)===ferryPart.visorShell)liftKeys.add(key(gp,i));
  const heels=[...liftKeys].filter(k=>shellKeys.has(k));
  assert.equal(heels.length,2);assert(heels.some(k=>k.startsWith('-'))&&heels.some(k=>!k.startsWith('-')));
  const start=rr.array.indexOf(ferryPart.visorShell),end=start+268*3,rimEdges=new Map(),rimVerts=new Set();
  assert.equal(start%3,0);
  for(let i=start;i<end;i+=3){
    assert(rr.getX(i)===ferryPart.visorShell||rr.getX(i)===ferryPart.visorInside);
    for(let j=0;j<3;j++){
      const a=key(gp,i+j),b=key(gp,i+(j+1)%3),k=[a,b].sort().join('|');
      rimVerts.add(a);rimVerts.add(b);
      const t=rimEdges.get(k)??[0,0];t[0]++;t[1]+=a<b?1:-1;rimEdges.set(k,t);
    }
  }
  assert([...rimEdges.values()].every(([n,s])=>n===2&&s===0));
  assert.equal(rimVerts.size-rimEdges.size+268,2);
  for(const attr of Object.keys(c.geometry.attributes)){
    const l=m(c,attr),u=m(r,attr);
    for(let i=2;i<c.spans.length;i++){
      const a=c.spans[i],b=r.spans[i+1];assert.equal(a.roleName,b.roleName);
      assert(bytes(l.array.subarray(a.start*l.itemSize,a.end*l.itemSize)).equals(bytes(u.array.subarray(b.start*u.itemSize,b.end*u.itemSize))));
    }
  }
});

test('frozen physical-scale captures, independent exact mask and same-pose aperture proof',()=>{
  const q=parse('studio/receipt.json'),v=parse('FIRST-LIGHT-RECEIPT.json');
  assert.equal(q.sampleCount,4);assert.equal(q.modelDraws,1);assert.equal(q.artTextureCount,0);
  assert.equal(q.extraStudioMirrorDraws,1);assert.equal(q.r187,'187');
  assert.equal(q.planSHA,v.planSHA);assert.equal(q.planSHA,hash(local('POSE-PRELOCK.json')));
  assert.equal(q.endStudyPlanSHA,hash(local('END-POSE-REGISTER.json')));
  for(const [model,o] of [['subject',c],['raised',r]]){
    for(const [k,x]of Object.entries(o.geometry.attributes))assert.equal(q.actualSubmissionDigests[model][k],hash(bytes(x.array)));
  }
  for(const [i,b]of q.views.entries()){
    if(i<2)assert.equal(b.imageSHA256,hash(local('studio/'+b.image)));
    assert.equal(b.oneToOneCropSHA256,hash(local('studio/'+b.oneToOneCrop)));
    assert.equal(b.markerSHA256,hash(local('studio/'+b.view.id+'-role.png')));
    assert(b.exactColorRepeat&&b.pureShipUnchangedByMirror);
    if(i<2){
      assert(b.view.rangeM>300&&b.view.rangeM<335);
      assert.deepEqual(b.actualBoundsFromRole,v.views[i].actualBoundsFromRole);
      assert(Math.abs(b.actualModelSilhouettePixels-v.views[i].actualModelSilhouettePixels)<=10);
    }
    if(i>=3)assert.equal(b.authoredApertureRoleSHA256,hash(local('studio/'+b.view.id+'-aperture-role.png')));
  }
  assert.equal(q.views[3].authoredAperturePixels,0);
  assert(q.views[4].authoredAperturePixels>1900);
  assert.deepEqual(q.views[3].view.matrix,q.views[4].view.matrix);
  assert.deepEqual(q.views[3].view.normalMatrix,q.views[4].view.normalMatrix);
  c.dispose();r.dispose();c.dispose();
});
