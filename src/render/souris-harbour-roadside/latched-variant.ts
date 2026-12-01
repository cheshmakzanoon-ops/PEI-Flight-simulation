/** One optional already-reviewed art lease during a normal Dispatch. */
export type Lease={current:()=>boolean;dispose:()=>void};
const check=(fn:()=>boolean)=>{try{return fn()===true;}catch{return false;}};
const live=(q:Lease)=>check(q.current);
const drop=(q?:Lease)=>{try{q?.dispose();}catch{/* never interrupt original world */}};
export class DepartureVariant<T extends Lease>{
 private generation=0;
 private mode:'dispatch'|'flight'|'retired'='dispatch';
 private pending?:AbortController;
 private prepared?:T;
 private selected?:T;
 private attempted=false;
 prepare(allowed:()=>boolean,ready:((signal:AbortSignal)=>Promise<T|undefined>)){
  if(this.mode!=='dispatch'||this.attempted||!check(allowed))return;
  const epoch=this.generation,pending=new AbortController();
  this.attempted=true;this.pending=pending;
  const intact=()=>this.mode==='dispatch'&&this.generation===epoch&&this.pending===pending&&!pending.signal.aborted;
  void Promise.resolve().then(async()=>intact()&&check(allowed)?ready(pending.signal):undefined)
   .then(q=>{
    if(!q)return;
    if(!intact()||!check(allowed)||!live(q)){drop(q);return;}
    this.prepared=q;
   })
   .catch(()=>{})
   .finally(()=>{if(this.pending===pending)this.pending=undefined;});
 }
 /** Called at real trusted Begin without waiting on or blocking old assets. */
 depart(trusted:boolean,allowed:()=>boolean,hostReady:boolean){
  if(this.mode!=='dispatch')return;
  const choice=this.prepared;this.prepared=undefined;
  if(trusted&&hostReady&&check(allowed)&&choice&&live(choice))this.selected=choice;
  else drop(choice);
  // A loaded geometry/program is already an owned lease, not dependent
  // on its transport abort after successful admission.
  this.mode='flight';if(!this.selected)this.pending?.abort();
  this.pending=undefined;
 }
 use(permitted:()=>boolean):T|undefined{
  if(this.mode!=='flight')return;
  const v=this.selected;if(!v)return;
  if(check(permitted)&&live(v))return v;
  this.selected=undefined;drop(v); // the exact incumbent renderer remains authoritative.
 }
 retire(v:T){
  if(this.selected===v){this.selected=undefined;drop(v);}
 }
 reset(){
  if(this.mode==='retired')return;
  this.generation++;this.pending?.abort();this.pending=undefined;
  const p=this.prepared,s=this.selected;this.prepared=this.selected=undefined;
  drop(p);if(s!==p)drop(s);
  this.mode='dispatch';this.attempted=false;
 }
 dispose(){this.reset();this.mode='retired';}
}
