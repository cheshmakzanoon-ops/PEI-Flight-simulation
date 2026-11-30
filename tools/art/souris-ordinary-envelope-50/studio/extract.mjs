import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const [dir,out]=process.argv.slice(2),H=x=>createHash('sha256').update(x).digest('hex');
const T=JSON.parse(read(join(dir,'ROWS.json'))),row=T.rows[50];
assert.equal(T.wire,'a7ee1263f0c19b2b570f24cf1874c0e882b895d778ad63ab3939d8adcaca7d55');
assert.equal(row.rawSha,'2c682fc5cf98b1ff10b1223108fe8d7a62065ed030fa83b44f9683e575c40bbf');
assert.deepEqual(row.range,[3501,3549]);assert(!['signedSurvey','reservedNamed','farm','home','tone','neutralRoster','hasOldTownWallLane'].some(k=>row[k]));
const files=Object.fromEntries(Object.keys(T.lanes).map(k=>{const b=read(join(dir,'q.'+k));assert.equal(H(b),T.lanes[k].sha);return[k,b];}));
assert.equal(H(files.position),'147766e2211c88bfcfbf2ffccbbb652b2ae8031adf9a249847658ec25723cacd');
assert.equal(H(read(join(dir,'q.index'))),'0c77660bb3d009ed83d18c28328a1c8535e6d43fa8ad8fe1b61c3092f771e731');
const [start,end]=row.range,cut=start+36,records=[];
const v=(key,i)=>[0,1,2].map(k=>files[key].readFloatLE(4*(i*3+k))),P=i=>v('position',i);
const X=(a,b)=>a[0]===b[0]&&a[2]===b[2],flag=i=>files.topFlag.readFloatLE(i*4);
for(let i=start;i<cut;i+=6){
 const [a,b,c,A,C,d]=Array.from({length:6},(_,j)=>P(i+j));
 assert.deepEqual(a,A);assert.deepEqual(c,C);assert(X(a,b)&&X(c,d)&&b[1]===c[1]&&a[1]<b[1]&&d[1]<c[1]);
 for(let j=0;j<6;j++){assert.equal(flag(i+j),0);assert.equal(files.facadeStyle[i+j],0);}
 records.push({a,b,c,d});
}
const hero=4,road=3,Y0=Math.min(...records.map(a=>a.a[1])),top=records[0].b[1]-Y0,A=records[hero].d,B=records[hero].a,
 dx=B[0]-A[0],dz=B[2]-A[2],width=Math.hypot(dx,dz),U=dx/width,V=dz/width;
const n=v('normal',start+hero*6);assert(U*n[2]-V*n[0]>.9999999);
const g=([x,y,z])=>[(x-A[0])*U+(z-A[2])*V,y-Y0,-(x-A[0])*V+(z-A[2])*U];
const corners=records.map((c,i)=>{
 const j=records[(i+1)%records.length];assert.deepEqual(c.d,j.a);assert.deepEqual(c.c,j.b);
 assert.equal(c.b[1]-Y0,top);const p=g(c.a);
 return {xz:i===hero?[width,0]:i===hero+1?[0,0]:[p[0],p[2]],toe:p[1]};
});
const keys=new Map(records.map((x,i)=>[JSON.stringify(x.b),i]));
const roof=[];
for(let i=cut;i<end;i+=3){
 const q=[0,1,2].map(j=>{assert.equal(flag(i+j),1);assert.equal(files.facadeStyle[i+j],0);return keys.get(JSON.stringify(P(i+j)));});
 assert(q.every(Number.isInteger)&&new Set(q).size===3);roof.push(q);
}
assert.equal(roof.length,4);
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const ring=corners.map(c=>c.xz);
const area=ring.reduce((s,a,i)=>s+cross(a,ring[(i+1)%ring.length])*.5,0);
const tri=([a,b,c])=>.5*(cross(ring[a],ring[b])+cross(ring[b],ring[c])+cross(ring[c],ring[a]));
assert(area>664&&area<666);assert(roof.every(q=>tri(q)<-.01));assert(Math.abs(roof.reduce((s,q)=>s-tri(q),0)-area)<1e-9);
const data={schema:'relative-ordinary-souris-50-1',scope:'Unplaced exact old virtual toes and cap support, not property or surveyed dimensions',owner:'q130331',row:50,
 oldSpan:[start,end],wallSpan:[start,cut],roofSpan:[cut,end],hero,road,
 signedNativePosition:H(files.position),signedNativeIndex:H(read(join(dir,'q.index'))),
 selectedPosition:H(files.position.subarray(start*12,end*12)),signedOwner:T.wire,sourceFeature:row.rawSha,
 sourceLaneSHA256:Object.fromEntries(Object.keys(files).map(k=>[k,H(files[k])])),
 toeRangeM:Math.max(...corners.map(x=>x.toe)),areaM2:area,capY:top,
 oldWallLinear:v('color',start),oldCapLinear:v('color',cut),corners,roofTri:roof};
const at=(i,upper)=>[ring[i][0],upper?top:corners[i].toe,ring[i][1]];
let max=0,quant=0,words=0;
function audit(i,p){
 for(const a of [p,p.map(Math.fround)]){
  const [x,y,z]=a,q=[A[0]+U*x-V*z,Y0+y,A[2]+V*x+U*z];
  for(let j=0;j<3;j++){const f=P(i)[j],error=Math.abs(q[j]-f);
   if(a===p){max=Math.max(max,error);assert.equal(Math.fround(q[j]),f);}
   else quant=Math.max(quant,error);
  }
 }
 words++;
}
for(let i=0;i<6;i++){
 const j=(i+1)%6;
 [at(i,false),at(i,true),at(j,true),at(i,false),at(j,true),at(j,false)].forEach((p,k)=>audit(start+i*6+k,p));
}
roof.forEach((q,i)=>q.forEach((j,k)=>audit(cut+i*3+k,at(j,true))));
assert(words===48&&max<=1e-10&&quant<2e-6);
write(out,'export const SHELL='+JSON.stringify(data,null,2)+' as const;\n',{flag:'wx'});
console.log(JSON.stringify({relativeNativeSignedP:words,maxRigidityErrorM:max,recenterFloat32ErrorM:quant,
 positionRange:[start,end],capTri:roof.length,wallQuads:6,virtualPlanM2:area,virtualTopM:top,worldPlacement:false},null,2));
