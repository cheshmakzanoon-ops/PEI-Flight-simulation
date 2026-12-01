/**
 * Original illustrative Souris waterfront district architecture.
 * Local metres; all stock outline/rim/roof positions remain immutable.
 * Caller must independently establish any original tile/GPU/runtime authority.
 */
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial, Scene, ShapeUtils, Vector2, Vector3 } from 'three';
type Pt=[number,number,number];
type UV=[number,number];
type Tri={p:[Pt,Pt,Pt];n:Pt;c:Pt;uv:[UV,UV,UV];owner:number;start:number;role:string;wall?:number;rough?:number};

export const chosen=[1,75,169,180,183] as const;
export const families={
 1:{name:'light mushroom boarding', wall:0xb7ae9c,roof:0x686259,trim:0xcec1ab,plinth:0x857d71,glass:0x505b5d, lap:.185, texture:'low hipless stock plane / muted sealed roof'},
 75:{name:'aged warm masonry and aggregate cap',wall:0xa39a84,roof:0x635e53,trim:0xb0aa9d,plinth:0x79776e,glass:0x4d5859,lap:.218,texture:'illustrative aggregate-sealed flat cap'},
 169:{name:'ochre/brown boarding, charcoal standing joint suggestion',wall:0x9d8271,roof:0x40484a,trim:0xbdb0a0,plinth:0x786f66,glass:0x4b5a60,lap:.168,texture:'dark weathered sloped sheets'},
 180:{name:'warm shell, less-uniform brown roof',wall:0xb7ac9a,roof:0x706052,trim:0xc3b59e,plinth:0x81756c,glass:0x4c595b,lap:.184,texture:'brown aged sloped tiles'},
 183:{name:'greyed spruce green boarding',wall:0x8e9b91,roof:0x626b60,trim:0xb8b9a7,plinth:0x777e70,glass:0x485557,lap:.174,texture:'grain-muted sloped sheets'}
} as const;
type Row=typeof chosen[number];
type Profile=typeof families[Row];
type Motif=[at:number,width:number,y0:number,y1:number,type:'sash'|'paired'|'entrance'];
type Chart={a:Pt;b:Pt;top1:Pt;top2:Pt;u:Pt;n:Pt;L:number;source:[Tri,Tri];side:number;grade:number[]};
type Shell={ordinal:Row;tri:Tri[];outline:number[][];grade:(x:number,z:number)=>number};
export type Model={rows:{ordinal:Row;walls:WallRecord[];counts:Record<string,number>}[];tri:Tri[]};
type WallRecord={side:number;start:number;length:number;insideNormal:Pt;grade:[number,number];holes:Opening[];outer:UV[]};
type Opening={a:number;b:number;y:number;t:number;inset:number;kind:Motif[4];area:number;minGradeClearance:number};

