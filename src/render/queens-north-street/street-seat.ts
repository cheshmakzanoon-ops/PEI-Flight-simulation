type ArtLease={ready:()=>boolean;paint:(paint:()=>void)=>'stock'|'not-visible'|'authored';dispose:()=>void};
type Authority<T extends object>=Readonly<{target:T;live:()=>boolean}>;
type Pending<T extends object>={owner:Authority<T>;cancel:AbortController;lease?:ArtLease};

export class ResidentialStreetSeat<T extends object>{
 private pass?:Pending<T>;
 private tried=new WeakSet<T>();
 private readonly read:()=>Authority<T>|undefined;
 private readonly enabled:()=>boolean;
 private readonly mayPrepare:()=>boolean;
 private readonly prepare:(o:Authority<T>,signal:AbortSignal,again:()=>boolean)=>Promise<ArtLease|undefined>;
 constructor(read:()=>Authority<T>|undefined,enabled:()=>boolean,
  prepare:(o:Authority<T>,signal:AbortSignal,again:()=>boolean)=>Promise<ArtLease|undefined>,mayPrepare=enabled){
  this.read=read;this.enabled=enabled;this.prepare=prepare;this.mayPrepare=mayPrepare;
 }
 private supported(o:Authority<T>){
  try{return this.enabled()&&this.read()?.target===o.target&&o.live();}
  catch{return false;}
 }
 private canPrepare(){try{return this.mayPrepare();}catch{return false;}}
 private retire(p:Pending<T>){
  p.cancel.abort();p.lease?.dispose();
  if(this.pass===p)this.pass=undefined;
 }
 readyForBegin(){const p=this.pass;return !!p?.lease&&this.supported(p.owner)&&p.lease.ready();}
 reset(){
  if(this.pass)this.retire(this.pass);
  this.tried=new WeakSet<T>();
 }
 paint(world:()=>void){
  const old=this.pass;
  if(old&&(!this.supported(old.owner)||!old.lease&&!this.canPrepare()))this.retire(old);
  const active=this.pass?.lease;
  if(active){
   const p=this.pass!;
   if(active.ready()){
    const result=active.paint(world);
    if(result==='stock'&&this.pass===p)this.retire(p);
    return result;
   }
   this.retire(p);
  }
  world();
  let ready:Authority<T>|undefined;
  try{if(this.enabled()&&this.canPrepare())ready=this.read();}catch{/** leave original */}
  if(!ready||this.pass||this.tried.has(ready.target)||!this.supported(ready))return 'stock';
  const p:Pending<T>={owner:ready,cancel:new AbortController()};this.pass=p;
  this.tried.add(ready.target);
  const again=()=>this.pass===p&&!p.cancel.signal.aborted&&this.supported(p.owner);
  const acquiring=()=>again()&&this.canPrepare();
  void Promise.resolve().then(()=>acquiring()?this.prepare(p.owner,p.cancel.signal,again):undefined).then(a=>{
   if(!acquiring()||!a?.ready()){a?.dispose();this.retire(p);return;}
   p.lease=a;
  }).catch(()=>this.retire(p));
  return 'stock';
 }
}
