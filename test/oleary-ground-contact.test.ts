import {test}from 'node:test';
import assert from 'node:assert/strict';
import {createHash}from 'node:crypto';
import {gunzipSync}from 'node:zlib';
import {readFileSync}from 'node:fs';
import {PAIR_FIELD,hasOlearyGroundContact}from '../src/render/oleary-ground/admission.ts';
import {OlearyTwoExteriorSeat}from '../src/render/oleary-inboard/lifecycle.ts';
import {localContactShaders}from '../src/render/oleary-ground/contact.ts';
const sha=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
test('pinned optional file decodes the exact original-margin native field',()=>{
 const raw=readFileSync(new URL('../src/render/oleary-ground/daylight-shadow.r8.gz',import.meta.url));
 assert.equal(raw.length,1338);
 assert.equal(sha(raw),'f4eb0aba9f19264f903940d226854254f68e7523cffdda838b1f4a795802b5ea');
 const map=gunzipSync(raw);assert.equal(map.length,PAIR_FIELD.width*PAIR_FIELD.height);
 assert.equal(sha(map),PAIR_FIELD.rawSHA);assert(hasOlearyGroundContact());
});
test('ordinary no-effect ground uses exact original arithmetic and no alternate output',()=>{
 const V='varying vec3 p; varying vec2 vuv; void main(){p=w.xyz;vuv=uv;}';
 const F='varying vec3 p; varying vec2 vuv; uniform sampler2D imageMap,coverMap,detailMap,paintMap; void main(){if(coast<0.)discard;col*=.90+.31*light;gl_FragColor=vec4(mist(col,d,p.y),1.);}';
 const s=localContactShaders(V,F);assert(s);
 assert(s.fragment.includes('else col*=.90+.31*light;')&&s.fragment.includes('.31*light*(1.-.78*olearyCast)'));
 assert.equal(localContactShaders(V,F.replace('if(coast<0.)discard;','')),undefined);
});
test('read-only companion readiness neither consumes the primary seat nor permits a background Start',async()=>{
 const s=new OlearyTwoExteriorSeat<object>(()=>true),flight={};
 let disposed=0;
 assert.equal(s.prepared,false);
 s.warm({current:()=>true,prepare:async()=>({alive:()=>true,draw:(_f,body)=>{body();return true;},dispose:()=>disposed++})},true);
 await new Promise<void>(resolve=>setImmediate(resolve));
 assert.equal(s.prepared,true);assert.equal(s.prepared,true);assert.equal(s.active,false);
 const start=s.begin(true,true,()=>true);assert(start);
 assert.equal(s.active,false);assert.equal(start(flight),true);
 assert.equal(s.prepared,false);assert.equal(s.active,true);
 s.reset();assert.equal(disposed,1);assert.equal(s.prepared,false);
});
