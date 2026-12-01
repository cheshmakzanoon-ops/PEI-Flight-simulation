type UV=readonly [number,number];
type RGB=readonly [number,number,number];
type Quad=readonly [number,number,number,number];
type Mouth=Readonly<{box:Quad;depth:number;mullion:number}>;
type Face=Readonly<{row:UV;origin:UV;axis:UV;width:number;foot:UV;cap:UV;finish:readonly [RGB,RGB,RGB];lap:number;
 mouths:readonly Mouth[];family:0|1|2}>;
const digits=(a:number)=>a.toFixed(9);
const vec=(x:readonly number[])=>'vec'+x.length+'('+x.map(digits).join(',')+')';
const once=(s:string,p:string,v:string)=>s.split(p).length===2?s.replace(p,()=>v):undefined;
const finite=(x:readonly number[])=>x.every(Number.isFinite);
const range=(x:UV,n:number)=>x.every(Number.isSafeInteger)&&x[0]>=0&&x[1]<=n&&x[1]-x[0]===6&&x[0]%3===0;
export function composeWestSiding(v:string,f:string,faces:readonly Face[],oldRows:number){
 const blocked=[[3525,3531],[6957,7005]];
 const invalidMouth=(q:Mouth,a:Face,i:number)=>!finite([...q.box,q.depth,q.mullion])||q.depth<.18||q.depth>.31||
  (q.mullion!==-1&&(q.mullion<.30||q.mullion>.70))||q.box[2]-q.box[0]<1.35||q.box[3]-q.box[1]<1.25||
  q.box[0]<.63||q.box[2]>a.width-.67||q.box[1]<Math.max(...a.foot)+1.45||q.box[3]>Math.min(...a.cap)-.64||
  a.mouths.slice(0,i).some(({box:b})=>b[0]<q.box[2]+.25&&b[2]>q.box[0]-.25&&b[1]<q.box[3]+.25&&b[3]>q.box[1]-.25);
 if(oldRows!==34251||!faces.length||faces.length>7||faces.some((a,i)=>
   !range(a.row,oldRows)||blocked.some(([lo,hi])=>a.row[0]<hi&&a.row[1]>lo)||
   i>0&&a.row[0]<faces[i-1].row[1]||a.width<=4||a.width>33||
   Math.abs(Math.hypot(...a.axis)-1)>1e-5||!finite([...a.origin,...a.axis,a.width,...a.foot,...a.cap,a.lap,...a.finish.flat()])||
   ![0,1,2].includes(a.family)||a.finish.flat().some(x=>x<0||x>1)||Math.min(...a.cap)-Math.max(...a.foot)<3||
   a.lap<.14||a.lap>.24||a.mouths.length>8||a.mouths.some((q,i)=>invalidMouth(q,a,i))))return;
 const seam='varying vec3 tint,wp,normalW;varying float roof,facade;',landing='gl_Position=projectionMatrix*viewMatrix*p;';
 const bank='swSiding',vary='flat out int swWall;out highp vec2 swPosition;out highp vec4 swJoinery;';
 const vert1=once(v,seam,seam+'\nattribute vec4 '+bank+';'+vary);
 if(!vert1)return;
 const setup=faces.map((a,k)=>
  'if(gl_VertexID>='+a.row[0]+'&&gl_VertexID<'+a.row[1]+'){swWall='+(k+1)+
  ';swPosition=vec2(dot(position.xz-'+vec(a.origin)+','+vec(a.axis)+'),position.y);}'
 ).join('\n');
 const vert=once(vert1,landing,'swWall=0;swPosition=vec2(0.);swJoinery=gl_VertexID>='+oldRows+'?'+bank+':vec4(0.);\n'+setup+'\n'+landing);
 const f1=once(f,seam,seam+'\n'+vary.replaceAll('out ','in '));if(!vert||!f1)return;
 const branches=faces.map((a,k)=>{
  const leftToRight=[...a.mouths].sort((x,y)=>x.box[0]-y.box[0]);
  const piers=a.family===1?leftToRight.flatMap((q,i)=>i>0&&q.box[0]-leftToRight[i-1].box[2]>=1.24?
   [.50*(q.box[0]+leftToRight[i-1].box[2])]:[]):[];
  const inner=a.mouths.map(({box:q})=>'gap=min(swPosition-'+vec(q.slice(0,2))+','+vec(q.slice(2))+'-swPosition);\n'+
    'hole=hole||all(greaterThan(gap,guard));\n'+
    'edge=max(edge,smoothstep(-blur.x,blur.x,gap.x)*smoothstep(-blur.y,blur.y,gap.y));').join('\n');
  const joints=piers.map((x,i)=>'pierDist=abs(swPosition.x-'+digits(x)+');\n'+
   'pilaster=max(pilaster,1.-smoothstep(.17-blur.x,.33+blur.x,pierDist));\n'+
   'pierEdge=max(pierEdge,1.-smoothstep(.027,.20+blur.x,abs(pierDist-.36)));\n'+
   'bayShift+='+digits(i%2?.025:-.021)+'*smoothstep(-blur.x,blur.x,swPosition.x-'+digits(x)+');').join('\n');
  return (k?'else ':'')+'if(swWall=='+(k+1)+'){u=clamp(swPosition.x/'+digits(a.width)+',0.,1.);\n'+
   'foot=mix('+a.foot.map(digits).join(',')+',u);cap=mix('+a.cap.map(digits).join(',')+',u);\n'+
   'b='+vec(a.finish[0])+';plinth='+vec(a.finish[1])+';pitch='+digits(a.lap)+';famil='+a.family+'.;\n'+inner+'\n'+joints+'\n}';
 }).join('\n');
 const body=`
 vec2 blur=clamp(fwidth(swPosition)*.48,vec2(.023),vec2(.38));
 if(swWall>0&&dot(normalW,cameraPosition-wp)>0.){
  float foot=0.,cap=0.,u=0.,pitch=.18,famil=0.,edge=0.;
  float pilaster=0.,pierEdge=0.,pierDist=0.,bayShift=0.;
  vec3 b=tint,plinth=tint;vec2 gap,guard=clamp(blur*.66,vec2(.010),vec2(.111));
  bool hole=false;
  ${branches}
  if(hole)discard;
  float y=swPosition.y-foot,fall=cap-swPosition.y;
  float eave=1.-smoothstep(.13,.73+blur.y,fall);
  float base=1.-smoothstep(.69-blur.y,1.19+blur.y,y);
  float variety=.978+.045*sin(wp.x*.17+wp.z*.10+y*.21)+.021*sin(wp.x*.60-wp.z*.43+y*.47);
  float siding=band(y/pitch,.045,.138)*(1.-smoothstep(.045,.27,blur.y));
  c=mix(b,plinth,base*.91)*variety*(1.-.123*eave-.13*edge-(famil==1.?.031:.102)*siding);
  if(famil==1.){
   float railMid=1.16;float rail=1.-smoothstep(.11-blur.y,.27+blur.y,abs(fall-railMid));
   float railShadow=1.-smoothstep(.039,.19+blur.y,abs(fall-(railMid+.28)));
   float tall=1.-smoothstep(.78,1.10,blur.y);
   float mortar=band((y+.17)/.43,.031,.118)*(1.-smoothstep(.080,.24,blur.y));
   float stack=band((swPosition.x+.39*mod(floor((y+.17)/.43),2.))/.79,.006,.04)*(1.-smoothstep(.080,.28,blur.x));
   float rain=.5+.5*sin(swPosition.x*2.4+.6*sin(swPosition.x*.51));
   c*=1.+bayShift+.090*pilaster-.064*pierEdge+.093*rail*tall-.082*railShadow*tall
    -.044*max(mortar,stack)-.046*rain*exp(-fall*.51);
  }
 }
 if(swJoinery.x>.5){
  if(swJoinery.x<2.5)c=tint*(.71+.13*k);
  else {
   vec2 q=clamp(uv2d,0.,1.),delta=clamp(fwidth(q)*.4,vec2(.008),vec2(.12)),rim=min(q,1.-q);
   float sash=1.-smoothstep(.022-delta.x,.048+delta.x,rim.x)*smoothstep(.042-delta.y,.091+delta.y,rim.y);
   float bar=swJoinery.z<0.?0.:1.-smoothstep(.014,.040+delta.x,abs(q.x-swJoinery.z));
   vec3 sight=normalize(cameraPosition-wp),R=reflect(-sight,n);
   vec2 skyUV=vec2(1.012+atan(R.z,R.x)*.159154943,.5+asin(clamp(R.y,.015,1.))*.3183099);
   vec3 trueSky=textureLod(townWallSky,skyUV,3.).rgb;
   float fresnel=pow(1.-clamp(dot(n,sight),0.,1.),3.);
   vec3 glass=tint*(.70+.25*smoothstep(.12,.9,q.y))+
    (.025+.174*fresnel)*trueSky*mix(.28,1.,smoothstep(-.11,.43,R.y));
   c=mix(glass,vec3(.145,.156,.147),.69*max(sash,bar));
  }
 }
 `;
 const frag=once(f1,' c*=.61+.51*k;',body+'\n c*=.61+.51*k;');
 return frag?{vertex:vert,fragment:frag}:undefined;
}
