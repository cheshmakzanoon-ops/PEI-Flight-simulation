/** Fixed geometry-only enrolment; no camera, frames, material or new source. */
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const H=b=>createHash('sha256').update(b).digest('hex'),dir=process.argv[2];
const input=read(join(dir,'ROWS.json'));
assert.equal(H(input),'3f7caeb166ef84fbc8ab6006c852b00af7db6250f4a9d571e3f5190cdb29b083');
const q=JSON.parse(input),raw=Uint8Array.from(read(join(dir,'old.position')));
assert.equal(H(raw),q.oldLanes.position.sha);const P=new Float32Array(raw.buffer);
assert.equal(q.mainBuildings,'d4fe9837662afc7cb662023f4600cb919235700377463772b78725b761612ab6');
assert.equal(q.emitted,28686);assert.equal(q.rows.length,528);
const keys=['fit','neutralSource','neutral','compoundSource','compound','observed','pale','membrane','paleFieldRoof','westOwner','fitWalls','synthGable'];
const cols=new Map();
for(const f of q.rows){
 if([85,132,236].includes(f.id)||f.farm!==false||f.home!==false||f.observed!==false||f.namedStation!==false||
   keys.some(k=>f.flags[k]!==false)||f.flags.facade!==0||f.flags.ringCount!==1)continue;
 const V=f.rawPlan,n=V.length;if(n<4||n>8)continue;
 const X=V.reduce((s,p)=>s+p[0],0)/n,Z=V.reduce((s,p)=>s+p[1],0)/n;
 const twice=V.reduce((s,p,i)=>{const w=V[(i+1)%n];return s+(p[0]-X)*(w[1]-Z)-(p[1]-Z)*(w[0]-X);},0);
 if(X < -34250||X> -33450||Z < 6150||Z>7350||Math.abs(twice)*.5<26||Math.abs(twice)*.5>173)continue;
 const [s,e]=f.range;if(e<=s+n*6||e>s+n*9)continue;
 const w=[],toe=[],top=[];for(let i=0;i<n;i++){
  const a=(s+6*i)*3,r=a+15;
  w.push(Math.hypot(P[r]-P[a],P[r+2]-P[a+2]));
  toe.push(P[a+1],P[r+1]);top.push(P[a+4],P[a+7]);
 }
 const rim=Math.min(...top),base=Math.max(...toe)+.38,h=rim-base;
 if(top.some(y=>y!==rim)||Math.max(...toe)-Math.min(...toe)>.92||w.filter(v=>v>=2.68&&v<=21).length<3||
    h<2.85||h>7.72||h>4.64&&h<5.08)continue;
 const tier=h<=4.64?1:2,key=tier+':'+(Z<6750?'lowZ':'highZ');
 const k=cols.get(key)??[];k.push({id:f.id,s,e,vertices:n,key:tier,featureSHA256:f.featureSHA256,X,Z,area:Math.abs(twice)*.5,base,rim});
 cols.set(key,k);
}
const by=['1:lowZ','1:highZ','2:lowZ','2:highZ'],ends=by.flatMap(key=>{
 const a=cols.get(key);assert(a?.length>=3);return a.slice(0,3);
}).sort((a,b)=>a.id-b.id);
console.log(JSON.stringify({scope:'Exact authored virtual role only; no current property/real use or survey.',
 tile:'q032122',atlas:q.issuedAtlas,shell:q.mainBuildings,sourceWire:q.wire,sourceRowsH:H(input),
 count:q.emitted,sourceCount:q.featureCount,matrix:[1,0,0,0,0,1,0,0,0,0,1,0,...q.aebCPUAnchor,1],
 lanes:q.oldLanes,reserved:[85,132,236],eligibleGroups:Object.fromEntries(by.map(k=>[k,cols.get(k).length])),sample:ends}));
