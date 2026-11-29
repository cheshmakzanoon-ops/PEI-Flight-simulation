import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createElmiraStudio, point, STUDIO_FLOOR_LOCAL_Y } from '../../src/model.ts';
import {shadeElmiraStudioMonitor} from './monitor.ts';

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
  if(!(seam instanceof T.Mesh)||!(seam.material instanceof T.MeshStandardMaterial))throw Error('Original studio closure unavailable');
  const original=seam.material, eligible=shadeElmiraStudioMonitor(model.roof), finish=seam.material;
  seam.material=original;
  return { scene, model, seam, original, finish, eligible };
}
const pair = [stage(.9), stage(1.5)] as const;
const change=document.querySelector<HTMLButtonElement>('#monitor-finish')!;
change.disabled=!pair.every(p=>p.eligible);
let enabled=false;
change.addEventListener('click',()=>{
  if(change.disabled)return;
  enabled=!enabled;
  for(const p of pair)p.seam.material=enabled?p.finish:p.original;
  change.setAttribute('aria-pressed',String(enabled));
  change.textContent=enabled?'Use original dormer':'Show dormer finish';
  render();
});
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
Object.assign(window, { elmiraStudioEvidence: () => ({ pose, completed, monitorOn:enabled, canvas: [canvas.width, canvas.height], matches: frames.map(([a,b]) => a.every((v,i) => v === b[i])), worldPoses: pair.map(p => p.model.root.matrixWorld.toArray()), reports: pair.map(p => p.model.report) }) });
render();
