import * as T from 'three';
export type AvcPayload={
 abi:'detached-avc-support-v1';datum:'CGVD2013';shapeAuthorityOnly:true;
 originXZ:readonly [number,number];vertices:readonly number[];indices:readonly number[];
 source:readonly {source_XY_Z:readonly [number,number,number];authorInnerReturnOrdinal:number}[];
};
const origin=[5320.069901440739,27496.027549774728] as const;
const stockY=45.13702392578125;
/** Shell-less study meshes only. Holes are unknown support, not represented openings. */
export function makeAvcRelief(packet:AvcPayload,mode:'supported'|'old-height-comparator'='supported'){
 if(packet.abi!=='detached-avc-support-v1'||packet.datum!=='CGVD2013'||packet.shapeAuthorityOnly!==true||
  packet.originXZ.length!==2||!packet.originXZ.every((v,i)=>v===origin[i])||
  (mode!=='supported'&&mode!=='old-height-comparator'))throw Error('unsupported detached roof data');
 const v=packet.vertices.length/3,e=packet.indices.length/3;
 if(!Number.isInteger(v)||v<650||v>4096||!Number.isInteger(e)||e<720||e>8192||packet.source.length!==v||
  !packet.vertices.every(x=>Number.isFinite(x)&&Math.abs(x)<2000)||
  !packet.indices.every(i=>Number.isInteger(i)&&i>=0&&i<v))throw Error('invalid detached geometry ABI');
 if(!packet.source.every((q,i)=>q.source_XY_Z.length===3&&q.source_XY_Z.every(Number.isFinite)&&
  Number.isInteger(q.authorInnerReturnOrdinal)&&q.authorInnerReturnOrdinal>=0&&q.authorInnerReturnOrdinal<7914&&
  Math.fround(q.source_XY_Z[2])===packet.vertices[3*i+1]))throw Error('unregistered source-height word in detached study');
 const p=new Float32Array(packet.vertices),ix=new Uint16Array(packet.indices);
 const used=new Set<number>(),tids=new Set<string>();
 for(let i=0;i<ix.length;i+=3){
  const [a,b,c]=[ix[i],ix[i+1],ix[i+2]];used.add(a);used.add(b);used.add(c);
  const key=[a,b,c].sort((a,b)=>a-b).join(',');
  if(tids.has(key))throw Error('duplicate detached top face');tids.add(key);
  const [A,B,C]=[a*3,b*3,c*3];
  const dx=p[B]-p[A],dz=p[B+2]-p[A+2],ex=p[C]-p[A],ez=p[C+2]-p[A+2];
  if(!(dx*ez-dz*ex<-.19))throw Error('invalid upward partial surface');
 }
 if(used.size!==v)throw Error('unused source return in detached study');
 if(mode==='old-height-comparator')for(let k=1;k<p.length;k+=3)p[k]=stockY;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ix,1));
 g.computeVertexNormals();g.computeBoundingSphere();
 const mat=new T.MeshStandardMaterial({color:0x767b7c,roughness:.97,metalness:0,side:T.FrontSide});
 const m=new T.Mesh(g,mat);m.position.set(origin[0],0,origin[1]);
 m.castShadow=false;m.receiveShadow=false;
 m.name=mode==='supported'?'AVC-NE source-backed measured top samples; holes unresolved':'Same support mask at original flat height (comparison only)';
 m.userData.isDetachedAvcShape=true;
 return m;
}
