import assert from 'node:assert/strict';
import {NORTH_STREET} from '../src/render/queens-north-street/signed-plan.generated.ts';
import {test} from 'node:test';
import {attachResidentialStreetLook} from '../src/render/queens-north-street/street-appearance.ts';
const abi='varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
const v=abi+'\n void main(){gl_Position=projectionMatrix*viewMatrix*p;}';
const f=abi+'\n void main(){ c*=.61+.51*k;}';
const a={rows:NORTH_STREET.shape.rows,faces:NORTH_STREET.faces};
test('house shader only targets eight exact unindexed wall quads within source bank',()=>{
 const s=attachResidentialStreetLook(v,f,a.rows,a.faces);assert(s);
 assert.equal([...s.vertex.matchAll(/gl_VertexID>=(\d+)&&gl_VertexID<(\d+)/g)].length,8);
 for(const q of a.faces)assert(s.vertex.includes('gl_VertexID>='+q.first+'&&gl_VertexID<'+q.last));
 assert(s.vertex.includes('gl_VertexID>=41067?r1538Look:vec4(0.)'));
 assert(s.fragment.includes('if(r1538Face>0&&dot(normalW,cameraPosition-wp)>0.)'));
 assert(s.fragment.includes('if(r1538Value.x>0.5)'));
});
test('wrong source ABI, unordered/overlap and out-of-face mouth placement fail closed',()=>{
 for(const x of [
  [v+' '+v,f,a.rows,a.faces],[v,f+' '+f,a.rows,a.faces],
  [v,f,a.rows,[a.faces[0],a.faces[0]]],[v,f,a.rows,[...a.faces].reverse()],
  [v,f,a.rows,[{...a.faces[0],mouth:[[0,0,999,999]]}]],
  [v,f,a.rows,[{...a.faces[0],first:-3}]],
 ])assert.equal(attachResidentialStreetLook(...x),undefined);
});
