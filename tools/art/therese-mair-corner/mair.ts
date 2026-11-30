import {
 BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,ShapeUtils,Vector2,Vector3,
 ShaderLib, type Material,
} from 'three';

export const MAIR_PROVENANCE=Object.freeze({
 name:'Therese Mair House / Former MacLean House',
 subject:'Georgetown store-and-residence, 20 Kent Street',
 register:'https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=11204',
 provincialFile:'4310-20/TR10',
 attribution:'Culture and Heritage Division, PEI Department of Communities, Cultural Affairs and Labour',
 town:'https://www.threeriverspei.com/recreation-festivals-and-culture/arts-and-culture/museums/',
 tourism:'https://www.tourismpei.com/attractions/mair-family-museum',
 purpose:'Detached, unmeasured interpretation of the described corner exterior',
 measurement:false, installAuthority:false, referencePixels:0,
});
export const ROLES=['stoneBase','shingleField','wallReturns','architecturalTrim','cornice','woodBrackets','shopDoors',
 'houseDoor','sash','glazedPanes','bayFrame','hood','roof','brickStack'] as const;
export type Role=(typeof ROLES)[number];
type V=readonly [number,number,number];
type UV=readonly [number,number];
type Sample={p:V;uv:UV};
type Strip={p:number[];n:number[];u:number[];features:Map<string,[number,number][]>};
type Strips=Map<Role,Strip>;
type Wall={u:V;d:V;base:V;label:string};
type Opening={id:string;wall:'front'|'return';role:'commercial'|'dwelling'|'upper';
 kind:'window'|'storeDoor'|'homeDoor'|'bay';u:readonly[number,number];y:readonly[number,number];panes?:readonly [number,number]};
const W=10.8,D=10.2,FLOOR=0.0,FIRST=3.14,EAVE=6.04,RIDGE=8.63;
const Z=D/2,X=W/2;
const FRONT:Wall={u:[1,0,0],d:[0,0,1],base:[0,0,Z],label:'illustrative main face'};
const WRAP:Wall={u:[0,0,1],d:[-1,0,0],base:[-X,0,0],label:'illustrative corner return'};
const EAST:Wall={u:[0,0,-1],d:[1,0,0],base:[X,0,0],label:'blank study closure'};
const BACK:Wall={u:[-1,0,0],d:[0,0,-1],base:[0,0,-Z],label:'blank study closure'};
const asOpening=(x:Opening)=>Object.freeze({...x,u:Object.freeze([...x.u]) as Opening['u'],y:Object.freeze([...x.y]) as Opening['y'],
 ...(x.panes?{panes:Object.freeze([...x.panes]) as Opening['panes']}:{})});
const O:readonly Opening[]=Object.freeze(([
 {id:'shop-four-over-four',wall:'front',role:'commercial',kind:'window',u:[-4.96,-2.94],y:[.83,2.67],panes:[2,2]},
 {id:'shop-transom-door',wall:'front',role:'commercial',kind:'storeDoor',u:[-2.60,-1.47],y:[.16,2.70]},
 {id:'shop-three-over-three',wall:'front',role:'commercial',kind:'window',u:[-1.14,.14],y:[.92,2.63],panes:[3,1]},
 {id:'shop-corner-return-four-over-four',wall:'return',role:'commercial',kind:'window',u:[2.10,4.67],y:[.82,2.66],panes:[2,2]},
 {id:'dwelling-projecting-bay',wall:'front',role:'dwelling',kind:'bay',u:[.98,3.10],y:[.60,2.77]},
 {id:'dwelling-hooded-entry',wall:'front',role:'dwelling',kind:'homeDoor',u:[3.63,4.70],y:[.15,2.43]},
 ...([-4.19,-1.98,.70,3.76] as const).map((u,i):Opening=>({id:'upper-front-2over2-'+i,wall:'front',role:'upper',
  kind:'window',u:[u-.52,u+.52],y:[3.70,5.25],panes:[2,1]})),
 ...([.01,2.28,4.08] as const).map((u,i):Opening=>({id:'upper-return-2over2-'+i,wall:'return',role:'upper',
  kind:'window',u:[u-.50,u+.50],y:[3.70,5.25],panes:[2,1]})),
] satisfies Opening[]).map(asOpening));

