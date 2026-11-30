import {BufferAttribute,Color,DoubleSide,Mesh,MeshStandardMaterial} from 'three';
import {fitSidewalk,sidewalkGeometry,type WalkTile,WALK_TOP} from '../../../src/render/sidewalks.ts';
import {project,geographic} from '../../../src/sim/geo.ts';
import type {Terrain} from '../../../src/sim/terrain.ts';
import {sidewalkGrid} from '../../../src/render/sidewalks.ts';

/** Detached source model. Exact dated west path only. No opposite side
 * geometry, actual dimensions, curb, markings, material, or grade guarantee. */
export const BROADWAY_WALK={
 authority:'e0ee9472c290d424ae995bfda64f2d73084e971f80cbbd2161ec814ec27a51a1',
 way:'1285029105',widthModeled:1.35,sourceStations:[108.7958045521259,271.79444668416585],
 sourceChord:[[-63.639147,46.4393881],[-63.6401202,46.4409691]],
 clip:[.06695908308028856,.9205138581085397],
 boundsM:162.9986421320374,
};
export type OriginalFloor=Readonly<{
 terrain:Terrain;
 onDryRegularN112:(x:number,z:number)=>boolean;
 originalGroundY:(x:number,z:number)=>number;
 validSource:()=>boolean;
}>;
const material=new Color(0x929187);
function neutralSurfacing(){
 const m=new MeshStandardMaterial({color:material,roughness:.96,metalness:0,side:DoubleSide});
 m.customProgramCacheKey=()=>'broadway-walk-original-neutral-model-v1';
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>',`
   #include <common>
   attribute vec2 walkUVLab;attribute vec3 walkRoleLab;
   varying vec2 walkU;varying vec3 walkRole;
  `).replace('#include <begin_vertex>',`
   #include <begin_vertex>
   walkU=walkUVLab;walkRole=walkRoleLab;
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`
   #include <common>
   varying vec2 walkU;varying vec3 walkRole;
   float surfacePulse(float p,float a,float b){
    return floor(p)*(b-a)+max(0.,min(b-a,fract(p)-a));
   }
  `).replace('#include <color_fragment>',`
   #include <color_fragment>
   float foot=max(.002,fwidth(walkU.y));
   float use=1.-smoothstep(.27,1.85,foot);
   float wear=.974+.021*sin(walkU.y*.33+.28*sin(walkU.y*.821));
   float border=smoothstep(.79,.99,abs(walkU.x))*(1.-smoothstep(.22,.8,fwidth(walkU.x)));
   float u=walkU.y*.56,dx=max(.002,foot*.56);
   float joint=(surfacePulse(u+.5*dx,.116,.143)-surfacePulse(u-.5*dx,.116,.143))/dx;
   float edgeLoss=.057*border;
   diffuseColor.rgb*=wear*(1.-edgeLoss-.09*joint*use);
   if(walkRole.y>0.)diffuseColor.rgb*=.83;
  `);
 };
 return m;
}
/** Nothing is added to a scene here; the caller owns this immutable visual
 * candidate and must never attach it from a query parameter or mere preload. */
export function buildDetachedBroadwayWalk(p:OriginalFloor,authority:string){
 if(authority!==BROADWAY_WALK.authority||!p.validSource())return;
 const [a,b]=BROADWAY_WALK.sourceChord.map(q=>project(q[0],q[1]));
 const points=BROADWAY_WALK.clip.map(t=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}));
 const length=Math.hypot(points[1].x-points[0].x,points[1].z-points[0].z);
 if(Math.abs(length-BROADWAY_WALK.boundsM)>.0001)return;
 const ox=(points[0].x+points[1].x)/2,oz=(points[0].z+points[1].z)/2;
 const box=[Math.min(points[0].x,points[1].x),Math.min(points[0].z,points[1].z),
  Math.max(points[0].x,points[1].x),Math.max(points[0].z,points[1].z)] as const;
 // Typical visual width is explicitly unmeasured. One tiny original
 // ground-contact building block is used, not a renderer-wide repaint.
 const tile:WalkTile={id:'detached-broadway-west',ox,oz,box,
   paths:[{style:0,width:BROADWAY_WALK.widthModeled,phase:13201,points}]};
 const shape=sidewalkGeometry(tile,sidewalkGrid(p.terrain),p.onDryRegularN112);
 const g=shape.geometry;
 const deny=()=>{g.dispose();return undefined;};
 const f=g.getAttribute('position'),u=g.getAttribute('uv'),r=g.getAttribute('walkStyle');
 if(!(f instanceof BufferAttribute)||f.count!==174||shape.top!==54||u.count!==f.count||r.count!==f.count)return deny();
 fitSidewalk(shape,tile,p.originalGroundY);
 for(let i=0;i<f.count;i++)if(!p.onDryRegularN112(f.getX(i)+ox,f.getZ(i)+oz)||!Number.isFinite(f.getY(i)))return deny();
 if(!p.validSource())return deny();
 // Same original production vertex buffers and geometry function. Naming
 // these local slots is a rendering ABI choice within this detached object only.
 g.setAttribute('walkUVLab',u);g.setAttribute('walkRoleLab',r);
 const mat=neutralSurfacing(),mesh=new Mesh(g,mat);mesh.position.set(ox,0,oz);
 mesh.name='Modeled surface along mapped Broadway west sidewalk';
 const release=()=>{mesh.removeFromParent();g.dispose();mat.dispose();};
 return {mesh,release,source:{id:BROADWAY_WALK.way,
   endpoints:points.map(({x,z})=>geographic(x,z)),length,widthRepresentation:BROADWAY_WALK.widthModeled,
   capModelLift:WALK_TOP,verifiedPhysicalSurface:false}};
}
