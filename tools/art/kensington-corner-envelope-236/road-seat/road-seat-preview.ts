import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import evidence from './DETACHED-CONTEXT.json';
import proposed from './ROAD-SEAT.json';

const q=new URLSearchParams(location.search),mode=q.get('mode')??'old',profile=q.get('lens')??'street';
const lens={
 street:{eye:[-24,4.8,-12.6],look:[-2,3.65,-3.25]},
 edge:{eye:[-10.0,3.0,8.0],look:[-17,2.05,-7.0]},
 overview:{eye:[-27,15,25],look:[-9,2.2,0]}, 
} as const;
const choice=lens[profile as keyof typeof lens];
if(T.REVISION!=='187'||!choice||mode!=='old'&&mode!=='seated')throw Error('wrong fixed road comparison lens');
const file='broadway-236-corner';
const HASH='464af9f68b2cdce5e14c3839acd0a287954d1281446f1767f3f3c9e3bc44eca3';
const reply=await fetch('./models/'+file+'.glb');if(!reply.ok)throw Error('missing native audit model');
const raw=await reply.arrayBuffer();
const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join('');
if(h!==HASH)throw Error('exact detached structure payload differs');
const building=(await new GLTFLoader().parseAsync(raw,'./models/')).scene;
const scene=new T.Scene();scene.background=new T.Color(0x84939a);scene.fog=new T.FogExp2(0x84939a,.0075);
let triangles=0;
building.traverse(o=>{if(o instanceof T.Mesh){o.receiveShadow=true;o.castShadow=true;triangles+=o.geometry.getAttribute('position').count/3;}});
if(triangles!==5236)throw Error('wrong exact structure arm');
scene.add(building);
function geometry(vertices:number[][],road=false){
 const geo=new T.BufferGeometry();
 const flat=Float32Array.from(vertices.flatMap(p=>p.slice(0,3)));
 geo.setAttribute('position',new T.BufferAttribute(flat,3));
 if(road)geo.setAttribute('color',new T.Float32BufferAttribute(vertices.flatMap(p=>p.slice(3)),3));
 else geo.setAttribute('uv',new T.Float32BufferAttribute(vertices.flatMap(p=>[p[0],p[2]]),2));
 geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 return geo;
}
const fieldPaint=new T.MeshStandardMaterial({color:0x67694e,roughness:1,metalness:0,side:T.FrontSide});
fieldPaint.onBeforeCompile=s=>{
 s.vertexShader=s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 sectionM;\n').replace('#include <begin_vertex>','#include <begin_vertex>\nsectionM=uv;\n');
 s.fragmentShader=s.fragmentShader.replace('#include <common>', `#include <common>
   varying vec2 sectionM;
   float contactN(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec4 b=fract(sin(dot(i,vec2(21.17,77.3))+vec4(0.,21.17,77.3,98.47))*43758.5453);
    return mix(mix(b.x,b.y,f.x),mix(b.z,b.w,f.x),f.y);
   }`).replace('#include <color_fragment>',`#include <color_fragment>
   vec2 q=sectionM;
   float base=contactN(q*.38),fiber=contactN(q*6.4);
   float fine=(1.-smoothstep(.045,.50,max(fwidth(q.x),fwidth(q.y))))*(fiber-.5);
   diffuseColor.rgb *= .86+.25*base+.14*fine;
   diffuseColor.rgb += vec3(.019,.013,.000)*max(0.,base-.43);
 `);
};
fieldPaint.customProgramCacheKey=()=> 'q236-local-context-authored-verge-v1';
const floor=new T.Mesh(geometry(evidence.ground.vertices),fieldPaint);floor.receiveShadow=true;
scene.add(floor);
const verts=mode==='old'?evidence.road.vertices:proposed.vertices;
const expected=mode==='old'?10:54;
if(verts.length!==expected*3||!verts.every(v=>v.length===6&&v.every(Number.isFinite)))throw Error('old or terrain-fitted road storage differs');
const roadSurface=new T.Mesh(geometry(verts,true),
 new T.MeshStandardMaterial({roughness:.92,vertexColors:true,metalness:0,side:T.FrontSide}));
roadSurface.receiveShadow=true;scene.add(roadSurface);
scene.add(new T.HemisphereLight(0xd3e3ee,0x665948,1.9));
const sun=new T.DirectionalLight(0xffe3be,2.32);
sun.position.set(-19,33,24);sun.target.position.set(4,2,0);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-32;sun.shadow.camera.right=35;sun.shadow.camera.top=26;sun.shadow.camera.bottom=-29;
sun.shadow.camera.near=.3;sun.shadow.camera.far=103;sun.shadow.bias=-.00014;sun.shadow.normalBias=.016;
scene.add(sun,sun.target);
const view=new T.PerspectiveCamera(43,1200/760,.1,160);
view.position.set(choice.eye[0],choice.eye[1],choice.eye[2]);view.lookAt(choice.look[0],choice.look[1],choice.look[2]);view.updateMatrixWorld(true);
const r=new T.WebGLRenderer({antialias:true,alpha:false,logarithmicDepthBuffer:true,preserveDrawingBuffer:true});
r.setSize(1200,760);r.setPixelRatio(1);r.shadowMap.enabled=true;r.toneMapping=T.ACESFilmicToneMapping;
document.body.append(r.domElement);r.render(scene,view);
const gl=r.getContext();
Object.assign(window,{roadSeatReady:Object.freeze({mode,lens:profile,modelSHA256:h,triangles,
 originalTerrainTriangles:evidence.ground.emittedTriangles,roadTriangles:expected,roadCastShadow:false,
 exactNominalSeatM:mode==='seated'?.037:null,oldRoadSurfaceStillOldXZAndRGB:true,
 noSurvey:true,playerMounted:false,derivedVirtualBuilding:'q032122/236',illustratedGroundMaterial:true,
 p:view.projectionMatrix.elements,v:view.matrixWorldInverse.elements,
 glSamples:gl.getParameter(gl.SAMPLES),logDistance:r.capabilities.logarithmicDepthBuffer})});
