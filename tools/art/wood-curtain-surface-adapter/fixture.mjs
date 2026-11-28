import * as T from 'three';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {takeExactCurtainShaders} from './stock-pin.mjs';
export const register=readFileSync(new URL('./CAMERA-REGISTER.json',import.meta.url));
export const plan=JSON.parse(register);
export const sha=x=>createHash('sha256').update(x).digest('hex');
export const raw=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
export function fixtureGeometry(type){
 const p=[],u=[],[E,N]=plan.syntheticOriginXZ;
 const push=(x,y,z,r)=>{p.push(x+E,y,z+N);u.push(r,0);};
 function quad(a,b,c,d,r){for(const e of [a,b,c,c,b,d])push(...e,r)}
 if(type==='curtain'){
  const xs=[-180,-49,-22,0,22,62,180],z=[-4,-1,0,0,0,-3,-8],heights=[2.4,2.55,2.00,2.44,2.21,2.55,2.8];
  for(let i=1;i<xs.length;i++)quad([xs[i-1],-.37,z[i-1]],[xs[i],-.37,z[i]],[xs[i-1],heights[i-1],z[i-1]],[xs[i],heights[i],z[i]],0);
 }else if(type==='scenery'){
  // Synthetic unrelated opaque contexts. This is not renderer stock water or ground.
  quad([-8000,plan.seaY,-9],[8000,plan.seaY,-9],[-8000,plan.seaY,4200],[8000,plan.seaY,4200],1);
  const xs=[-180,-49,-22,0,22,62,180],z=[-4,-1,0,0,0,-3,-8],heights=[2.4,2.55,2.00,2.44,2.21,2.55,2.8];
  for(let i=1;i<xs.length;i++)quad([xs[i-1],heights[i-1],z[i-1]],[xs[i],heights[i],z[i]],
   [xs[i-1],3.6,-120],[xs[i],3.6,-120],2);
  // Non-vacuous foreground coverage on both low obliques overlapping selected quads.
  quad([-4.5,plan.seaY,2.4],[-3.7,plan.seaY,2.4],[-4.5,1.92,2.4],[-3.7,1.87,2.4],3);
  quad([4.5,plan.seaY,3.2],[5.38,plan.seaY,3.2],[4.5,1.41,3.2],[5.38,1.33,3.2],3);
 }else if(type==='below'){
  quad([-8000,-.39,0],[8000,-.39,0],[-8000,-.39,4200],[8000,-.39,4200],1);
 }else throw new Error('unknown fixture geometry role');
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(u,2));return g;
}
export async function detachedHost(repo,variant){
 const src=await takeExactCurtainShaders(repo),scene=new T.Scene(),[E,N]=plan.syntheticOriginXZ;
 const sun={value:new T.Vector3(...plan.lightUnnormalized).normalize()},clock={value:0.1},air={value:1.0};
 const uniforms={sun,clock,...(variant==='aerial'?{atmosphericLabGain:air}:{})};
 const stock=new T.ShaderMaterial({vertexShader:src.vertex,fragmentShader:src[variant],uniforms,side:T.DoubleSide});
 const geometry=fixtureGeometry('curtain'),owner=new T.Mesh(geometry,stock);scene.add(owner);
 scene.updateMatrixWorld(true);
 const [fov,near,far]=plan.camera,[W,H]=plan.frame;
 const camera=new T.PerspectiveCamera(fov,W/H,near,far),renderer={};
 const cp=plan.views.map(v=>{
  const pos=[v.eye[0]+E,v.eye[1],v.eye[2]+N],aim=[v.aim[0]+E,v.aim[1],v.aim[2]+N];
  const c=camera.clone();c.position.fromArray(pos);c.lookAt(...aim);c.updateMatrixWorld(true);
  return {id:v.id,eye:pos,target:aim,rangeM:c.position.distanceTo(new T.Vector3(...aim)),min:v.minResolvedSelected,
   matrices:[c.matrixWorldInverse.toArray(),c.projectionMatrix.toArray()]};
 });
 const draw={renderer,scene,camera,object:owner,geometry,material:stock,group:null};
 const {first,end,vertexCount:vertices}=plan.subject;
 const p=geometry.attributes.position.array,uv=geometry.attributes.uv.array;
 const pin={variant,vertices,first,end,positionSHA256:sha(raw(p)),uvSHA256:sha(raw(uv)),slicePositionSHA256:sha(raw(p.slice(first*3,end*3)))};
 return {src,scene,camera,renderer,sun,clock,air,uniforms,stock,geometry,owner,cp,pin,draw};
}
