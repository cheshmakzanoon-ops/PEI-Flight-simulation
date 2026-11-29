/** Private synchronous rehearsal for an eventual all-owner Cape preview.
 * This is not imported by the shipped simulator. */
export type CapeViewRole='ground'|'woodland'|'shade'|'tower'|'contact';
export type CapeManifestPin=Readonly<{id:string;geometryFrame:string;receiver:string}>;
export type ReadyCapePort=Readonly<{
 role:CapeViewRole;
 pin:CapeManifestPin;
 // A validated owned preparation. It may allocate; it must not change the scene.
 preparedOnStock:()=>boolean;
 // Both writes can be invoked in the same pre-physics JS transaction.
 // restoreStock must be idempotent, including after a partially failed first write.
 install:()=>void;
 restoreStock:()=>void;
 ownPreview:()=>boolean;
 inStock:()=>boolean;
}>;
const each=(a:readonly ReadyCapePort[],ok:(p:ReadyCapePort)=>boolean)=>{try{return a.every(ok);}catch{return false;}};
type FootingRead=Readonly<{x:number;y:number;z:number;speed:number;airborne:boolean}>;
const roles:readonly CapeViewRole[]=['ground','woodland','shade','tower','contact'];
const same=(a:CapeManifestPin,b:CapeManifestPin)=>a.id===b.id&&a.geometryFrame===b.geometryFrame;
export function capeClearToSwitch(f:FootingRead,area:readonly [number,number,number,number],
  stockHeight:number,proposedHeight:number,contactOutside?:boolean){
 if(![f.x,f.y,f.z,f.speed,stockHeight,proposedHeight,...area].every(Number.isFinite)||f.speed<0||
    area[0]>area[2]||area[1]>area[3]||typeof f.airborne!=='boolean')return false;
 const pad=17+Math.min(160,f.speed)*3;
 const outs=Math.hypot(Math.max(area[0]-f.x,0,f.x-area[2]),Math.max(area[1]-f.z,0,f.z-area[3]))>pad;
 // A point entry for a prior old/raised support being identically outside is
 // not by itself enough to trust the next several normal increments.
 return outs&&contactOutside===true||f.airborne&&f.y-Math.max(stockHeight,proposedHeight)>=24;
}
export class CapeSceneLease {
 private phase:'stock'|'preview'|'failed'='stock';
 private prepared:readonly ReadyCapePort[]=[];
 private readonly pin:CapeManifestPin;
 constructor(pin:CapeManifestPin){this.pin=Object.freeze({...pin});}
 get state(){return this.phase;}
 prepare(ports:readonly ReadyCapePort[]){
  if(this.phase!=='stock')return false;
  this.prepared=[];
  if(ports.length!==roles.length||ports.some((p,i)=>p.role!==roles[i]||!same(this.pin,p.pin))||
     !each(ports,p=>Boolean(p.pin.receiver)&&p.preparedOnStock()&&p.inStock()))return false;
  this.prepared=ports.map(p=>Object.freeze({...p,pin:Object.freeze({...p.pin})}));return true;
 }
 start(maySwitch:boolean){
  if(!maySwitch||this.phase!=='stock'||this.prepared.length!==roles.length||
     !each(this.prepared,p=>p.preparedOnStock()&&p.inStock()))return false;
  const changed:ReadyCapePort[]=[];
  try{
   for(const p of this.prepared){changed.push(p);p.install();}
   if(!each(this.prepared,p=>p.ownPreview()))throw Error('not every Cape owner was taken');
   this.phase='preview';return true;
  }catch{
   let clean=true;
   for(let i=changed.length-1;i>=0;i--)try{changed[i].restoreStock();}catch{clean=false;}
   this.phase=clean&&each(this.prepared,p=>p.inStock())?'stock':'failed';
   return false;
  }
 }
 restore(maySwitch:boolean){
  if(!maySwitch||this.phase!=='preview')return false;
  let clean=true;
  for(let i=this.prepared.length-1;i>=0;i--)try{this.prepared[i].restoreStock();}catch{clean=false;}
  this.phase=clean&&each(this.prepared,p=>p.inStock())?'stock':'failed';
  return this.phase==='stock';
 }
}
