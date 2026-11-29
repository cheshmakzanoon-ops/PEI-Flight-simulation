import * as T from 'three';
import d from '../study-data.json';
import {emitDaltonSurveyBody} from '../dalton-geometry.ts';
import {makeDaltonMaterials} from '../dalton-material.ts';
import {daltonQuadDetails} from '../dalton-quad-detail.ts';
import {makeQuadSurfaces} from './quad-ground.ts';
import meta from './ground.json';
import pavers from '../../../../data/odbl/dalton-heritage-quad/draped-walkway.json';
import crowns from './canopy.json';
import {quadCanopy} from './quad-canopy.ts';
import {makeStudioApron} from './quad-context-apron.ts';
import {useQuadRelief} from './quad-relief.ts';
const stage=new URLSearchParams(location.search).get('stage')??'anchored';

const canvas=document.querySelector<HTMLCanvasElement>('#review')!;
const r=new T.WebGLRenderer({canvas,alpha:false,antialias:true,preserveDrawingBuffer:true});
r.setPixelRatio(1);r.setSize(1000,680);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
const scene=new T.Scene();scene.background=new T.Color(0xa7bdcc);
const camera=new T.PerspectiveCamera(40,1000/680,.15,260);
const mats=makeDaltonMaterials();
if(stage==='canopy')useQuadRelief(mats);
const shape=emitDaltonSurveyBody({corners:d.localXZ.map(([x,z],i)=>({xz:{x,z},toe:d.footingM[i]})),planes:d.absolutePlanes as [number,number,number][]});
const lit=new URLSearchParams(location.search).get('light')==='directional';
if(lit){r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;}
const g=new T.Group();
g.position.y=-28.16;scene.add(g);
g.add(new T.Mesh(shape.slate,mats.slate),new T.Mesh(shape.side,mats.brick),
 (stage==='anchored'||stage==='canopy')?daltonQuadDetails(d.localXZ as [number,number][],d.absolutePlanes as [number,number,number][],d.footingM,mats,
 {lower:pavers.stairStationsUV[0] as [number,number],upper:pavers.stairStationsUV[1] as [number,number],groundM:pavers.stairGradesMeasuredGroundM[0]}):
 daltonQuadDetails(d.localXZ as [number,number][],d.absolutePlanes as [number,number,number][],d.footingM,mats));
const ground=async()=>{
 if(stage==='base')return;
 const reply=await fetch(new URL('./ground.f32',import.meta.url));
 if(!reply.ok)throw Error('No measured ground receipt');
 const a=await reply.arrayBuffer();
 const [height,width]=meta.size;
 const footprint={size:[height,width] as [number,number],origin:meta.origin as [number,number],
 step:meta.step as [[number,number],[number,number]]};
 const elevation=new Float32Array(a);
 const exact=makeQuadSurfaces(footprint,elevation,pavers.geometry as [number,number,number][][][]);
 g.add(exact.turf,exact.path);
 if(stage==='canopy')g.add(makeStudioApron(footprint,elevation,exact.turf.material));
 if(stage==='canopy'){
  const atlas=await new T.TextureLoader().loadAsync(new URL('../../../../public/art/canopy.webp',import.meta.url).href);
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=Math.min(r.capabilities.getMaxAnisotropy(),8);
  g.add(quadCanopy(crowns.peaks,atlas));
  if(new URLSearchParams(location.search).has('equirect')){
   const sky=await new T.TextureLoader().loadAsync(new URL('../../../../public/world/maritime-sky.webp',import.meta.url).href);
   sky.colorSpace=T.SRGBColorSpace;sky.mapping=T.EquirectangularReflectionMapping;
   scene.environment=sky;scene.environmentIntensity=.55;
  }
 }
};
const earth=new T.Mesh(new T.PlaneGeometry(200,180),new T.MeshStandardMaterial({color:0x58634a,roughness:1}));earth.rotation.x=-Math.PI/2;earth.position.y=stage==='base'?0:-.58;scene.add(earth);
const key=new T.DirectionalLight(0xfff3da,lit?1.70:2.0);key.position.set(...lit?[-24,34,-18] as [number,number,number]:[-25,65,55] as [number,number,number]);scene.add(key);
scene.add(new T.HemisphereLight(0xd1e3ff,0x777155,lit?1.52:2.1));
if(lit){
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-34;key.shadow.camera.right=34;
 key.shadow.camera.top=30;key.shadow.camera.bottom=-27;key.shadow.camera.near=1;key.shadow.camera.far=103;
 key.shadow.bias=-.00028;key.shadow.normalBias=.018;key.shadow.radius=2.8;
 earth.receiveShadow=true;
 g.traverse(n=>{if(n instanceof T.Mesh){n.castShadow=true;n.receiveShadow=true;}});
}
const poses={
 quad:{look:new T.Vector3(-.7,6.9,0),eye:new T.Vector3(-53,2.9,16)},
 hip:{look:new T.Vector3(-.7,8.5,0),eye:new T.Vector3(-44,36,34)},
};
const input=new URLSearchParams(location.search).get('pose');
const {look,eye}=input==='hip'?poses.hip:poses.quad;
camera.position.copy(eye);camera.lookAt(look);
void ground().then(()=>{
 if(lit)g.traverse(n=>{if(n instanceof T.Mesh&&n.name!=='1 m surveyed Quad ground'&&n.name!=='Joined source footpath study drape'&&n.name!=='Outside surveyed limits: studio context fill'){n.castShadow=true;n.receiveShadow=true;}});
 r.render(scene,camera);
 Object.assign(window,{daltonStudy:{kind:'asset editor only',stage,calls:r.info.render.calls,triangles:r.info.render.triangles,samples:r.getContext().getParameter(r.getContext().SAMPLES),rgba:canvas.toDataURL() }});
});
