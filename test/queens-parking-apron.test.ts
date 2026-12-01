import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {Vector3} from 'three';
import {parkingMaterial} from '../src/render/parking-material.ts';
import {composeQueensAsphalt} from '../src/render/queens-parking-apron/material.ts';
import {apronRoles} from '../src/render/queens-parking-apron/apron.ts';
import {APRON} from '../src/render/queens-parking-apron/pins.ts';
test('exact /27 role bank contains no /22 gravel or /19 control values',()=>{
 const roles=apronRoles();assert.equal(roles.length,16128);
 assert.equal(roles.filter(k=>k===4).length,975);
 assert.ok(roles.subarray(11430,12405).every(k=>k===4));
 assert.ok(roles.subarray(7977,8175).every(k=>k===0));
 assert.ok(roles.subarray(6246,6531).every(k=>k===0));
 assert.ok(roles.every((k,i)=>k===(i>=11430&&i<12405?4:0)));
 assert.equal(createHash('sha256').update(roles).digest('hex'),APRON.roleSha);
});
test('only stock asphalt receives the finish, after original alpha/discard and before original light',()=>{
 const m=parkingMaterial(new Vector3(1,1,0),undefined,true);
 assert.equal(createHash('sha256').update(m.vertexShader+'\0'+m.fragmentShader).digest('hex'),APRON.shaderSha);
 const s=composeQueensAsphalt(m.vertexShader,m.fragmentShader);
 assert.ok(s);
 assert.ok(s.vertexShader.includes('gl_Position=projectionMatrix*viewMatrix*p;'));
 const i=s.fragmentShader.indexOf('queensSurfaceRole==4&&park.x<.5');
 assert.ok(i>s.fragmentShader.indexOf('if(alpha<.004)discard;'));
 assert.ok(i<s.fragmentShader.indexOf('c*=.63+.40*lambert;'));
 assert.ok(s.fragmentShader.includes('gl_FragColor=vec4(mix(c,vec3(.56,.68,.72),1.-exp(-d*.000021)),alpha);'));
 assert.equal(composeQueensAsphalt(s.vertexShader,s.fragmentShader),undefined);
 assert.equal(composeQueensAsphalt(m.vertexShader,m.fragmentShader.replace('c*=.63+.40*lambert;', 'c*=.62+.41*lambert;')),undefined);
});