const tuple=(v:Vector3):Pt=>v.toArray() as Pt;
const rgb=(c:number):Pt=>new Color(c).toArray() as Pt;
const same=(x:Pt,y:Pt)=>x.every((v,k)=>v===y[k]);
const det=(a:UV,b:UV,c:UV)=>((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]));
const bands:Record<Row,Record<number,Motif[]>>={
 1:{
 2:[[.27,1.25,.96,2.43,'sash'],[.70,2.35,1.10,2.48,'paired']],
 3:[[.23,1.52,.85,2.35,'sash'],[.66,2.68,.96,2.41,'paired']],
 4:[[.35,2.16,.92,2.37,'paired'],[.75,1.07,.17,2.42,'entrance']],
 7:[[.22,2.15,.95,2.47,'paired'],[.52,1.22,1.01,2.53,'sash'],[.82,1.22,.91,2.43,'sash']]
 },
 75:{
 5:[[.135,4.05,.89,2.75,'paired'],[.275,4.24,.88,2.73,'paired'],[.47,2.15,.18,2.83,'entrance'],[.64,2.65,1.17,2.68,'sash'],[.828,4.28,.91,2.76,'paired'],[.167,4.51,3.84,5.62,'paired'],[.416,1.93,3.97,5.57,'sash'],[.786,4.77,4.04,5.69,'paired']],
 7:[[.20,2.64,1.1,2.66,'paired'],[.51,1.20,1.16,2.64,'sash'],[.788,2.55,1.04,2.66,'paired'],[.20,2.64,4.18,5.82,'paired'],[.795,2.49,4.31,5.86,'paired']],
 8:[[.31,1.60,1.16,2.59,'sash'],[.74,2.1,1.16,2.59,'paired'],[.55,2.32,4.2,5.84,'paired']],
 9:[[.29,2.16,1.1,2.63,'paired'],[.71,2.5,4.18,5.7,'paired']],
 10:[[.28,2.07,1.1,2.58,'paired'],[.61,2.07,1.10,2.58,'paired'],[.45,2.7,4.13,5.77,'paired']],
 12:[[.132,3.76,.92,2.80,'paired'],[.269,3.74,.92,2.80,'paired'],[.482,2.14,.19,2.83,'entrance'],[.65,1.33,1.18,2.71,'sash'],[.81,2.19,.98,2.69,'paired'],[.919,1.65,.98,2.69,'sash'],[.133,3.91,4.11,5.91,'paired'],[.281,3.93,4.11,5.91,'paired'],[.545,3.58,4.12,5.83,'paired'],[.827,3.32,4.19,5.80,'paired']],
 13:[[.21,2.4,1.16,2.65,'paired'],[.61,1.67,1.12,2.65,'sash'],[.78,1.14,1.12,2.65,'sash'],[.46,2.61,4.18,5.73,'paired']],
 },
 169:{
 1:[[.32,1.34,1.03,2.64,'sash'],[.75,1.72,.98,2.63,'sash']],
 2:[[.18,1.13,.17,2.37,'entrance'],[.49,2.62,.86,2.72,'sash'],[.79,2.63,.90,2.73,'sash']],
 3:[[.24,1.13,.99,2.41,'sash'],[.63,2.66,.90,2.66,'sash']]
 },
 180:{
 0:[[.20,2.41,.89,2.56,'paired'],[.44,1.2,.2,2.49,'entrance'],[.70,1.42,.92,2.6,'sash'],[.86,1.36,.94,2.60,'sash']],
 1:[[.285,1.54,.99,2.52,'sash'],[.66,2.37,.97,2.48,'paired']],
 2:[[.24,2.42,.98,2.44,'paired'],[.70,2.1,1.02,2.54,'paired']],
 },
 183:{
 0:[[.18,1.26,.93,2.69,'sash'],[.49,3.41,.88,2.78,'paired'],[.82,1.14,.20,2.56,'entrance']],
 1:[[.31,2.85,.98,2.63,'paired'],[.77,1.36,1.08,2.61,'sash']],
 2:[[.25,2.38,1.06,2.64,'paired'],[.68,2.15,1.02,2.59,'paired']],
 }
};
const enabled=new Set(chosen);
function chart(a:Tri,b:Tri,side:number, g:Shell['grade']):Chart{
 if(a.role!=='stockWall'||b.role!=='stockWall'||!same(a.p[0],b.p[0])||!same(a.p[2],b.p[1])||a.owner!==b.owner||
   a.p[0][0]!==a.p[1][0]||a.p[0][2]!==a.p[1][2]||a.p[2][0]!==b.p[2][0]||a.p[2][2]!==b.p[2][2]) throw Error('wall is not the exact stock quad');
 const [a0,a1,b1]=a.p,b0=b.p[2],d=new Vector3(b0[0]-a0[0],0,b0[2]-a0[2]),L=d.length(),u=tuple(d.normalize());
 const n:Pt=[-u[2],0,u[0]];
 if(!(L>.55&&a1[1]>a0[1]&&b1[1]>b0[1]&&Math.abs(n[0]*a.n[0]+n[2]*a.n[2])>.9999))throw Error('unexpected stock wall endpoints');
 return {a:a0,b:b0,top1:a1,top2:b1,u,n,L,source:[a,b],side,grade:[g(a0[0],a0[2]),g(b0[0],b0[2])]};
}
const at=(w:Chart,u:number,y:number,d=0):Pt=>!d&&u===0?[w.a[0],y,w.a[2]]:!d&&u===w.L?[w.b[0],y,w.b[2]]:
 [w.a[0]+w.u[0]*u+w.n[0]*d,y,w.a[2]+w.u[2]*u+w.n[2]*d];
