/** Detached authored material and trim skins over an immutable opening/layout witness. */
import {BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,Vector3,DataTexture,
 RGBAFormat,UnsignedByteType,SRGBColorSpace,NoColorSpace,LinearFilter,LinearMipmapLinearFilter,
 type Vector3Tuple,type Texture} from 'three';
import {formDetachedFacade} from './ancestry/deep-facade.ts';
import {STYLES,makeAtlas,type Atlas} from './materials.ts';

type Pt=Readonly<Vector3Tuple>;
type Box=Readonly<{xl:number;xr:number;lo:number;hi:number;z0:number;z1:number;role:number;scope:'base'|'opening-case'}>;
const surfaceNames=['Meter-authored cladding and masonry','Old shadowed reveals','Painted recess casing','Painted mullion/rail',
 'Opaque illustration glazing','Existing beveled-stone role','Rubbed cut-stone heads','Shadow course and pilaster','Painted corner boards'];
const r=(a:number,b:number,c:number)=>a+(b-a)*c;
const clamp=(k:number,a=0,b=1)=>Math.min(b,Math.max(a,k));
function texture(d:Uint8Array,w:number,h:number,srgb:boolean,label:string){
 const v=new Uint8Array(w*h*4);
 for(let i=0,j=0;i<d.length;i+=3,j+=4){v[j]=d[i];v[j+1]=d[i+1];v[j+2]=d[i+2];v[j+3]=255;}
 const t=new DataTexture(v,w,h,RGBAFormat,UnsignedByteType);
 t.colorSpace=srgb?SRGBColorSpace:NoColorSpace;t.name=label;
 t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.generateMipmaps=true;t.flipY=false;t.needsUpdate=true;
 return t;
}
export const variants=Object.freeze([17,73,177] as const);
export function formFinishedFacade(row:number,withMaps=true){
 const old=formDetachedFacade(row),look=STYLES[row];
 if(!old||!look)return;
 const basic=old.mesh.geometry,oldP=basic.getAttribute('position'),oldN=basic.getAttribute('normal');
 const W=old.width,H=old.top,start=Math.max(...old.base)+.52,issued=old.openings;
 const P=Array.from(oldP.array),N=Array.from(oldN.array),UV:number[]=[],C:number[]=[];
 const skins:Box[]=[];
 const normals=new Vector3(),a0=new Vector3(),b0=new Vector3(),c0=new Vector3();
 const slope=(x:number)=>r(old.base[0],old.base[1],x/W);
 function pigment(k:number,x:number,y:number,z:number){
  const soft=.5+.5*Math.sin(x*.63+y*.77+row*.248);
  if(k===0)return [1,1,1]as const;
  if(k===4){
   // Opaque pane pigment, intentionally not a reflection map/interior view.
   const q=issued.find(b=>x>=b.xl-1e-5&&x<=b.xr+1e-5&&y>=b.lo-1e-5&&y<=b.hi+1e-5);
   const height=q?clamp((y-q.lo)/(q.hi-q.lo)):0.5,depth=.5+.5*Math.sin((q?.xl??x)*.49+row*.83);
   const v=.63+.22*height+.12*depth;
   return [v*(.97+.03*height),v*.995,Math.min(1,v*(1+.025*height))]as const;
  }
  const foot=clamp((y-slope(x))/2.3);
  const v=.92+.052*soft+.028*foot;
  if(k===1&&z<0)return [v*.84,v*.86,v*.88]as const;
  return [v,v*.997,v*.992]as const;
 }
 const addUV=(k:number,x:number,y:number,z:number)=>{
  UV.push(x/W,1-y/H);
  C.push(...pigment(k,x,y,z));
 };
 const geo=new BufferGeometry();
 // Identical old position/normal words and order. Only split the old
 // base's first two quads into the shared metre-space texture material.
 for(const g of basic.groups){
  if(g.materialIndex===1){
   if(g.count<12||![g.start,g.start+11].every(i=>oldP.getZ(i)===0))
    throw Error('unknown preserved base partition');
   geo.addGroup(g.start,12,0);geo.addGroup(g.start+12,g.count-12,1);
   for(let i=g.start;i<g.start+g.count;i++)addUV(i<g.start+12?0:1,oldP.getX(i),oldP.getY(i),oldP.getZ(i));
  }else{
   geo.addGroup(g.start,g.count,g.materialIndex);
   for(let i=g.start;i<g.start+g.count;i++)addUV(g.materialIndex??0,oldP.getX(i),oldP.getY(i),oldP.getZ(i));
  }
 }
 const skin=(role:number,xl:number,xr:number,lo:number,hi:number,depth:number,bevel:number,scope:Box['scope']='base')=>{
  const z0=scope==='base'?0:Math.fround(-.148),z1=z0+depth;
  if(!(xl>0&&xr<W&&lo>slope(xr)+.025&&hi<H&&xr-xl>2*bevel&&hi-lo>2*bevel&&
     z1<=.115&&z0>=-.22&&z1>z0&&(scope==='base'||z1<=-.116)))throw Error('detail escaped allowed local envelope');
  if(scope==='base'&&old.openings.some(o=>xl<o.xr&&o.xl<xr&&lo<o.hi&&o.lo<hi))throw Error('detail crossed original aperture');
  if(scope==='opening-case'&&!old.openings.some(q=>xl>=q.xl&&xr<=q.xr&&lo>=q.lo&&hi<=q.hi&&
    (xr<=q.xl+.073||xl>=q.xr-.073||hi<=q.lo+.073||lo>=q.hi-.073)))throw Error('detail escaped old casing bands');
  skins.push({xl,xr,lo,hi,z0,z1,role,scope});
  const a:Pt[]=[[xl,lo,z0],[xr,lo,z0],[xr,hi,z0],[xl,hi,z0]];
  const b:Pt[]=[[xl+bevel,lo+bevel,z1],[xr-bevel,lo+bevel,z1],[xr-bevel,hi-bevel,z1],[xl+bevel,hi-bevel,z1]];
  // No coincident back. Each authored shell seats its perimeter in the
  // existing front or old casing. We do not cover the window void.
  const quad=(v:Pt,w:Pt,x:Pt,y:Pt)=>{
   a0.set(...v);b0.set(...w).sub(a0);c0.set(...x).sub(a0);normals.crossVectors(b0,c0);
   if(normals.lengthSq()<=2e-15)throw Error('degenerate trim skin');
   normals.normalize();
   for(const p of [v,w,x,v,x,y]){P.push(...p);N.push(...normals.toArray());addUV(role,...p);}
  };
  geo.addGroup(P.length/3,30,role);
  quad(...(b as [Pt,Pt,Pt,Pt]));
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(a[i],a[j],b[j],b[i]);}
 };
 const cuts:number[]=[];
 const floors=row===17?3:row===73?2:1,bays=old.openings.length/floors;
 for(let level=1;level<floors;level++){
  const a=old.openings[(level-1)*bays],b=old.openings[level*bays];
  const levelY=(a.hi+b.lo)*.5;
  cuts.push(levelY);
  const q=row===17?.109:.087;
  skin(row===17?7:8,.265,W-.265,levelY-q/2,levelY+q/2,row===17?.047:.036,.016);
 }
 // Thin real projection beneath the signed old top line, not a new roof.
 skin(8,.262,W-.262,H-(row===17?.205:.158),H-.028,row===17?.078:.058,.022);
 if(row===17){
  for(const i of [2,5]){
   const x=(old.openings[i].xr+old.openings[i+1].xl)*.5;
   const split=[start+.026,...cuts,H-.22];
   for(let j=0;j<split.length-1;j++){
    const lo=split[j]+(j? .072:0),hi=split[j+1]-(j+1<split.length-1?.073:0);
    skin(7,x-.101,x+.101,lo,hi,.042,.017);
   }
  }
 }else{
  const x=.058,band=.191;
  skin(8,x,x+band,start+.032,H-.028,.059,.020);
  skin(8,W-x-band,W-x,start+.032,H-.028,.058,.020);
 }
 for(const o of old.openings){
  const role=row===17?6:8,t=o.hi,b=o.lo,l=o.xl,u=o.xr;
  // Finite head/drip face above opening, faithful to the already-open geometry.
  const p=row===17?.086:.057;
  skin(role,l-p,u+p,t+.022,t+(row===17?.167:.108),row===17?.059:.036,.016);
  if(row===17){
   // Metal-free fine chamfers on the original casing, inset enough to
   // avoid colliding with its rails and dividers.
   skin(2,l+.012,l+.058,b+.043,t-.073,.019,.008,'opening-case');
   skin(2,u-.058,u-.012,b+.043,t-.073,.019,.008,'opening-case');
   skin(2,l+.079,u-.079,t-.060,t-.018,.018,.007,'opening-case');
  }else{
   skin(2,l+.016,l+.058,b+.052,t-.066,.022,.008,'opening-case');
   skin(2,u-.058,u-.016,b+.052,t-.066,.022,.008,'opening-case');
  }
 }
 // Outside these prose-controlled pads no additional role is created.
 // Pack only new finish skins by material. The complete old P/N
 // prefix remains byte-identical and each implied old role stays ordered.
 const stable=geo.groups.filter(g=>g.start<oldP.count);
 const newGroups=geo.groups.filter(g=>g.start>=oldP.count).sort((a,b)=>(a.materialIndex??0)-(b.materialIndex??0)||a.start-b.start);
 const oldCount0=oldP.count;
 const extras=[P,N,UV,C].map((a,j)=>a.slice(oldCount0*(j===2?2:3)));
 geo.clearGroups();stable.forEach(g=>geo.addGroup(g.start,g.count,g.materialIndex));
 [P,N,UV,C].forEach((a,j)=>a.length=oldCount0*(j===2?2:3));
 for(const g of newGroups){
  const start0=P.length/3,from=g.start-oldCount0;
  [P,N,UV,C].forEach((a,j)=>{const k=j===2?2:3;a.push(...extras[j].slice(from*k,(from+g.count)*k));});
  const end=geo.groups.at(-1);
  if(end&&end.materialIndex===g.materialIndex&&end.start+end.count===start0)end.count+=g.count;
  else geo.addGroup(start0,g.count,g.materialIndex);
 }
 let atlas:Atlas|undefined;
 if(withMaps)atlas=makeAtlas(look,old);
 const m=look.trim.map((x,i)=>new MeshStandardMaterial({name:surfaceNames[i],color:i===0&&atlas?0xffffff:x,roughness:[1,.96,.77,.71,.40,.91,.88,.89,.79][i],
   vertexColors:true,metalness:0,transparent:false}));
 const used:Texture[]=[];
 if(atlas){
  const {base,normal,roughAO,width,height}=atlas;
  const a=texture(base,width,height,true,look.name+' pigment');
  const n=texture(normal,width,height,false,look.name+' meter normals');
  const u=texture(roughAO,width,height,false,look.name+' local AO & roughness');
  used.push(a,n,u);
  Object.assign(m[0],{map:a,normalMap:n,roughnessMap:u,aoMap:u,aoMapIntensity:.56});
  m[0].normalScale.set(.81,.81);
 }
 geo.setAttribute('position',new Float32BufferAttribute(P,3));geo.setAttribute('normal',new Float32BufferAttribute(N,3));
 geo.setAttribute('uv',new Float32BufferAttribute(UV,2));geo.setAttribute('color',new Float32BufferAttribute(C,3));
 geo.computeBoundingBox();geo.computeBoundingSphere();
 const mesh=new Mesh(geo,m);
 mesh.name=look.name+' · detached face '+row;
 mesh.userData={...old.mesh.userData,scope:'authored material specimen; neither current nor past site finish',
  oldPhysicalApertureMetres:.22,oldSillProjectionMetres:.115,knownSourceMaterial:false,
  cataloguedOpenings:false,retainedOriginalGeometry:true};
 const group=new Group();group.name=mesh.name;group.add(mesh);
 const openings=old.openings,Wold=old.width,Hold=old.top,Bold=old.base,oldCount=oldP.count;
 old.dispose();
 let done=false;
 const dispose=()=>{
  if(done)return;done=true;group.removeFromParent();group.remove(mesh);geo.dispose();m.forEach(q=>q.dispose());used.forEach(t=>t.dispose());
 };
 return {group,mesh,atlas,look,skins,openings,width:Wold,top:Hold,base:Bold,oldCount,dispose};
}
