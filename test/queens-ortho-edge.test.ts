import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {INLAND_ORTHO_WINDOWS,inlandSourceWindows} from '../src/render/inland-ortho-windows.ts';
import {OrthophotoSeams} from '../src/render/orthophoto-seams.ts';
const root=new URL('../public/world/',import.meta.url);
const file=(s:string)=>readFileSync(new URL(s,root));
const name='queens-waterfront-street-edge' as const;
const p=INLAND_ORTHO_WINDOWS.find(x=>x.name===name)!;
const sha=(v:Uint8Array)=>createHash('sha256').update(v).digest('hex');
test('paired waterfront cut belongs only to two exact existing sources and a signed land support cell block',()=>{
 const ix=JSON.parse(file('detail/index.json').toString());
 const bytes=gunzipSync(file('cover.bin.gz')),c={width:4096,height:2720,bytes};
 assert.ok(inlandSourceWindows(c).includes(name));
 for(const [k,want] of [[p.first,p.nsha],[p.second,p.ssha]]){
  const d=ix.tiles[k],q=ix.packs[d.pack],raw=file('detail/'+q.file);
  assert.equal(sha(raw),q.sha256);assert.equal(sha(raw.subarray(d.offset,d.offset+d.bytes)),want);
 }
 for(const [x,y] of [[2175,2033],[2176,2033],[2175,2034],[2176,2034]]){
  const at=2*(y*4096+x)+1,old=bytes[at];bytes[at]^=1;
  assert.equal(inlandSourceWindows(c).includes(name),false);bytes[at]=old;
 }
});
test('waterfront shader splice is bilateral, bounded and pigment-only; no stock inland reach changes',()=>{
 const r={} as T.WebGLRenderer,tx=new T.Texture();
 const o=new OrthophotoSeams(r,tx,{tracadie:false,counties:false,inland:[name,'west']});
 const mat=()=>new T.ShaderMaterial({fragmentShader:'void main(){\nfloat coast=0.;if(coast<0.)discard;\n  col=textureGrad(detailMap,detailUV,du,dv).rgb;\n}'});
 const a=mat(),b=mat(),h=mat();o.bind(p.first,a);o.bind(p.second,b);o.bind('7-12',h);
 assert.equal(a.fragmentShader,b.fragmentShader);
 assert.equal(a.uniforms.orthoRowsGain,b.uniforms.orthoRowsGain);
 assert.match(a.fragmentShader,/abs\(crossTexel\)<\.5/);
 assert.ok(!a.fragmentShader.includes('smoothstep(.55,1.25,abs(crossTexel))'));
 assert.match(a.fragmentShader,/sourceAlong>286\.55&&sourceAlong<290\.35&&coast>25\./);
 assert.match(a.fragmentShader,/smoothstep\(300\.,430\.,distance\(cameraPosition,p\)\)/);
 assert.match(a.fragmentShader,/if\(coast<0\.\)discard/);
 assert.match(h.fragmentShader,/smoothstep\(205\.,330\.,distance\(cameraPosition,p\)\)/);
 assert.ok(!h.fragmentShader.includes('coast>25.'));
});
