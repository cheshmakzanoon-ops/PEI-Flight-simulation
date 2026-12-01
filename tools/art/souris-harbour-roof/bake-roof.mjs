/** Rebuild the original coloured material without a photo, game or network. */
import assert from 'node:assert/strict';
import {readFileSync as r,writeFileSync as w} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {REVISION} from 'three';
import {capDesign,roofFinish} from './relief.ts';
const H=a=>createHash('sha256').update(a).digest('hex');
const S=JSON.parse(r(new URL('cap-shape.json',import.meta.url)));
assert.equal(REVISION,'187');assert.equal(S.cornersWGS84.length,15);
const R=Math.PI/180,a=6378137,e2=6.69437999014e-3,phi=46.5*R,den=1-e2*Math.sin(phi)**2;
const x=a*R*Math.cos(phi)/Math.sqrt(den),z=a*(1-e2)*R/den**1.5;
const chart=capDesign(S.cornersWGS84.map(([lon,lat])=>[(lon+63.2)*x,(46.5-lat)*z]));
const [bx,bz,dx,dz]=S.metreChart,[ww,hh]=S.resolution,footprint=Math.max(dx/ww,dz/hh);
assert.deepEqual([ww,hh],[512,512]);
const srgb=x=>Math.round(255*Math.max(0,Math.min(1,x<=.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055)));
const data=Buffer.alloc(ww*hh*4);
for(let y=0;y<hh;y++)for(let x=0;x<ww;x++){
 const c=roofFinish(chart,[bx+dx*(x+.5)/ww,bz+dz*(y+.5)/hh],footprint,footprint).linear,at=(y*ww+x)*4;
 for(let k=0;k<3;k++)data[at+k]=srgb(c[k]);
 data[at+3]=255;
}
assert.equal(H(data),'238e8a43ca938b30730970f99529892412fa85ea1107ed58d25a88f4a5faa1e7');
const gz=execFileSync('gzip',['-n','-9','-c'],{input:data,maxBuffer:data.length});
assert.equal(H(gz),'48d340e464bf04cc4f375f914cd78039fc26293d3bd3969903e81558ab543dda');
assert.ok(process.argv[2],'Supply a new output texture filename');
w(process.argv[2],gz,{flag:'wx'});
console.log('Exact original 512×512 roof colour, authored from the approved source outline only.');
