import * as T from 'three';
import d from './study-data.json';
import {emitDaltonSurveyBody} from './dalton-geometry.ts';
import {makeDaltonMaterials} from './dalton-material.ts';
import {daltonQuadDetails} from './dalton-quad-detail.ts';

const canvas=document.querySelector<HTMLCanvasElement>('#review')!;
const r=new T.WebGLRenderer({canvas,alpha:false,antialias:true,preserveDrawingBuffer:true});
r.setPixelRatio(1);r.setSize(1000,680);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
const scene=new T.Scene();scene.background=new T.Color(0xa7bdcc);
const camera=new T.PerspectiveCamera(40,1000/680,.15,260);
const mats=makeDaltonMaterials();
const shape=emitDaltonSurveyBody({corners:d.localXZ.map(([x,z],i)=>({xz:{x,z},toe:d.footingM[i]})),planes:d.absolutePlanes as [number,number,number][]});
const lit=new URLSearchParams(location.search).get('light')==='directional';
if(lit){r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;}
const g=new T.Group();
g.position.y=-28.16;scene.add(g);
g.add(new T.Mesh(shape.slate,mats.slate),new T.Mesh(shape.side,mats.brick),
 daltonQuadDetails(d.localXZ as [number,number][],d.absolutePlanes as [number,number,number][],d.footingM,mats));
const earth=new T.Mesh(new T.PlaneGeometry(200,180),new T.MeshStandardMaterial({color:0x58634a,roughness:1}));earth.rotation.x=-Math.PI/2;scene.add(earth);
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
r.render(scene,camera);
Object.assign(window,{daltonStudy:{kind:'asset editor only',calls:r.info.render.calls,triangles:r.info.render.triangles,samples:r.getContext().getParameter(r.getContext().SAMPLES),rgba:canvas.toDataURL() }});
