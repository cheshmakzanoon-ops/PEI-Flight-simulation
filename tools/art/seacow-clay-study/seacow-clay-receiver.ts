import * as THREE from 'three';
import { seacowTillGLSL } from './seacow-clay-study.ts';

export type SeacowOwner = Readonly<{
  rectangle: readonly [number, number, number, number];
  expectedPositionSHA256: string; expectedUvSHA256: string;
  expectedVertexSHA256: string; expectedFragmentSHA256: string;
  horizontalFacing: readonly [number, number];
  /** Exact complete nonindexed stock quads, 18 Float32 position words each. */
  quads: readonly (readonly number[])[];
  endFeatherM: number;
}>;
const commit = async (data: ArrayBuffer) => [...new Uint8Array(await crypto.subtle.digest('SHA-256',data))]
  .map(x=>x.toString(16).padStart(2,'0')).join('');
const encode = new TextEncoder();
const digest = (a: Float32Array) => commit(a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength) as ArrayBuffer);
const matches = (t:string, token:string) => t.split(token).length===2;

/** Narrow detached proof. Do not use this to admit new geometry or water. */
export async function prepareSeacowTill(
  mesh:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>, pin:SeacowOwner,
) {
  const base=mesh.geometry,stock=mesh.material;
  if(mesh.name!=='shore-to-sea surface'||!stock.isShaderMaterial||base.index||
     mesh.position.lengthSq()!==0||mesh.quaternion.x!==0||mesh.quaternion.y!==0||
     mesh.quaternion.z!==0||mesh.quaternion.w!==1||mesh.scale.toArray().some(q=>q!==1))return;
  const p=base.getAttribute('position'),u=base.getAttribute('uv');
  if(!p||!u||p.itemSize!==3||u.itemSize!==2||p.count!==u.count||
     !(p.array instanceof Float32Array)||!(u.array instanceof Float32Array)||
     p.array.length%9!==0||stock.side!==THREE.DoubleSide)return;
  const priorVertex=stock.vertexShader,priorFragment=stock.fragmentShader;
  const [ps,us,vs,fs]=await Promise.all([digest(p.array),digest(u.array),
    commit(encode.encode(priorVertex).buffer as ArrayBuffer),commit(encode.encode(priorFragment).buffer as ArrayBuffer)]);
  if(ps!==pin.expectedPositionSHA256||us!==pin.expectedUvSHA256||
     vs!==pin.expectedVertexSHA256||fs!==pin.expectedFragmentSHA256||
     mesh.material!==stock||mesh.geometry!==base||!pin.quads.length||
     !Number.isFinite(pin.endFeatherM)||pin.endFeatherM<=0)return;
  const flag=new Uint8Array(p.count), along=new Float32Array(p.count);
  const endpoints=new Map<string,{x:number,z:number;others:Set<string>}>();
  type Q={start:number;e:readonly [string,string]};
  const pieces:Q[]=[], included=new Set<number>();
  for(const q of pin.quads){
    if(q.length!==18||q.some(v=>!Number.isFinite(v)||v!==Math.fround(v)))return;
    const found:number[]=[];
    for(let i=0;i<p.array.length-17;i+=18)
      if(q.every((v,k)=>Object.is(v,p.array[i+k])))found.push(i/3);
    if(found.length!==1||included.has(found[0]))return;
    included.add(found[0]);
    const xz=new Map<string,[number,number]>();
    for(let i=0;i<18;i+=3)xz.set(q[i]+':'+q[i+2],[q[i],q[i+2]]);
    if(xz.size!==2)return;
    const [a,b]=[...xz];
    for(const [pair,other] of [[a,b],[b,a]]) {
      const [id,[x,z]]=pair;
      const node=endpoints.get(id)??{x,z,others:new Set<string>()};
      node.others.add(other[0]);endpoints.set(id,node);
      if(node.others.size>2)return;
    }
    pieces.push({start:found[0],e:[a[0],b[0]]});
  }
  // No unseen branch or unrelated odd tab is allowed to become a painted
  // bridge. Traverse the complete connected original strip without gaps.
  const ends=[...endpoints.entries()].filter(([,v])=>v.others.size===1).map(([k])=>k).sort();
  if(ends.length!==2||endpoints.size!==pieces.length+1)return;
  const basis=new Map<string,number>();let name=ends[0],distance=0;
  for(;;){
    basis.set(name,distance);
    const node=endpoints.get(name)!;
    const next=[...node.others].filter(v=>!basis.has(v));
    if(!next.length)break;
    const child=endpoints.get(next[0])!;
    distance+=Math.hypot(child.x-node.x,child.z-node.z);
    name=next[0];
  }
  if(basis.size!==endpoints.size||name!==ends[1]||distance<=2*pin.endFeatherM)return;
  for(const q of pieces){
    for(let i=q.start;i<q.start+6;i++){
      const key=p.getX(i)+':'+p.getZ(i);
      const value=basis.get(key);
      if(value===undefined)return;
      flag[i]=255;along[i]=value;
    }
  }
  const vertexMain='void main(){';
  const originalOutput=' gl_FragColor=vec4(peiairSurface(mist(col,d,p.y),col,p,cameraPosition,d),1.);';
  if(!matches(priorVertex,vertexMain)||!matches(priorFragment,originalOutput)||
     !matches(priorFragment,vertexMain))return;
  const [xmin,zmin,xmax,zmax]=pin.rectangle;
  const normal=pin.horizontalFacing;
  if(!Number.isFinite(xmin+xmax+zmin+zmax+normal[0]+normal[1])||
     !(xmin<xmax&&zmin<zmax)||Math.abs(Math.hypot(...normal)-1)>.001)return;
  const io='varying float vScTillFace, vScTillAlong;';
  const vertex='attribute float scTillFace, scTillAlong; '+io+'\n'+
    priorVertex.replace(vertexMain,vertexMain+'\n vScTillFace=scTillFace; vScTillAlong=scTillAlong;');
  const fragment=(kind:'base'|'a'|'b')=>{
    const normalFacing='vec3(scTillFacing.x,0.,scTillFacing.y)';
    const expression=kind==='base'?'mix(col,scTillShade(p,scFace,sca,scb,sun,d),scUse)':
      (kind==='a'?'vec3(1.,.01,.82)':'vec3(.01,1.,.06)');
    const arm=`
 vec3 sca=dFdx(p), scb=dFdy(p);
 vec3 scCross=cross(sca,scb);
 float scLength=length(scCross);
 vec3 scFace=scLength>1.e-8?scCross/scLength:vec3(0.,1.,0.);
 if(dot(scFace,${normalFacing})<0.)scFace=-scFace;
 float scFade=smoothstep(0.,scTillChain.y,min(vScTillAlong,scTillChain.x-vScTillAlong));
 float scUse=vScTillFace>.5?scTillCoverage(p,scFace,d)*scFade:0.;
 if(scUse>.001) col=${expression};
${originalOutput}`;
    return io+' uniform vec2 scTillFacing, scTillChain;\n'+priorFragment
      .replace(vertexMain,seacowTillGLSL+'\n'+vertexMain).replace(originalOutput,arm);
  };
  const mark=base.clone();mark.setAttribute('scTillFace',new THREE.BufferAttribute(flag,1,true));
  mark.setAttribute('scTillAlong',new THREE.BufferAttribute(along,1));
  // Borrow uniforms without invoking Texture.clone(), which would invalidate
  // source versions on the unmodified shader.
  const materials=(['base','a','b'] as const).map(kind=>{
    const q=new THREE.ShaderMaterial().copy(Object.create(stock,{uniforms:{value:{}}}) as THREE.ShaderMaterial);
    q.onBeforeCompile=stock.onBeforeCompile;q.customProgramCacheKey=stock.customProgramCacheKey;
    q.uniforms={...stock.uniforms,scTillRect:{value:new THREE.Vector4(...pin.rectangle)},
      scTillFacing:{value:new THREE.Vector2(...normal)},scTillChain:{value:new THREE.Vector2(distance,pin.endFeatherM)},scTillReady:{value:1}};
    q.vertexShader=vertex;q.fragmentShader=fragment(kind);
    return q;
  });
  return {
    mesh,base,stock,mark,materials,oldChainLengthM:distance,
    remainsStock:()=>mesh.geometry===base&&mesh.material===stock&&mesh.parent!==null&&mesh.visible&&
      base.getAttribute('position')===p&&base.getAttribute('uv')===u&&
      stock.vertexShader===priorVertex&&stock.fragmentShader===priorFragment,
    dispose(){mark.dispose();for(const q of materials)q.dispose();},
  };
}
