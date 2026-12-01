import type {BufferGeometry,Material,Mesh,PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import type {Candidate,Mounted} from './lease.ts';
export type SlotPeer=Readonly<{mesh:Mesh<BufferGeometry>;geometry:BufferGeometry;material:Material}>;
export type PublishedPeers=Readonly<{ground:SlotPeer;walk:SlotPeer;road:SlotPeer}>;
export type PaintSlot=(mount:Mounted,body:()=>void)=>void;
export type LoanResult='authored'|'not-visible'|'ordinary';
type NativeArgs=Parameters<WebGLRenderer['renderBufferDirect']>;
const shape=(g:BufferGeometry,idx:boolean,rows:number)=>{
 if(g.drawRange.start!==0||g.groups.length||g.getIndirect()||Object.keys(g.morphAttributes).length||
    idx!==!!g.index)return false;
 const n=g.index?.count??g.getAttribute('position')?.count;
 return n===rows&&(g.drawRange.count===rows||g.drawRange.count===Infinity);
};
const writable=(d:PropertyDescriptor|undefined)=>d&&Object.hasOwn(d,'value')&&d.configurable===true;
/** Use the exact original sorted renderer call, not an additional World paint,
 * raw framebuffer access, a public render observer or a material/mesh assignment.
 * The accepted G/W/R receipt is real one-call advance *after* each retained draw. */
export function lendBlock(r:WebGLRenderer,scene:Scene,cam:PerspectiveCamera,c:Candidate,m:Mounted,
                         peers:PublishedPeers|undefined,body:()=>void):LoanResult{
 if(!peers||!c.readyNow()||!c.inMount(m)){body();return 'ordinary';}
 const p=[peers.ground,peers.walk,peers.road] as const;
 const fits=(t:number)=>{
  const x=p[t];
  return x.mesh.visible&&x.mesh.geometry===x.geometry&&x.mesh.material===x.material&&x.material.visible&&
     x.material.depthTest&&x.material.depthWrite&&shape(x.geometry,t===0,[75264,6492,14163][t]);
 };
 if(new Set(p.map(a=>a.mesh)).size!==3||!p.every((_,i)=>fits(i))){body();return 'ordinary';}
 const raw=r.renderBufferDirect,d=Object.getOwnPropertyDescriptor(r,'renderBufferDirect');
 if(!writable(d)||d?.value!==raw||raw!==c.direct||typeof raw!=='function'){body();return 'ordinary';}
 const close=c.borrowForOnePaint();
 if(!close){body();return 'ordinary';}
 const stamp=r.info.render.frame;
 let stage=0,invalid=false,seenQ=0,seenInc=0,authored=false,restored=false;
 const normalHost=()=>r.info.render.frame===stamp+1&&r.renderBufferDirect===replacement&&c.current()&&c.inMount(m);
 const roster=()=>{
  const list=r.renderLists.get(scene,0);
  if(list.transmissive.length||list.opaque.some(a=>a.object===c.carrier)||
     list.transparent.some(a=>a.object===m.mesh||a.object===m.incumbent))return false;
  let pi=-1,ti=-1;
  for(const [i,a]of list.opaque.entries()){
   if(a.object===m.mesh){
    if(pi!==-1||a.geometry!==m.remainder||a.material!==c.stock||a.group!==null)return false;
    pi=i;
   }else if(a.object===m.incumbent){
    if(ti!==-1||a.geometry!==m.incumbent.geometry||a.material!==m.incumbent.material||a.group!==null)return false;
    ti=i;
   }
  }
  return pi>=0&&ti>pi;
 };
 function replacement(this:WebGLRenderer,...args:NativeArgs){
  const [camera,sc,g,material,owner,group]=args;
  const calls=r.info.render.calls;
  const follows=this===r&&camera===cam&&sc===scene&&group===null;
  if(owner===m.mesh){
   seenQ++;
   if(seenQ===1&&!invalid&&stage===3&&follows&&normalHost()&&g===m.remainder&&material===c.stock&&roster()){
    Reflect.apply(raw,this,[camera,sc,c.g,c.art,owner,group]);
    authored=r.info.render.calls===calls+1;
    invalid||=!authored;
    return;
   }
   return Reflect.apply(raw,this,args);
  }
  // Absolutely no changes to existing receiver, pavement, sidewalk, /264,
  // unrelated surfaces, camera, list, or materials at their renderer calls.
  const result=Reflect.apply(raw,this,args);
  const peer=p.findIndex(a=>a.mesh===owner);
  if(peer>=0){
   if(stage!==peer||!follows||!normalHost()||g!==p[peer].geometry||material!==p[peer].material||!fits(peer)||
      r.info.render.calls!==calls+1)invalid=true;
   else stage++;
  }
  if(owner===m.incumbent){
   seenInc++;
   if(seenInc!==1||!follows||!normalHost()||g!==m.incumbent.geometry||material!==m.incumbent.material||
      r.info.render.calls!==calls+1)invalid=true;
  }
  return result;
 }
 let own=false;
 try{
  try{Object.defineProperty(r,'renderBufferDirect',{...d,value:replacement});own=true;}catch{/* ordinary */}
  if(!own){body();return 'ordinary';}
  c.carrier.visible=true;
  try{body();}
  finally{
   c.carrier.visible=false;
   if(r.renderBufferDirect===replacement){Object.defineProperty(r,'renderBufferDirect',d!);restored=true;}
  }
  if(!restored||!c.readyNow()||!c.inMount(m)||r.info.render.frame!==stamp+1||invalid||seenQ>1||seenInc>1)return 'ordinary';
  if(authored&&stage===3&&seenQ===1&&seenInc===1)return 'authored';
  // Frustum absence is benign only when an intended Q/264 draw is absent.
  // If both returned while mandatory G/W/R receipts were incomplete, retire
  // the optional lease; don't pulse from V3 to stock and back in one departure.
  if(!authored&&(seenQ===0||seenInc===0))return 'not-visible';
  return 'ordinary';
 }finally{close();}
}