const gradeAt=(w:Chart,u:number)=>w.grade[0]+(w.grade[1]-w.grade[0])*u/w.L;
const cop=(a:Pt,b:Pt,c:Pt)=>tuple(new Vector3().subVectors(new Vector3(...b),new Vector3(...a)).cross(new Vector3().subVectors(new Vector3(...c),new Vector3(...a))).normalize());
const mixColor=(a:Pt,b:Pt,t:number):Pt=>a.map((v,i)=>v+(b[i]-v)*t) as Pt;
const pointIn=(p:Pt,r:number[][])=>{
 let inside=false;
 for(let i=0,j=r.length-1;i<r.length;j=i++){
  const [x,z]=r[i],[a,b]=r[j];
  if((z>p[2])!==(b>p[2])&&p[0]<(a-x)*(p[2]-z)/(b-z)+x)inside=!inside;
 }
 return inside;
};
const segmentsIntersect=(a:UV,b:UV,c:UV,d:UV)=>det(a,b,c)*det(a,b,d)<-1e-11&&det(c,d,a)*det(c,d,b)<-1e-11;
function interiorSide(w:Chart,outline:number[][], depth:number,a:number,b:number){
 const x=at(w,a,0,depth),y=at(w,b,0,depth),aa:UV=[x[0],x[2]],bb:UV=[y[0],y[2]];
 if(!pointIn(x,outline)||!pointIn(y,outline)||!pointIn(at(w,(a+b)/2,0,depth),outline))return false;
 return outline.every((p,i)=>!segmentsIntersect(aa,bb,p as UV,outline[(i+1)%outline.length] as UV));
}
function wallPlan(s:Shell,w:Chart,desired:Motif[]){
 const m=new Vector3(...w.n).dot(new Vector3(...w.source[0].n));
 if(m>0)w.n=tuple(new Vector3(...w.n).negate());
 const center=at(w,w.L/2,0,.045);
 if(!pointIn(center,s.outline)){
  w.n=tuple(new Vector3(...w.n).negate());
  if(!pointIn(at(w,w.L/2,0,.045),s.outline))throw Error('no verified building interior');
 }
 const art:Opening[]=[];
 const top=(u:number)=>w.top1[1]+(w.top2[1]-w.top1[1])*u/w.L;
 const foot=(u:number)=>w.a[1]+(w.b[1]-w.a[1])*u/w.L;
 for(const [at,width,y0,y1,kind] of desired){
  const c=at*w.L,a=c-width/2,b=c+width/2,inset=s.ordinal===75?.30:kind==='entrance'?.244:.224;
  if(a<.65||w.L-b<.66||!interiorSide(w,s.outline,inset,a,b))throw Error(`opening does not fit inside owner ${s.ordinal}/${w.side}`);
  const g=Math.max(...Array.from({length:9},(_,j)=>{
   const u=a+(b-a)*j/8;
   return s.grade(w.a[0]+w.u[0]*u,w.a[2]+w.u[2]*u);
  }));
  const y=g+y0,t=Math.min(g+y1,top(a)-.35,top(b)-.35);
  if(y<foot(a)+.55||y<foot(b)+.55||t-y<1.25||
   art.some(q=>Math.max(q.a-.28,a)<Math.min(q.b+.28,b)&&Math.max(q.y-.24,y)<Math.min(q.t+.24,t))) throw Error(`opening overlap or insufficient headroom ${s.ordinal}/${w.side}, ${[a,b,y,t,foot(a),foot(b),g]}`);
  art.push({a,b,y,t,inset,kind,area:width*(t-y),minGradeClearance:y-g});
 }
 return art;
}
function pointUV(w:Chart,a:UV,depth:number){return at(w,a[0],a[1],depth);}
function translate(o:Tri,role:string,p?:Pt,n?:Pt):Tri{
 return {...o,role,c:p??o.c,n:n??o.n};
}
function emitShell(s:Shell){
 if(!enabled.has(s.ordinal))throw Error('unregistered row');
 const f:Profile=families[s.ordinal],tri:Tri[]=[],walls:WallRecord[]=[];
 let wallRun=s.outline.length*2;
 if(s.tri.length<wallRun||s.tri.slice(0,wallRun).some(q=>q.role!=='stockWall'))throw Error('signed original wall zipper changed');
 for(let i=0;i<s.outline.length;i++){
  const w=chart(s.tri[i*2],s.tri[i*2+1],i,s.grade);
  const ours=wallPlan(s,w,bands[s.ordinal][i]??[]), stock=w.source[0];
  const body=rgb(f.wall),frame=rgb(f.trim),glass=rgb(f.glass),sill=rgb(f.plinth);
  const A:UV=[0,w.a[1]],B:UV=[0,w.top1[1]],C:UV=[w.L,w.top2[1]],D:UV=[w.L,w.b[1]],out=[A,B,C,D];
  const hole=(a:number,b:number,y:number,t:number):UV[]=>[[a,y],[a,t],[b,t],[b,y]];
  const add=(uv:[UV,UV,UV],d:[number,number,number],role:string,c:Pt)=>{
   const p=uv.map((x,k)=>pointUV(w,x,d[k])) as Tri['p'];
   const u=uv.map(([x,y])=>[x,y-gradeAt(w,x)] as UV) as Tri['uv'];
   tri.push({...stock,wall:i,role,p,n:cop(...p),c,uv:u});
  };
  const quad=(a:UV,b:UV,c:UV,d:UV,dp:[number,number,number,number],role:string,color:Pt)=>{
   add([a,b,c],[dp[0],dp[1],dp[2]],role,color);add([a,c,d],[dp[0],dp[2],dp[3]],role,color);
  };
  const rim=(outside:UV[],inside:UV[],d1:number,d2:number,role:string,color:Pt)=>{
   for(let k=0;k<4;k++){
    const j=(k+1)%4,s=k===0||k===2?.06:k===1?.13:-.028;
    quad(outside[k],outside[j],inside[j],inside[k],[d1,d1,d2,d2],role,color.map(v=>v*(1-s)) as Pt);
   }
  };
  if(ours.length){
   const holes=ours.map(q=>hole(q.a,q.b,q.y,q.t).reverse()),coords=[out,...holes].flat();
   const face=ShapeUtils.triangulateShape(out.map(([x,y])=>new Vector2(x,y)),holes.map(c=>c.map(([x,y])=>new Vector2(x,y))));
   let filled=0;
   for(const [a,b,c] of face){
    const sign=det(coords[a],coords[b],coords[c]);
    if(Math.abs(sign)<=1e-9)throw Error('degenerate outer section');
    filled+=Math.abs(sign)/2;
    add((sign<0?[coords[a],coords[b],coords[c]]:[coords[a],coords[c],coords[b]]) as [UV,UV,UV],[0,0,0],'body',body);
   }
   const area=w.L*((B[1]-A[1])+(C[1]-D[1]))/2;
   if(Math.abs(filled-(area-ours.reduce((a,b)=>a+b.area,0)))>1e-6)throw Error('wall outside air leak or uncut hole');
  }else{
   for(const x of w.source)tri.push({...translate(x,'body',body),wall:i,uv:x.p.map((p,k)=>{
    const u=k===0&&same(p,w.a)?0: (p[0]-w.a[0])*w.u[0]+(p[2]-w.a[2])*w.u[2];
    return [u,p[1]-gradeAt(w,u)] as UV;
   }) as Tri['uv']});
  }
  for(let k=0;k<ours.length;k++){
   const o=ours[k],center=(o.a+o.b)/2,d=o.inset;
   const original=hole(o.a,o.b,o.y,o.t);
   const revealWidth=s.ordinal===75?.082:.073;
   const inside=hole(o.a+revealWidth,o.b-revealWidth,o.y+.051,o.t-.067);
   const inside2=hole(o.a+revealWidth+.067,o.b-revealWidth-.067,o.y+.128,o.t-.129);
   rim(original,inside,0,.075,'reveal',mixColor(body,frame,.27));
   const [A2,B2,C2,D2]=inside2, l=A2[0],r=D2[0],h=A2[1],top=B2[1];
   const glassCol=mixColor(glass,[.105,.133,.139],((s.ordinal*29+i*17+k*13)%19)/36);
   const crossBar=h+(top-h)*(.48+(k%3)*.019),mw=o.kind==='paired'?.096:0;
   const X=mw?[l,center-mw*.5,center+mw*.5,r]:[l,r];
   const yEntry=h+(top-h)*.68;
   const Y=o.kind==='entrance'?[h,yEntry,yEntry+.09,top]:[h,crossBar-.023,crossBar+.025,top];
   const breaks=[
    Y.slice(1,-1).map(y=>[l,y] as UV),
    X.slice(1,-1).map(x=>[x,top] as UV),
    Y.slice(1,-1).reverse().map(y=>[r,y] as UV),
    X.slice(1,-1).reverse().map(x=>[x,h] as UV),
   ];
   // Split the interior trim exactly where back panels meet it; never leave
   // coplanar trim, T-junctions at mullions or disconnected window backs.
   for(let k=0;k<4;k++){
    const j=(k+1)%4;
    const v=[inside[k],inside[j],inside2[j],...breaks[k].slice().reverse(),inside2[k]];
    const dark=k===0||k===2?.06:k===1?.13:-.028;
    const color=frame.map(x=>x*(1-dark)) as Pt;
    for(let f=1;f<v.length-1;f++)add([v[0],v[f],v[f+1]],[.075,f===1?.075:d,d],'joinery',color);
   }
   for(let c=0;c<X.length-1;c++)for(let j=0;j<Y.length-1;j++){
    const role=o.kind==='entrance'&&j===0?'door':j===1||mw&&c===1?'joinery':'glass';
    const finish=role==='door'?mixColor(body,glass,.57):role==='joinery'?mixColor(frame,sill,.17):
      j===0?glassCol:mixColor(glassCol,frame,.062);
    const b=hole(X[c],X[c+1],Y[j],Y[j+1]);
    quad(b[0],b[1],b[2],b[3],[d,d,d,d],role,finish);
   }
  }
  walls.push({side:i,start:stock.start,length:w.L,insideNormal:w.n,grade:w.grade as [number,number],holes:ours,outer:out});
 }
 for(const f0 of s.tri.slice(wallRun)){
  const role=f0.role==='stockRoof'?'roof':'gable';
  tri.push(translate(f0,role,rgb(role==='roof'?f.roof:f.wall)));
 }
 const counts:Record<string,number>={};
 for(const t of tri)counts[t.role]=(counts[t.role]??0)+1;
 return {ordinal:s.ordinal,walls,counts,tri};
}
export function drawBlock(shells:Shell[]):Model{
 if(shells.length!==chosen.length||chosen.some((x,i)=>x!==shells[i].ordinal))throw Error('cohort changed');
 const parts=shells.map(emitShell);
 return {rows:parts.map(({tri:_,...t})=>t),tri:parts.flatMap(p=>p.tri)};
}

