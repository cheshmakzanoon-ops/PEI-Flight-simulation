import * as THREE from 'three';
import {PINS} from './pins.ts';
import {FIELD} from '../qa-field.packet.ts';
import {readFieldWire} from './wire.ts';
import {fieldHeight} from './height.ts';
import {compressed} from './source.ts';
import {farmPair} from '../qa-field.ts';
const assure=(condition:unknown,description:string)=>{if(!condition)throw Error('detached farm coupling: '+description);};
export async function prepareCoupled(world:any,scene:THREE.Scene){
 const h=await farmPair(world,scene),{t,o,old,next,og,ng,markers,seal,mat}=h;
 og.dispose();ng.dispose();for(const m of markers)m.dispose(); // this run uses actual original and candidate programs only.
 const data=Uint8Array.from(atob(compressed),v=>v.charCodeAt(0));
 const raw=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const a=await readFieldWire(raw);if(!a)throw Error('source wire');
 const O=PINS.stockOrigin,orig=old.getAttribute('position'),last=FIELD.stock.rows.map((_,i)=>a.rows[4*i+2]+a.rows[4*i+3]);
 const oldCell=FIELD.stock.rows.map(r=>{const v=r.addresses,bb=[orig.getX(v[0]),orig.getZ(v[0]),orig.getX(v[2]),orig.getZ(v[2]),...v.map(k=>orig.getY(k))];
  return bb as [number,number,number,number,number,number,number,number];});
 const loc=fieldHeight({p:a.p,faces:a.faces,weight:a.weight,old:oldCell,end:last});if(!loc||loc.maximumBin!==32)throw Error('native field lookup');
 const attached=()=>world.byId.get('26-14')===t&&t.fine===o&&o.material===mat&&t.local===mat&&t.lod===112&&t.seams===seal.seam&&
  !t.relief&&!t.coarse.visible&&o.visible&&o.parent===scene&&!world.grades?.has('26-14')&&o.userData.subdiv===112&&!o.userData.coastalSurvey&&!o.userData.localGrade;
 const matrix=new THREE.Matrix4().makeTranslation(...O),names=['position','normal','uv'],ap=names.map(k=>next.getAttribute(k)) as THREE.BufferAttribute[],ai=next.index!,pv=ap.map(p=>p.version),ev=ai.version,mv=mat.version,vert=mat.vertexShader,frag=mat.fragmentShader,hk=mat.onBeforeCompile,k0=mat.customProgramCacheKey;
 let entered=false,released=false;const reasons:string[]=[];
 const valid=()=>entered&&!released&&world.qaField===hook&&attached()&&o.geometry===next&&o.matrixWorld.equals(matrix)&&o.position.x===O[0]&&o.position.y===0&&o.position.z===O[2]&&
  o.scale.x===1&&o.scale.y===1&&o.scale.z===1&&o.quaternion.x===0&&o.quaternion.y===0&&o.quaternion.z===0&&o.quaternion.w===1&&ap.every((p,i)=>next.getAttribute(names[i])===p&&p.version===pv[i])&&Object.keys(next.attributes).length===3&&next.groups.length===0&&next.drawRange.start===0&&next.drawRange.count===Infinity&&!Object.keys(next.morphAttributes).length&&next.index===ai&&ai.version===ev&&mat.version===mv&&mat.vertexShader===vert&&mat.fragmentShader===frag&&mat.onBeforeCompile===hk&&mat.customProgramCacheKey===k0;
 const contains=(x:number,z:number)=>x>=64194.4&&x<=64412.1&&z>=17296.7&&z<=17506.1;
 const retire=(why:string)=>{if(!entered)return;if(world.qaField===hook)world.qaField=undefined;
  // A newly installed foreign owner always wins. Never overwrite it with either cached surface.
  if(t.fine===o&&o.parent===scene&&o.geometry===next)o.geometry=old;
  reasons.push(why);entered=false;};
 const hook={tile:t,seam:seal.seam,valid,contains,retire,physical(x:number,z:number,base:number,land:boolean,runway:boolean){
  if(!valid()){retire('invalid-physical');return base;}return loc.contact(x-O[0],z-O[2],base,land,runway);
 },visual(x:number,z:number){if(!valid()){retire('invalid-visual');return;}const s=loc.sample(x-O[0],z-O[2]);return s&&s.weight>0?s.y:undefined;}};
 const install=()=>{if(released||entered||world.qaField||!attached()||!h.still())return false;o.geometry=next;world.qaField=hook;entered=true;if(!valid()){retire('invalid-at-commit');return false;}return true;};
 const sample=(x:number,z:number)=>loc.sample(x-O[0],z-O[2]);
 const dispose=()=>{retire('dispose');released=true;next.dispose();};
 assure(world.qaField===undefined,'all asynchronous source processing left genuine terrain and contact in place');
 return{h,hook,install,retire,dispose,valid,sample,reasons,maximumBin:loc.maximumBin,bytes:loc.lookupBytes};
}
