/** Isolated method fixture. It owns private attachments, never a stock draw.
 * A rejected capture cannot recycle any prior pose/owner's donor pixels. */
export type AtlasStamp=Readonly<{frame:number;source:number;camera:string}>;
export type AtlasOutcome='rendered'|'already-seen'|'unsupported'|'failed'|'retired';
export interface AtlasPort<A>{
 eligible():boolean;
 capture(atlas:A,draw:()=>void):boolean;
 dispose(atlas:A):void;
}

const fact=(s:AtlasStamp)=>Number.isSafeInteger(s.frame)&&s.frame>=0&&
 Number.isSafeInteger(s.source)&&s.source>=0&&typeof s.camera==='string'&&s.camera.length>0&&s.camera.length<=512;
const same=(a:AtlasStamp,b:AtlasStamp)=>a.frame===b.frame&&a.source===b.source&&a.camera===b.camera;

export class AtlasPublish<A>{
 private worstFrame=-1;
 private writing=false;
 private retiring=false;
 private value?:AtlasStamp;
 private readonly owned:A;
 private readonly port:AtlasPort<A>;
 constructor(port:AtlasPort<A>,allocate:()=>A){this.port=port;this.owned=allocate();}
 private available(){try{return this.port.eligible();}catch{return false;}}
 private release(){try{this.port.dispose(this.owned);}catch{/* driver resources may already be gone */}}
 write(stamp:AtlasStamp,draw:()=>void):AtlasOutcome{
  if(this.retiring)return 'retired';
  if(this.writing)return 'already-seen';
  if(!fact(stamp))return 'unsupported';
  // Do not mutate a newer valid publication in response to an older job.
  if(stamp.frame<=this.worstFrame)return 'already-seen';
  this.worstFrame=stamp.frame;
  this.value=undefined;
  const admitted={...stamp};
  let valid=false;
  this.writing=true;
  try{
   if(!this.available())return 'unsupported';
   valid=this.port.capture(this.owned,draw);
  }catch{return 'failed';}
  finally{
   this.writing=false;
   if(this.retiring)this.release();
  }
  if(this.retiring)return 'retired';
  if(!valid||!this.available()||!same(stamp,admitted))return 'failed';
  this.value=admitted;
  return 'rendered';
 }
 read(stamp:AtlasStamp):A|undefined{
  if(this.retiring||this.writing||!fact(stamp)||!this.value)return;
  if(!same(this.value,stamp))return;
  if(!this.available()){this.value=undefined;return;}
  return this.owned;
 }
 stop(){
  if(this.retiring)return;
  this.retiring=true;
  this.value=undefined;
  if(!this.writing)this.release();
 }
}
