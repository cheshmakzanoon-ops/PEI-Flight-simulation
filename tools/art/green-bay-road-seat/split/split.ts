/** Experimental two-draw transport for the same sealed 78 triangles.
 * No shader, global lease, network, placement or gameplay mutation. */
import {Box3,BufferAttribute,BufferGeometry,Sphere,Vector3} from 'three';
import type {Piece,Span} from '../model/seat.ts';

const layout=[['position',3,Float32Array,false],['normal',3,Float32Array,false],
 ['color',3,Float32Array,false],['roadSurface',2,Int8Array,true]] as const;
export const transport=Object.freeze({sourceCount:5400,start:4584,end:4626,subjectCount:234});
type Lane='stock-split'|'recut-neutral'|'seat';
const exact=(span:Span)=>span.start===transport.start&&span.end===transport.end;
function oldShape(g:BufferGeometry){
 if(g.index||g.indirect||g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
    Object.keys(g.attributes).sort().join(',')!=='color,normal,position,roadSurface')throw Error('Not the intact stock Green Bay road owner');
 for(const [name,size,ctor,normalized] of layout){
  const a=g.getAttribute(name);
  if(!(a instanceof BufferAttribute)||!(a.array instanceof ctor)||a.itemSize!==size||a.count!==transport.sourceCount||
     a.normalized!==normalized)throw Error('Not the intact stock '+name);
 }
}
function positiveBounds(p:BufferAttribute,reference?:Sphere){
 const x=new Vector3(),box=new Box3();
 if(!p.count)throw Error('Empty local road draw');
 box.setFromBufferAttribute(p);
 const center=reference?.center.clone()??box.getCenter(new Vector3());
 let r=0;
 for(let i=0;i<p.count;i++){
  x.fromBufferAttribute(p,i);
  if(!Number.isFinite(x.x+x.y+x.z))throw Error('Nonfinite road vertex');
  r=Math.max(r,x.distanceToSquared(center));
 }
 const radius=Math.sqrt(r);
 if(reference&&(!Number.isFinite(reference.radius)||reference.radius<radius))
  throw Error('Old stock sort sphere is not an authority for the new peer');
 return {box,sphere:reference?.clone()??new Sphere(center,radius)};
}
function setBounds(g:BufferGeometry,reference?:Sphere){
 const b=positiveBounds(g.getAttribute('position') as BufferAttribute,reference);
 g.boundingBox=b.box;g.boundingSphere=b.sphere;
}
export function greenBaySplit(old:BufferGeometry,span:Span,pieces:readonly Piece[],mode:Lane){
 oldShape(old);
 if(!exact(span)||pieces.length*3!==transport.subjectCount||pieces.some(q=>q.old<0||q.old>=14)||
  (mode!=='stock-split'&&mode!=='recut-neutral'&&mode!=='seat'))throw Error('Unexpected registered cut');
 const peer=new BufferGeometry(),subject=new BufferGeometry();
 // Derive exactly the r187 unaltered position sphere without mutating stock
 // and reject a foreign existing bounding epoch rather than correcting it.
 const v0=old.getAttribute('position') as BufferAttribute;
 const ref=positiveBounds(v0).sphere,stock=old.boundingSphere??ref;
 if(!ref.center.equals(stock.center)||ref.radius!==stock.radius)throw Error('Changed live whole-road sort sphere');
 try{
  for(const [name,k,Ctor,normalized] of layout){
   const a=(old.getAttribute(name) as BufferAttribute).array;
   const keep=new Ctor(a.length-(span.end-span.start)*k);
   keep.set(a.subarray(0,span.start*k),0);keep.set(a.subarray(span.end*k),span.start*k);
   peer.setAttribute(name,new BufferAttribute(keep,k,normalized));
   if(mode==='stock-split')subject.setAttribute(name,new BufferAttribute(a.slice(span.start*k,span.end*k),k,normalized));
  }
  setBounds(peer,stock); // exact original queue sort z even if cut owned an xz extreme
  if(mode!=='stock-split'){
   const n=pieces.length*3,p=new Float32Array(n*3),nrm=new Float32Array(n*3),c=new Float32Array(n*3),r=new Float32Array(n*2);
   let at=0;
   for(const face of pieces)for(let i=0;i<3;i++,at++){
    const v=face.vertices[i];
    p.set(mode==='seat'?v.xyz:face.neutral[i],at*3);nrm.set(v.normal,at*3);c.set(v.color,at*3);
    r.set([v.edge,v.kind],at*2);
   }
   subject.setAttribute('position',new BufferAttribute(p,3)).setAttribute('normal',new BufferAttribute(nrm,3))
    .setAttribute('color',new BufferAttribute(c,3)).setAttribute('roadSurface',new BufferAttribute(r,2));
  }
  setBounds(subject); // tight true local chart can frustum-cull geometrically, not alter the owner
  const originalOrdinal=(localVertex:number)=>{
   if(!Number.isInteger(localVertex)||localVertex<0||localVertex>=transport.sourceCount-(span.end-span.start))
    throw Error('Non-peer slot');
   return localVertex<span.start?localVertex:localVertex+span.end-span.start;
  };
  const dispose=()=>{peer.dispose();subject.dispose();};
  return {peer,subject,originalOrdinal,dispose};
 }catch(e){peer.dispose();subject.dispose();throw e;}
}