export function illustratedOpenings(){return O;}
export const LOCAL_DESIGN=Object.freeze({unit:'model unit, not surveyed metre',width:W,depth:D,grade:FLOOR,firstCornice:FIRST,eave:EAVE,ridge:RIDGE,
 commercialWrap:true,roofDirection:'illustrative only',colors:'invented scale-study palette',geoTransform:null,oldTileBinding:null});

const up:V=[0,1,0],dn:V=[0,-1,0],right:V=[1,0,0],left:V=[-1,0,0],front:V=[0,0,1],back:V=[0,0,-1];
const V3=(a:V)=>new Vector3(...a);
const face=(w:Wall,u:number,y:number,d:number):V=>[
 w.base[0]+w.u[0]*u+w.d[0]*d,y,w.base[2]+w.u[2]*u+w.d[2]*d,
];
const F=(w:Wall,x:number,y:number,z:number):Sample=>({p:face(w,x,y,z),uv:[x,y]});
function mark(g:Strip,id:string,first:number,end:number){
 const current=g.features.get(id)??[];
 if(current.length&&current[current.length-1][1]===first)current[current.length-1][1]=end;
 else current.push([first,end]);
 g.features.set(id,current);
}
function strip(s:Strips,r:Role){
 let h=s.get(r);if(!h){h={p:[],n:[],u:[],features:new Map()};s.set(r,h);}return h;
}
function tri(s:Strips,r:Role,id:string,pts:[Sample,Sample,Sample],desired?:V){
 const u=V3(pts[1].p).sub(V3(pts[0].p)),v=V3(pts[2].p).sub(V3(pts[0].p)),n=u.cross(v);
 if(n.lengthSq()<1e-15)throw Error('degenerate '+id);
 if(desired&&n.dot(V3(desired))<0){[pts[1],pts[2]]=[pts[2],pts[1]];n.negate();}
 n.normalize();const a=strip(s,r),first=a.p.length/3;
 for(const p of pts){a.p.push(...p.p);a.n.push(n.x,n.y,n.z);a.u.push(...p.uv);}
 mark(a,id,first,first+3);
}
function poly(s:Strips,r:Role,id:string,p:readonly Sample[],desired?:V){
 if(p.length<3)throw Error('short outline '+id);
 for(let i=1;i<p.length-1;i++)tri(s,r,id,[p[0],p[i],p[i+1]],desired);
}
function rect(s:Strips,r:Role,id:string,w:Wall,a:number,b:number,y:number,t:number,d:number){
 if(!(b>a&&t>y))throw Error('non-positive face '+id);
 poly(s,r,id,[F(w,a,y,d),F(w,b,y,d),F(w,b,t,d),F(w,a,t,d)],w.d);
}
function prism(s:Strips,r:Role,id:string,w:Wall,l:number,h:number,b:number,t:number,d0:number,d1:number){
 if(!(h>l&&t>b&&d1>d0))throw Error('non-positive solid '+id);
 const a=[F(w,l,b,d0),F(w,h,b,d0),F(w,h,t,d0),F(w,l,t,d0)];
 const z=[F(w,l,b,d1),F(w,h,b,d1),F(w,h,t,d1),F(w,l,t,d1)];
 poly(s,r,id,a,[-w.d[0],0,-w.d[2]]);poly(s,r,id,z,w.d);
 for(let k=0;k<4;k++){
  const j=(k+1)%4,n=[dn,w.u,up,[-w.u[0],0,-w.u[2]] as V][k];
  poly(s,r,id,[a[k],a[j],z[j],z[k]],n);
 }
}
const S=(p:V,uv:UV=[p[0],p[1]]):Sample=>({p,uv});
function sheet(s:Strips,r:Role,id:string,w:Wall,u:[number,number],y:[number,number],d0:number,d1:number,floor:boolean){
 const [a,b]=u,[v,t]=y;
 poly(s,r,id,[F(w,a,v,d0),F(w,a,t,d0),F(w,a,t,d1),F(w,a,v,d1)],w.u);
 poly(s,r,id,[F(w,b,v,d1),F(w,b,t,d1),F(w,b,t,d0),F(w,b,v,d0)],[-w.u[0],0,-w.u[2]]);
 poly(s,r,id,[F(w,a,t,d0),F(w,b,t,d0),F(w,b,t,d1),F(w,a,t,d1)],dn);
 if(floor)poly(s,r,id,[F(w,a,v,d1),F(w,b,v,d1),F(w,b,v,d0),F(w,a,v,d0)],up);
}
function wallField(s:Strips,w:Wall,half:number,gaps:Opening[],id:string){
 const xs=[...new Set([-half,half,...gaps.flatMap(q=>q.u)])].sort((a,b)=>a-b);
 const ys=[...new Set([.10,EAVE,...gaps.flatMap(q=>q.y)])].sort((a,b)=>a-b);
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
  const [a,b]=[xs[i-1],xs[i]],[v,t]=[ys[j-1],ys[j]],u=(a+b)*.5,y=(v+t)*.5;
  if(gaps.some(q=>u>q.u[0]&&u<q.u[1]&&y>q.y[0]&&y<q.y[1]))continue;
  rect(s,'shingleField',id,w,a,b,v,t,0);
 }
}
function casing(s:Strips,w:Wall,id:string,a:number,b:number,y:number,t:number,finish:Role='architecturalTrim',width=.057){
 // The perimeter surrounds the real cut wall gap. Its hidden laps overlap
 // the reveal/skin in depth and the visible open pane is inset.
 prism(s,finish,id,w,a-width,a+.015,y-width,t+width,-.057,.056);
 prism(s,finish,id,w,b-.015,b+width,y-width,t+width,-.057,.056);
 prism(s,finish,id,w,a+.015,b-.015,t-.017,t+width,-.057,.056);
 prism(s,finish,id,w,a+.015,b-.015,y-width,y+.014,-.057,.056);
}
function sashes(s:Strips,w:Wall,id:string,a:number,b:number,y:number,t:number,n:number,m:number,depth=-.112){
 const jamb=.045,bar=.025,center=.060,half=(y+t)*.5;
 for(const [face,min,max] of [['lower',y+jamb,half-center*.5],['upper',half+center*.5,t-jamb]] as const){
  const name=id+'/'+face,ww=(b-a-jamb*2)/n,hh=(max-min)/m;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const x=a+jamb+i*ww,h=min+j*hh;
   rect(s,'glazedPanes',name+'/pane'+i+'-'+j,w,x+(i?bar*.5:0),x+ww-(i<n-1?bar*.5:0),
    h+(j?bar*.5:0),h+hh-(j<m-1?bar*.5:0),depth-.039);
  }
  for(let i=1;i<n;i++){const x=a+jamb+i*ww;prism(s,'sash',name+'/vertical',w,x-bar*.51,x+bar*.51,min,max,depth-.060,depth+.031);}
  for(let j=1;j<m;j++){const h=min+j*hh;prism(s,'sash',name+'/horizontal',w,a+jamb,b-jamb,h-bar*.51,h+bar*.51,depth-.061,depth+.030);}
 }
 prism(s,'sash',id+'/meeting',w,a,b,half-center*.5,half+center*.5,depth-.06,depth+.059);
 prism(s,'sash',id+'/jambLeft',w,a,a+jamb,y,t,depth-.065,depth+.041);
 prism(s,'sash',id+'/jambRight',w,b-jamb,b,y,t,depth-.065,depth+.041);
 prism(s,'sash',id+'/head',w,a+jamb,b-jamb,t-jamb,t,depth-.063,depth+.042);
 prism(s,'sash',id+'/sill',w,a+jamb,b-jamb,y,y+jamb,depth-.063,depth+.042);
}
function window(s:Strips,w:Wall,o:Opening){
 const [a,b]=o.u,[y,t]=o.y,[n,m]=o.panes!;
 sheet(s,'wallReturns',o.id+'/reveals',w,[a,b],[y,t],-.20,.005,true);
 casing(s,w,o.id+'/case',a,b,y,t);
 sashes(s,w,o.id,a+.015,b-.015,y+.012,t-.012,n,m);
 prism(s,'architecturalTrim',o.id+'/projectingSlopedSill',w,a-.105,b+.105,y-.05,y+.002,-.053,.143);
}
function door(s:Strips,w:Wall,o:Opening){
 const [a,b]=o.u,[y,t]=o.y,shop=o.kind==='storeDoor',top=shop?t-.49:t-.06;
 const role=shop?'shopDoors':'houseDoor';
 sheet(s,'wallReturns',o.id+'/reveals',w,[a,b],[y,t],-.22,.001,true);
 casing(s,w,o.id+'/standingCase',a,b,y,t,'architecturalTrim',.072);
 // Actual recessed wooden leaf behind projecting planted stiles and rails, no entry interior or signs.
 prism(s,role,o.id+'/solidLeaf',w,a+.034,b-.034,y+.04,top,-.188,-.145);
 for(const x of [a+.065,b-.134])prism(s,role,o.id+'/stile',w,x,x+.069,y+.074,top-.032,-.149,-.106);
 for(const h of [y+.08,y+.58,y+1.07,top-.12])
  if(h+.079<top)prism(s,role,o.id+'/rail',w,a+.132,b-.132,h,h+.079,-.15,-.108);
 for(const [x,y0] of [[a+.178,y+.20],[(a+b)*.5+.014,y+.19],[a+.178,y+1.23],[(a+b)*.5+.014,y+1.23]]){
  const wide=(b-a)*.5-.211,end=Math.min(top-.19,y0+.33);
  if(end>y0)prism(s,role,o.id+'/beveledPanel',w,x,x+wide,y0,end,-.149,-.123);
 }
 prism(s,'stoneBase',o.id+'/flushStudyThreshold',w,a-.031,b+.031,y-.049,y+.002,-.18,.082);
 if(shop){
  prism(s,'architecturalTrim',o.id+'/separateTransomRail',w,a+.018,b-.018,top-.018,top+.057,-.172,-.066);
  rect(s,'glazedPanes',o.id+'/transom',w,a+.072,b-.072,top+.062,t-.062,-.162);
  prism(s,'sash',o.id+'/transomMullion',w,(a+b)*.5-.017,(a+b)*.5+.017,top+.061,t-.065,-.172,-.092);
 }
}
function localSegment(a:V,b:V,label:string):Wall{
 const u=V3(b).sub(V3(a)).normalize(), d=u.clone().cross(V3(up));
 return {u:[u.x,0,u.z],d:[d.x,0,d.z],base:a,label};
}
function bay(s:Strips,w:Wall,o:Opening){
 const [a,b]=o.u,[y,t]=o.y,q=[face(w,a-.016,0,-.02),face(w,a+.35,0,.57),face(w,b-.35,0,.57),face(w,b+.016,0,-.02)];
 const collar:[number,number]=[y+.515,t-.26], skirt=y-.019;
 for(let i=1;i<q.length;i++){
  const A=V3(q[i-1]),B=V3(q[i]),length=A.distanceTo(B), plane=localSegment(q[i-1],q[i],o.id+'/'+i);
  const id=o.id+'/face'+i;
  rect(s,'shingleField',id+'/woodApron',plane,0,length,skirt,collar[0]-.002,0);
  rect(s,'shingleField',id+'/woodHead',plane,0,length,collar[1]+.002,t,0);
  const j=.051;
  rect(s,'bayFrame',id+'/leftPost',plane,0,j,collar[0]-.002,collar[1]+.002,.004);
  rect(s,'bayFrame',id+'/rightPost',plane,length-j,length,collar[0]-.002,collar[1]+.002,.004);
  sheet(s,'wallReturns',id+'/realReveal',plane,[j,length-j],collar,-.085,.004,true);
  sashes(s,plane,id+'/baySashes',j,length-j,collar[0],collar[1],i===2?2:1,1,-.073);
  // Joined canted sill and head bands over the same projecting substrate.
  prism(s,'bayFrame',id+'/sill',plane,-.012,length+.012,collar[0]-.056,collar[0]-.002,-.031,.094);
  prism(s,'bayFrame',id+'/head',plane,-.012,length+.012,t-.124,t-.036,-.027,.073);
 }
 poly(s,'bayFrame',o.id+'/closedSoffit',q.map(p=>S([p[0],skirt,p[2]])),dn);
 poly(s,'hood',o.id+'/closedTop',q.map(p=>S([p[0],t,p[2]])),up);
}
function sweep(s:Strips,r:Role,id:string,w:Wall,L:number,R:number,profile:readonly UV[],startMitre=false,endMitre=false){
 const A=profile.map(([y,d])=>F(w,L-(startMitre?d:0),y,d)),
       B=profile.map(([y,d])=>F(w,R+(endMitre?d:0),y,d));
 for(let i=0;i<profile.length;i++){
  const j=(i+1)%profile.length,dy=profile[j][0]-profile[i][0],dd=profile[j][1]-profile[i][1];
  const N:V=[w.d[0]*dy,-dd,w.d[2]*dy];
  poly(s,r,id,[A[i],B[i],B[j],A[j]],N);
 }
 const tess=ShapeUtils.triangulateShape(profile.map(([y,d])=>new Vector2(d,y)),[]);
 if(tess.length!==A.length-2)throw Error('invalid sculpted section cap '+id);
 for(const [a,b,c]of tess){
  if(!startMitre)tri(s,r,id,[A[a],A[b],A[c]],[-w.u[0],0,-w.u[2]]);
  if(!endMitre)tri(s,r,id,[B[a],B[b],B[c]],w.u);
 }
}
function bracket(s:Strips,w:Wall,id:string,x:number,t:number,depth=.31,width=.085){
 const curve:UV[]=[[t-.245,-.029],[t-.245,.041],[t-.218,.079],[t-.172,.086],[t-.112,.139],
  [t-.079,.196],[t-.064,depth*.77],[t-.034,depth],[t+.018,depth],[t+.018,-.029]];
 sweep(s,'woodBrackets',id,w,x-width/2,x+width/2,curve);
}
const railProfile=(y:number):UV[]=>[
 [y,-.04],[y,.115],[y+.029,.115],[y+.029,.163],[y+.073,.163],[y+.106,.205],
 [y+.130,.255],[y+.151,.288],[y+.203,.288],[y+.203,-.04],
];
function trim(s:Strips){
 sweep(s,'cornice','shop-wrap-miter/front',FRONT,-X,.35,railProfile(2.899),true);
 sweep(s,'cornice','shop-wrap-miter/return',WRAP,1.04,Z,railProfile(2.899),false,true);
 for(const [wall,loc]of [[FRONT,[-4.81,-2.70,-1.31,.14]],[WRAP,[1.20,3.05,4.72]]] as const)
  for(const x of loc)for(const v of [-.074,.074])bracket(s,wall,'commercial-pair/'+wall.label+'/'+x+'/'+v,x+v,2.924,.23,.065);
 const l=3.43,r=4.92;
 const hood:UV[]=[[2.550,-.035],[2.550,.17],[2.585,.18],[2.585,.44],[2.640,.47],[2.700,.415],[2.775,-.031]];
 sweep(s,'hood','residential-bracketed-canopy',FRONT,l,r,hood);
 for(const x of [3.57,4.74])bracket(s,FRONT,'dwelling-canopy-bearing/'+x,x,2.574,.40,.101);
 // Continuous rectangular bands do not assert an actual present sill material.
 for(const [w,k] of [[FRONT,X],[WRAP,Z],[EAST,Z],[BACK,X]] as const){
  sweep(s,'stoneBase','low-unmeasured-plinth/'+w.label,w,-k,k,[[.00,-.031],[.0,.019],[.08,.019],[.115,.002],[.115,-.031]]);
  sweep(s,'architecturalTrim','continuous-frieze/'+w.label,w,-k,k,[[EAVE-.207,-.030],[EAVE-.207,.08],[EAVE-.033,.08],[EAVE-.033,-.030]]);
 }
}
function roof(s:Strips){
 // Front and unobserved back gable are part of generic illustrative closure,
 // not a measured ridge axis or exact surveyed footprint.
 for(const [w,id] of [[FRONT,'front'],[BACK,'rear']]as const)
  poly(s,'shingleField','gable-'+id,[F(w,-X,EAVE,0),F(w,X,EAVE,0),F(w,0,RIDGE,0)],w.d);
 const d=.31,extend=.27, B=EAVE-.124,roofEnd=Z+d;
 for(const dir of [-1,1]){
  const X0=dir*(X+extend),xr=dir, low:V=[X0,B,roofEnd],peak:V=[0,RIDGE+.046,roofEnd];
  poly(s,'roof','pitched-georgian-slope-'+dir,[S(low,[0,0]),S([X0,B,-roofEnd],[0,2*roofEnd]),
   S([0,RIDGE+.046,-roofEnd],[Math.abs(X0),2*roofEnd]),S(peak,[Math.abs(X0),0])],[xr*.44,.9,0]);
  for(const z of [-roofEnd,roofEnd]) poly(s,'cornice','raking-fascia-'+dir+'/'+z,[
    S([X0,B-.114,z]),S([0,RIDGE-.068,z]),S([0,RIDGE+.046,z]),S([X0,B,z])
   ],[0,0,Math.sign(z)]);
  poly(s,'cornice','closed-back-of-pitched-skin-'+dir,[S([X0,B-.114,roofEnd]),
   S([X0,B-.114,-roofEnd]),S([0,RIDGE-.068,-roofEnd]),S([0,RIDGE-.068,roofEnd])],[0,-1,0]);
  poly(s,'cornice','closed-eave-thickness-'+dir,[
    S([X0,B-.114,-roofEnd]),S([X0,B-.114,roofEnd]),S([X0,B,roofEnd]),S([X0,B,-roofEnd])
  ],[dir,0,0]);
  const outer=dir===-1?WRAP:EAST;
  sweep(s,'cornice','long-eave-'+dir,outer,-Z-.31,Z+.31,railProfile(B-.156));
  for(const u of [-4.64,-3.27,-1.89,-.45,1.24,2.79,4.46])for(const z of [-.103,.103])
   bracket(s,outer,'paired-eaves/'+dir+'/'+u+'/'+z,u+z,B-.10,.242,.077);
 }
 for(const [w,id]of [[FRONT,'front'],[BACK,'rear']] as const)for(const side of [-1,1]){
  const a=side<0?-X-.25:X-.91,b=side<0?-X+.91:X+.25;
  const geo:UV[]=[[B-.277,-.04],[B-.277,.14],[B-.234,.20],[B-.195,.285],[B-.160,.285],[B-.160,-.04]];
  sweep(s,'cornice','return-eave/'+id+'/'+side,w,a,b,geo);
  for(const dx of [-.085,.085])bracket(s,w,'return-bracket/'+id+'/'+side+'/'+dx,side*(X-.46)+dx,B-.252,.213);
 }
 // Generic chimney seat crosses immediately below its current roof donor before rising.
 const c:Wall={...FRONT,base:[0,0,-1.35],label:'illustrative chimney'};
 prism(s,'brickStack','single-brick-stack',c,.51,1.183,7.93,9.22,-.323,.338);
 prism(s,'brickStack','chimney-collar',c,.449,1.247,9.16,9.25,-.388,.402);
 prism(s,'brickStack','chimney-cap',c,.437,1.259,9.254,9.314,-.398,.412);
}
const P:Readonly<Record<Role,[number,number]>>={
 stoneBase:[0x878178,.93],shingleField:[0x9d9a87,.89],wallReturns:[0x70695b,.88],architecturalTrim:[0xd1c6aa,.73],
 cornice:[0xc4b594,.78],woodBrackets:[0xac9b7d,.81],shopDoors:[0x435148,.69],houseDoor:[0x565044,.74],
 sash:[0xd2c4a5,.66],glazedPanes:[0x313e44,.36],bayFrame:[0xc8bb9f,.74],hood:[0x726c5d,.78],
 roof:[0x505259,.89],brickStack:[0x8b6150,.93],
};
const one=(a:string,b:string)=>a.indexOf(b)>=0&&a.indexOf(b)===a.lastIndexOf(b);
export function shingleSource(v:string,f:string){
 const C='#include <common>',B='#include <begin_vertex>',F='#include <color_fragment>';
 if(!one(v,C)||!one(v,B)||!one(f,C)||!one(f,F)||v.includes('mairStudyUV')||f.includes('mairStudyUV'))return;
 return {
 vertexShader:v.replace(C,C+'\nvarying vec2 mairStudyUV;').replace(B,B+'\nmairStudyUV=uv;'),
 fragmentShader:f.replace(C,C+`
 varying vec2 mairStudyUV;
 float mairHash(vec2 p){return fract(sin(dot(p,vec2(37.813,91.127)))*14527.117);}
 `).replace(F,F+`
 vec2 grid=vec2(mairStudyUV.x/0.285,mairStudyUV.y/0.158);
 vec2 footprint=max(fwidth(grid),vec2(.0001));
 float row=floor(grid.y);
 float shift=.5*mod(row,2.)+.11*(mairHash(vec2(row,4.))-.5);
 float u=grid.x+shift;
 float horizontal=(1.-smoothstep(.016,.085+.45*footprint.y,fract(grid.y)));
 float gap=min(fract(u),1.-fract(u));
 float vertical=(1.-smoothstep(.025,.085+.45*footprint.x,gap));
 float keep=(1.-smoothstep(.28,.84,max(footprint.x,footprint.y)));
 float shingle=mairHash(vec2(floor(u),row))-.5;
 float mellow=.024*sin(mairStudyUV.x*1.14+.23*sin(mairStudyUV.y*2.12));
 diffuseColor.rgb*=1.+mellow+keep*(.042*shingle-.047*horizontal-.026*vertical);
 `),
 };
}
export function createMairMaterial(r:Role,refined=true){
 const [color,roughness]=P[r],m=new MeshStandardMaterial({color,roughness,metalness:r==='glazedPanes'?.015:0});
 if(r==='glazedPanes'){m.emissive.set(0x20262a);m.emissiveIntensity=.105;}
 if(r==='shingleField'&&refined){
  m.customProgramCacheKey=()=> 'mair-shingle-enabled-detached-v1';
  m.onBeforeCompile=shader=>{
   const pair=shingleSource(shader.vertexShader,shader.fragmentShader);
   if(!pair)throw Error('unrecognized original Three material insertion points');
   Object.assign(shader,pair);
  };
 }
 m.name='Interpretive Mair palette / '+r;return m;
}
export function makeMairExterior(overrides:{refined?:boolean;materialFor?:(role:Role)=>Material|undefined}={}){
 const shelf:Strips=new Map(),s=shelf;
 wallField(s,FRONT,X,O.filter(a=>a.wall==='front'),'projected-main-wood-skin');
 wallField(s,WRAP,Z,O.filter(a=>a.wall==='return'),'projected-return-wood-skin');
 wallField(s,EAST,Z,[],'detached-blank-east-closure');wallField(s,BACK,X,[],'detached-blank-rear-closure');
 for(const o of O){const w=o.wall==='front'?FRONT:WRAP;
  if(o.kind==='window')window(s,w,o);else if(o.kind==='bay')bay(s,w,o);else door(s,w,o);}
 trim(s);roof(s);
 const own:Material[]=[],group=new Group();group.name='Detached Therese Mair House – interpretive exterior';
 group.userData={...MAIR_PROVENANCE,localOnly:true,realFootprint:false};
 for(const r of ROLES){
  const part=shelf.get(r);if(!part)throw Error('missing documented model role '+r);
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(part.p,3));
  g.setAttribute('normal',new Float32BufferAttribute(part.n,3));g.setAttribute('uv',new Float32BufferAttribute(part.u,2));
  g.computeBoundingBox();g.computeBoundingSphere();
  const external=overrides.materialFor?.(r),mat=external??createMairMaterial(r,overrides.refined!==false);
  if(!external)own.push(mat);
  const m=new Mesh(g,mat);m.name='Mair interpretation / '+r;
  m.userData={role:r,ranges:Object.fromEntries(part.features),units:'unmeasured',geometryOnly:true};
  group.add(m);
 }
 return {group,dispose:()=>{group.removeFromParent();group.children.forEach(x=>(x as Mesh).geometry.dispose());own.forEach(m=>m.dispose());}};
}
export const MAIR_SOURCE_COMPILES=!!shingleSource(ShaderLib.standard.vertexShader,ShaderLib.standard.fragmentShader);
