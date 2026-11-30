import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const H=b=>createHash('sha256').update(b).digest('hex'),[folder,out]=process.argv.slice(2);
const T=JSON.parse(read(join(folder,'ROWS.json'))),row=T.rows[236],owner='q032122';
assert.equal(T.wire,'f85f4770827eb4dafbef690ce3b4bb6d47d59418676a09d6188f45bd4d187daa');
assert.equal(T.oldNativeReceipt,'c8edec14ff7d30c046120dfacb969aac05a57dea987394623c69befcab6e6832');
assert.equal(row.featureSHA256,'89f6e144275aaed0559c2e9988b559198ef4631238925b757a374ebe55e73b35');
assert.deepEqual(row.range,[15333,15417]);assert(!row.farm&&!row.home&&!row.observed&&!row.namedStation&&row.rawPlan.length===10);
assert.equal(row.flags.ringCount,1);assert(!Object.entries(row.flags).some(([k,v])=>k!=='ringCount'&&v));
const fields=['position','normal','uv','topFlag','color','facadeStyle'];
const files=Object.fromEntries(fields.map(k=>{const b=read(join(folder,'old.'+k));assert.equal(H(b),T.oldLanes[k].sha);return[k,b];}));
assert(files.position.equals(read(join(folder,'native.position'))));
assert.equal(H(files.position),'c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf');
const a=row.range[0],b=row.range[1],cut=a+60,hero=5,road=8;
const vec=(k,i)=>[0,1,2].map(j=>files[k].readFloatLE((3*i+j)*4)),P=i=>vec('position',i),
 flag=i=>files.topFlag.readFloatLE(i*4),s=(a,b)=>a[0]===b[0]&&a[2]===b[2];
const loop=[];
for(let i=a;i<cut;i+=6){
 const [a,b,c,d,e,f]=Array.from({length:6},(_,j)=>P(i+j));
 assert.deepEqual(a,d);assert.deepEqual(c,e);assert(s(a,b)&&s(c,f)&&b[1]===c[1]);
 assert(a[1]<b[1]&&f[1]<c[1]);
 loop.push({a,b,c,d:f});
 for(let j=0;j<6;j++){assert.equal(flag(i+j),0);assert.equal(files.facadeStyle[i+j],0);}
}
const y0=Math.min(...loop.map(x=>x.a[1])),Y=loop[0].b[1]-y0,
 A=loop[hero].d,B=loop[hero].a,dx=B[0]-A[0],dz=B[2]-A[2],w=Math.hypot(dx,dz),ux=dx/w,uz=dz/w;
const n=vec('normal',a+6*hero);assert(ux*n[2]-uz*n[0]>.9999999);
const local=([x,y,z])=>[(x-A[0])*ux+(z-A[2])*uz,y-y0,-(x-A[0])*uz+(z-A[2])*ux];
const corners=loop.map((q,j)=>{
 const next=loop[(j+1)%loop.length];assert.deepEqual(q.d,next.a);assert.deepEqual(q.c,next.b);assert.equal(q.b[1]-y0,Y);
 const l=local(q.a),x=j===hero?w:j===hero+1?0:l[0],z=j===hero||j===hero+1?0:l[2];
 return {xz:[x,z],toe:l[1]};
});
const roof=new Map(loop.map((r,i)=>[JSON.stringify(r.b),i])),roofTri=[];
for(let i=cut;i<b;i+=3){
 const t=[0,1,2].map(k=>{assert.equal(flag(i+k),1);assert.equal(files.facadeStyle[i+k],0);return roof.get(JSON.stringify(P(i+k)));});
 assert(t.every(Number.isInteger)&&new Set(t).size===3);roofTri.push(t);
}
assert.equal(roofTri.length,8);
const oriented=([i,j,k])=>{
 const A=corners[i].xz,B=corners[j].xz,C=corners[k].xz;
 return .5*((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]));
};
const wind=Math.sign(oriented(roofTri[0]));
assert(roofTri.every(t=>oriented(t)*wind>.02));
const ring=corners.reduce((v,a,k)=>{const b=corners[(k+1)%corners.length];
 return v+(a.xz[0]*b.xz[1]-b.xz[0]*a.xz[1])*.5;
},0);
assert(ring>229&&ring<231);
assert(Math.abs(roofTri.reduce((v,t)=>v+oriented(t)*wind,0)-ring)<1e-9);
const data={schema:'kensington-original-relative-corner-1',scope:'Exact signed virtual contour and roof support, no location, site identity, surveyed sizes or openings.',
 owner,row:236,oldSpan:[a,b],wallSpan:[a,cut],roofSpan:[cut,b],hero,road,secondary:3,cornerReturn:7,
 signedNativePosition:T.oldLanes.position.sha,selectedPosition:H(files.position.subarray(a*12,b*12)),
 signedOwner:T.wire,sourceFeature:row.featureSHA256,
 sourceLaneSHA256:Object.fromEntries(fields.map(k=>[k,H(files[k])])),
 toeRangeM:Math.max(...corners.map(a=>a.toe)),areaM2:ring,capY:Y,oldWallLinear:vec('color',a),oldCapLinear:vec('color',cut),
 corners,sourceRoofTri:roofTri,roofTri:wind<0?roofTri:roofTri.map(([a,b,c])=>[a,c,b])};
write(out,'export const SHELL='+JSON.stringify(data,null,2)+' as const;\n',{flag:'wx'});
let precision=0;
function inv(i,v){
 const [x,y,z]=v,ref=P(i),p=[A[0]+ux*x-uz*z,y0+y,A[2]+uz*x+ux*z];
 for(let c=0;c<3;c++){assert.equal(Math.fround(p[c]),ref[c]);precision=Math.max(precision,Math.abs(p[c]-ref[c]));}
}
const corner=(i,roof=true)=>[corners[i].xz[0],roof?Y:corners[i].toe,corners[i].xz[1]];
for(let i=0;i<10;i++){
 const k=(i+1)%10;
 [corner(i,false),corner(i),corner(k),corner(i,false),corner(k),corner(k,false)].forEach((p,j)=>inv(a+i*6+j,p));
}
for(const [i,r]of roofTri.entries())r.forEach((q,j)=>inv(cut+i*3+j,corner(q)));
console.log(JSON.stringify({exactRigidRawVertices:84,maxUnquantizedCoordinateErrorM:precision,windingOfRawRoof:wind,planAreaM2:ring,
 originalRoofY:Y,toeRangeM:data.toeRangeM,roofTriangles:8,originalWallCount:10,selectedSHA256:data.selectedPosition,
 originEmitted:false,streetRoleDoesNotInheritExactOpens:true},null,2));