export const materials={
 body:{roughness:.82},gable:{roughness:.85},roof:{roughness:.89},glass:{roughness:.31},door:{roughness:.74},reveal:{roughness:.72},joinery:{roughness:.58}
} as const;
/** A static glTF material preview: the optional procedural finish is evaluated in the scale plate separately. */
export function makeScene(name:string,tri:Tri[],origin:Pt){
 const scene=new Scene();scene.name=name;
 const by=new Map<string,Tri[]>();
 for(const t of tri){const c=by.get(t.role)??[];c.push(t);by.set(t.role,c);}
 for(const [role,t] of by){
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(t.flatMap(x=>x.p.flatMap(y=>y.map((v,j)=>v-origin[j]))),3));
  g.setAttribute('normal',new Float32BufferAttribute(t.flatMap(x=>x.p.flatMap(()=>x.n)),3));
  g.setAttribute('color',new Float32BufferAttribute(t.flatMap(x=>x.p.flatMap(()=>x.c)),3));
  g.setAttribute('uv',new Float32BufferAttribute(t.flatMap(x=>x.uv.flat()),2));
  g.computeBoundingBox();
  const roughness=materials[role as keyof typeof materials]?.roughness??.82;
  const m=new MeshStandardMaterial({name:role+' | original artist material',vertexColors:true,roughness,metalness:0,side:DoubleSide});
  const mesh=new Mesh(g,m);mesh.name='Souris block / '+role;scene.add(mesh);
 }
 scene.userData={origin,provenance:'Lawful AEB model footprints unchanged; no photographs or as-built claim. Detached static art, not simulated appearance.'};
 return scene;
}
