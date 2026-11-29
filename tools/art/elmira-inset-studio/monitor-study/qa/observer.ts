import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createElmiraStudio, point, STUDIO_FLOOR_LOCAL_Y } from './model.ts';
import { shadeElmiraStudioMonitor } from './monitor.ts';

type Pose = 'track' | 'opposite' | 'joinery';
const poses: Record<Pose, { eye: [number, number, number]; aim: [number, number, number]; fov: number }> = {
  track: { eye: [9.5, -.9, 26], aim: [0, .15, 0], fov: 38 },
  opposite: { eye: [-13.4, -.95, 23.5], aim: [0, 0, 0], fov: 38 },
  joinery: { eye: [4.8, -2.05, 12.7], aim: [2, -.77, 3.75], fov: 35 },
};
const canvas = document.querySelector<HTMLCanvasElement>('#paired-view')!;
const status = document.querySelector<HTMLElement>('#status')!;
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const environment = new RoomEnvironment();
const pmrem = new T.PMREMGenerator(renderer);
const softbox = pmrem.fromScene(environment, .06).texture;
environment.dispose();
pmrem.dispose();
function stage(inset: .9 | 1.5) {
  const model = createElmiraStudio(inset);
  const scene = new T.Scene();
  scene.background = new T.Color('#c7d4d5');
  scene.environment = softbox;
  scene.environmentIntensity = .48;
  scene.add(model.root);
  model.roof.traverse(obj => {
    if (obj instanceof T.Mesh) { obj.castShadow = true; obj.receiveShadow = true; }
  });
  const floor = new T.Mesh(new T.PlaneGeometry(90, 76), new T.MeshStandardMaterial({ color: '#7d827b', roughness: .93 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.copy(point(0, STUDIO_FLOOR_LOCAL_Y - .075, 0));
  floor.receiveShadow = true;
  scene.add(floor);
  const fill = new T.HemisphereLight('#f4f5ed', '#525c54', 1.4);
  const sun = new T.DirectionalLight('#fff2d9', 2.75);
  sun.position.copy(point(-16, 30, 21));
  sun.target.position.copy(point(0, 0, 0));
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const c = sun.shadow.camera;
  c.left = -20; c.right = 20; c.top = 16; c.bottom = -17; c.near = .1; c.far = 65;
  sun.shadow.normalBias = .015; sun.shadow.bias = -.00016;
  scene.add(fill, sun, sun.target);
  const seam=model.roof.children.find(o=>o.name==='studio/existing six historic-geometry seam closures (not measured)');
  if(!(seam instanceof T.Mesh)||!(seam.material instanceof T.MeshStandardMaterial))throw Error('original closure');
  const stock=seam.material;
  if(!shadeElmiraStudioMonitor(model.roof)||seam.material===stock)throw Error('approved exact present old closure did not qualify');
  const finish=seam.material;
  const marker=(red:boolean)=>{
    const m=stock.clone(),v='#include <begin_vertex>',g='#include <dithering_fragment>';
    m.customProgramCacheKey=()=>('elmira-closure-native-probe-'+red);
    m.onBeforeCompile=z=>{
      if(z.vertexShader.split(v).length!==2||z.fragmentShader.split(g).length!==2)throw Error('marker anchors');
      z.vertexShader='flat out int qaClosure;\n'+z.vertexShader.replace(v,v+'\nqaClosure=gl_VertexID/3;');
      z.fragmentShader='flat in int qaClosure;\n'+z.fragmentShader.replace(g,g+'\nif(qaClosure>=1&&qaClosure<=5)gl_FragColor=vec4('+(red?'1.,0.,1.':'0.,1.,0.')+',1.);');
    };
    return m;
  };
  seam.material=stock;
  return { scene, model, seam, modes:{old:stock,next:finish,A:marker(true),B:marker(false)} };
}
const pair = [stage(.9), stage(1.5)] as const;
const camera = new T.PerspectiveCamera(38, 1, .08, 145);
const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-pose]'));
let pose: Pose = 'track';
let completed = 0;
const frames: number[][][] = [];
function render() {
  const width = canvas.parentElement!.clientWidth;
  const height = Math.floor(canvas.getBoundingClientRect().height);
  if (width < 8 || height < 8) return;
  const half = Math.floor(width / 2), chosen = poses[pose];
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(half * 2, height, false);
  canvas.style.width = `${half * 2}px`;
  camera.position.copy(point(...chosen.eye));
  camera.lookAt(point(...chosen.aim));
  camera.aspect = half / height;
  const contain = Math.max(1, 1.30 / camera.aspect);
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(chosen.fov) / 2) * contain));
  camera.updateProjectionMatrix();
  renderer.setScissorTest(true);
  const proof: number[][] = [];
  for (let i = 0; i < pair.length; i++) {
    renderer.setViewport(half * i, 0, half, height);
    renderer.setScissor(half * i, 0, half, height);
    renderer.render(pair[i].scene, camera);
    proof.push([...camera.matrixWorldInverse.elements, ...camera.projectionMatrix.elements]);
  }
  renderer.setScissorTest(false);
  frames.push(proof);
  if (frames.length > 3) frames.shift();
  completed++;
  status.textContent = '';
}
function choose(which: Pose) {
  pose = which;
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.pose === which));
  render();
}
for (const b of buttons) b.addEventListener('click', () => choose(b.dataset.pose as Pose));
window.addEventListener('keydown', e => {
  const k = ['1', '2', '3'].indexOf(e.key);
  if (k >= 0 && !(e.ctrlKey || e.metaKey || e.altKey)) { e.preventDefault(); choose((Object.keys(poses) as Pose[])[k]); }
});
window.addEventListener('resize', render);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); status.textContent = 'The local graphics context was lost. Reload to restart the art study.'; });
Object.assign(window, { elmiraStudioEvidence: () => ({ pose, completed, canvas: [canvas.width, canvas.height], matches: frames.map(([a,b]) => a.every((v,i) => v === b[i])), worldPoses: pair.map(p => p.model.root.matrixWorld.toArray()), reports: pair.map(p => p.model.report) }) });
Object.assign(window,{ elmiraMonitorComparison:()=>{
  const ref=pair.map(q=>q.seam.material),shots:Record<string,string>={};
  const meta=()=>pair.map(q=>
    ({world:q.seam.matrixWorld.toArray(),position:Array.from(q.seam.geometry.getAttribute('position').array)}));
  camera.updateMatrixWorld();const viewer={w:canvas.width,h:canvas.height,ms:rSamples()};
  const vp={p:camera.projectionMatrix.toArray(),v:camera.matrixWorldInverse.toArray()},captured=meta();
  try{
    for(const [label,kind]of [['old','old'],['next','next'],['A','A'],['B','B'],['off','old'],['restore','old']] as const){
      pair.forEach(q=>q.seam.material=q.modes[kind]);render();
      const v=camera.matrixWorldInverse.elements,p=camera.projectionMatrix.elements;
      if(v.some((n,i)=>n!==vp.v[i])||p.some((n,i)=>n!==vp.p[i])||JSON.stringify(captured)!==JSON.stringify(meta())||
         canvas.width!==viewer.w||canvas.height!==viewer.h)throw Error('original geometry or camera changed');
      shots[label]=canvas.toDataURL('image/png');
    }
  }finally{pair.forEach((q,i)=>q.seam.material=ref[i]);render();}
  return {pose,viewer,vp,captured,shots};
}});
function rSamples(){const gl=renderer.getContext();return gl.getParameter(gl.SAMPLES);}
render();
