import {LOD,Group,Vector3,type Scene,type BufferGeometry} from 'three';
import {victoriaTimberWalk,WALK} from './timber-walk.ts';
import {project} from '../../sim/geo.ts';
import type {World} from '../world.ts';
import type {buildVictoriaExterior} from './exterior.ts';
const A=project(-63.488801871,46.214155380),reach=3.86;
const B=[A.x-reach,A.z-reach,A.x+reach,A.z+reach] as const;
const angle=.46468,cos=Math.cos(angle),sin=Math.sin(angle);
const timberPosition=(t:number,u:number)=>[A.x-cos*t+sin*u,A.z+sin*t+cos*u] as const;
const timberEdge=WALK.hallHalf+WALK.edge;
const timberCorners=[timberPosition(WALK.start,-timberEdge),timberPosition(WALK.start,timberEdge),
 timberPosition(WALK.end,-timberEdge),timberPosition(WALK.end,timberEdge)];
const timberBound=[Math.min(...timberCorners.map(p=>p[0])),Math.min(...timberCorners.map(p=>p[1])),
 Math.max(...timberCorners.map(p=>p[0])),Math.max(...timberCorners.map(p=>p[1]))] as const;
type Seat=Pick<World,'rollingCanopyOwner'|'visualGroundHeight'|'terrain'|'cover'>;
export const VICTORIA_LIGHT_SITE={id:'victoria-seaport',name:'Victoria-by-the-Sea · seaport light',region:'Queens County',
 lon:-63.4912249262,lat:46.2137685498,heading:61,height:53,note:'The white tapered museum tower stands between the village and the harbour. Its gallery and upper roof follow the 2020 scan; the exterior is interpreted from photographs. Virtual sightseeing, not navigation.'} as const;
export function victoriaStandard(o:URLSearchParams){
 return [...o.keys()].every(k=>k==='departure'||k==='scenery'||k==='diagnostics')&&o.getAll('departure').length<=1&&
  o.getAll('scenery').length<=1&&o.getAll('scenery').every(v=>v===''||v==='standard');
}
export function victoriaAtlas(w:Pick<Seat,'terrain'|'cover'>,hash:string,verifiedCover:string|undefined){
 try{return hash==='661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d'&&w.cover.sourceSha==='46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863'&&
 verifiedCover==='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9'&&w.terrain.isLand(A.x,A.z)&&w.cover.legacyDistance(w.terrain,A.x,A.z)>14&&w.cover.legacyDistance(w.terrain,A.x,A.z)<19&&Math.abs(w.terrain.meshElevation(A.x,A.z)-2.076862)<.015;}catch{return false;}
}
/** Local art only, with no ground/collision edits. A live regular N112 owner seats the art. */
export function victoriaMuseum(s:Scene,w:Seat,make:()=>Promise<typeof buildVictoriaExterior>){
 let factory:typeof buildVictoriaExterior|undefined,loading=false,failed=false,asset:LOD|undefined,owner:BufferGeometry|undefined,base=NaN;
 let walk:ReturnType<typeof victoriaTimberWalk>,walkOwner:BufferGeometry|undefined;
 function detach(){asset?.removeFromParent();owner=undefined;}
 function setWalk(art:LOD,geo:BufferGeometry){
  const seat=w.rollingCanopyOwner(timberBound);
  const valid=seat?.key==='12-16'&&seat.geometry===geo&&
   timberCorners.every(p=>w.terrain.isLand(...p)&&w.cover.legacyDistance(w.terrain,...p)>3);
  if(valid&&geo===walkOwner)return;
  if(walk){walk.removeFromParent();walk.geometry.dispose();walk.material.dispose();walk=undefined;}
  walkOwner=undefined;
  if(!valid)return;
  walk=victoriaTimberWalk((t,u)=>w.visualGroundHeight(...timberPosition(t,u))-base);
  if(walk){art.levels[0].object.add(walk);walkOwner=geo;}
 }
 function get(){
  if(!factory&&!loading&&!failed){loading=true;void make().then(f=>{factory=f;},()=>{failed=true;}).finally(()=>{loading=false;});}
  if(!factory)return;
  if(!asset){
   let near:ReturnType<typeof buildVictoriaExterior>|undefined,far:ReturnType<typeof buildVictoriaExterior>|undefined;
   try{near=factory(true);far=factory(false);const group=new LOD();group.name='Victoria · Leards Front Range';group.rotation.y=angle;
    group.addLevel(near,0).addLevel(far,325,.08).addLevel(new Group(),1500,.08);asset=group;
   }catch{near?.geometry.dispose();near?.material.dispose();far?.geometry.dispose();far?.material.dispose();failed=true;factory=undefined;}
  }return asset;
 }
 return {update(p:Pick<Vector3,'x'|'y'|'z'>,flight:boolean){
  if(!flight||failed||!Number.isFinite(p.x+p.y+p.z)||(p.x-A.x)**2+(p.z-A.z)**2>1550**2||p.y>420||p.y< -8){detach();return;}
  const q=w.rollingCanopyOwner(B);if(!q||q.key!=='12-16'){detach();return;}
  if(owner===q.geometry&&asset?.parent===s)return;
  // The rotated square's actual corners reach farther in map X/Z than its apothem.
  // Require even its lowest face to remain buried everywhere in this pinned gentle patch.
  const taps=[[-2.56,-2.56],[-2.56,2.56],[2.56,-2.56],[2.56,2.56],[0,0],
   [-2.56,0],[2.56,0],[0,-2.56],[0,2.56]];const ys=taps.map(([u,v])=>w.visualGroundHeight(A.x+cos*u+sin*v,A.z-sin*u+cos*v));
  if(!ys.every(y=>Number.isFinite(y)&&y>1.4&&y<2.9)||Math.max(...ys)-Math.min(...ys)>.25||ys.some(y=>y<ys[4]-.215||y>ys[4]+.18)){detach();return;}
  const art=get();if(!art)return;owner=q.geometry;base=ys[4];art.position.set(A.x,base,A.z);setWalk(art,q.geometry);if(!art.parent)s.add(art);
 },get object(){return asset;},get state(){return {loaded:!!factory,mounted:asset?.parent===s,failed,base:Number.isFinite(base)?base:null};}};
}
