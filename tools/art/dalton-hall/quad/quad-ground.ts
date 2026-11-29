import * as T from 'three';
type Point=readonly [number,number];
type XYZ=readonly [number,number,number];
type DTM={size:readonly [number,number];origin:Point;step:readonly [Point,Point]};
type Patches=readonly (readonly (readonly XYZ[])[])[];
function makeSurface(p:number[],u:number[],ind?:number[]){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
 if(ind)g.setIndex(ind);
 g.computeVertexNormals();g.computeBoundingSphere();
 return g;
}
const surface=(name:'turf'|'paver')=>{
 const m=new T.MeshStandardMaterial({name:name==='turf'?'Heritage Quad grass':'Heritage Quad warm pavers',color:name==='turf'?0x576843:0x9c8878,roughness:name==='turf'?.93:.91,metalness:0});
 m.customProgramCacheKey=()=>`quad-ground/${name}`;
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n varying vec2 qUV;').replace('#include <begin_vertex>','#include <begin_vertex>\n qUV=uv;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec2 qUV;
   float qHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float qNoise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(qHash(i),qHash(i+vec2(1.,0.)),f.x),
    mix(qHash(i+vec2(0.,1.)),qHash(i+vec2(1.)),f.x),f.y);}
  `).replace('#include <color_fragment>','#include <color_fragment>\n'+(name==='turf'?`
   float nearDetail=1.-smoothstep(.03,.22,length(fwidth(qUV)));
   vec3 field=mix(vec3(.74,.86,.72),vec3(1.28,1.09,.84),qNoise(qUV*.24));
   field*=.92+.19*qNoise(qUV*.82);
   float grain=qNoise(qUV*13.);
   diffuseColor.rgb*=field*(1.+.22*(grain-.5)*nearDetail);
  `:`
   vec2 g=qUV/vec2(.201,.102);g.x+=mod(floor(g.y),2.)*.5;
   vec2 a=max(vec2(.012),fwidth(qUV)/vec2(.201,.102));
   vec2 edge=smoothstep(vec2(.039,.066)-a*.6,vec2(.039,.066)+a*.6,min(fract(g),1.-fract(g)));
   float hold=1.-smoothstep(.21,.72,max(a.x,a.y));
   float clump=.91+.17*qNoise(qUV*.68);
   diffuseColor.rgb*=clump*mix(1.,mix(.79,.88+.25*qHash(floor(g)),edge.x*edge.y),hold);
  `));
 };
 return m;
};
/** Studio-only evidence terrain and paver drape. Native axes and diagonals preserved. */
export function makeQuadSurfaces(meta:DTM,d:Float32Array,patches:Patches){
 const [rows,cols]=meta.size,[oX,oZ]=meta.origin,[B,D]=meta.step;
 if(rows<2||cols<2||d.length!==rows*cols||Array.from(d).some(x=>!Number.isFinite(x)))throw Error('unknown campus DTM');
 const p:number[]=[],uv:number[]=[],idx:number[]=[];
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=oX+B[0]*i+B[1]*j,z=oZ+D[0]*i+D[1]*j;
  p.push(x,d[j*cols+i],z);uv.push(x,z);
  if(i<cols-1&&j<rows-1){
   const a=j*cols+i,b=a+1,c=a+cols,e=c+1;
   if(B[0]*D[1]-B[1]*D[0]>0)idx.push(a,c,b,b,c,e);
   else idx.push(a,b,c,b,e,c);
  }
 }
 const walk:number[]=[],gUv:number[]=[];
 for(const poly of patches){
  const ring=poly.map(rr=>rr.map(([x,,z])=>new T.Vector2(x,-z)));
  const flat=poly.flat(),faces=T.ShapeUtils.triangulateShape(ring[0],ring.slice(1));
  for(const f of faces){
   const [a,b,c]=f.map(i=>flat[i]);
   const ay=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
   if(Math.abs(ay)<1e-10)continue;
   for(const q of (ay>0?[a,b,c]:[a,c,b])){
    walk.push(...q);gUv.push(q[0]*.29094165+q[2]*.95674080,q[0]*-.95674080+q[2]*.29094165);
   }
  }
 }
 const turf=new T.Mesh(makeSurface(p,uv,idx),surface('turf'));
 const path=new T.Mesh(makeSurface(walk,gUv),surface('paver'));
 turf.receiveShadow=true;path.receiveShadow=true;turf.name='1 m surveyed Quad ground';path.name='Joined source footpath study drape';
 return {turf,path};
}
