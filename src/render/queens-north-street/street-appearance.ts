type XY=readonly [number,number];
type Face=Readonly<{
 first:number;last:number;origin:XY;direction:XY;span:number;
 foot:XY;cap:XY;body:readonly [number,number,number];plinth:readonly [number,number,number];
 pitch:number;footFinish:XY;eaveFinish:XY;broadness:number;
 // A set of original artist-designed mouths bounded by corresponding geometry.
 mouth:readonly (readonly [number,number,number,number])[];
 family:0|1|2|3|4|5;
}>;
const scalar=(x:number)=>x.toFixed(9);
const glArray=(x:readonly number[])=>'vec'+x.length+'('+x.map(scalar).join(',')+')';
const replaceOnce=(s:string,k:string,v:string)=>s.split(k).length===2?s.replace(k,()=>v):undefined;
const finite=(q:readonly number[])=>q.every(Number.isFinite);
const supported=(face:Face,stock:number)=>Number.isSafeInteger(face.first)&&Number.isSafeInteger(face.last)&&
 face.first>=0&&face.last<=stock&&face.last-face.first===6&&face.first%3===0&&
 finite([...face.origin,...face.direction,face.span,...face.foot,...face.cap,...face.body,...face.plinth,face.pitch,...face.footFinish,...face.eaveFinish,face.broadness])&&
 Math.abs(Math.hypot(...face.direction)-1)<1e-5&&face.span>=2&&face.span<=(face.family<=3?45:64)&&face.body.every(x=>x>=.03&&x<=.8)&&
 face.pitch>.09&&face.pitch<.35&&face.footFinish[0]>0&&face.footFinish[1]>face.footFinish[0]&&
 face.eaveFinish[0]>0&&face.eaveFinish[1]>face.eaveFinish[0]&&face.broadness>=0&&face.broadness<=1&&face.cap[0]>face.foot[0]+1&&face.cap[1]>face.foot[1]+1&&face.mouth.length<=(face.family<=3?12:24)&&
 face.mouth.every(q=>finite(q)&&q[0]>=.15&&q[2]<=face.span-.15&&q[2]-q[0]>.30&&
 q[1]>=Math.max(...face.foot)+.10&&q[3]<=Math.min(...face.cap)-.10&&q[3]-q[1]>.30);

export function attachResidentialStreetLook(vertex:string,fragment:string,stock:number,faces:readonly Face[]){
 if(!Number.isSafeInteger(stock)||stock<1||stock>250000||stock%3!==0||faces.length<1||faces.length>48||!faces.every((f,i)=>
  supported(f,stock)&&(i===0||f.first>=faces[i-1].last)))return;
 const abi='varying vec3 tint,wp,normalW;varying float roof,facade;';
 const id='flat out highp int r1538Face;out highp vec2 r1538Plane;out highp vec4 r1538Value;';
 const perFace=faces.map((f,i)=>
  'if(gl_VertexID>='+f.first+'&&gl_VertexID<'+f.last+'){r1538Face='+(i+1)+
  ';r1538Plane=vec2(dot(position.xz-'+glArray(f.origin)+','+glArray(f.direction)+'),position.y);}').join('\n');
 let v=replaceOnce(vertex,abi,abi+'\nattribute vec4 r1538Look;'+id+'\n');
 if(!v)return;
 const pos='gl_Position=projectionMatrix*viewMatrix*p;';
 v=replaceOnce(v,pos,'r1538Face=0;r1538Plane=vec2(0.);r1538Value=gl_VertexID>='+stock+'?r1538Look:vec4(0.);\n'+perFace+'\n'+pos);
 let f=replaceOnce(fragment,abi,abi+'\n'+id.replaceAll('out highp','in highp')+'\n');
 if(!v||!f)return;
 const styles=faces.map((q,i)=>{
  const hole=q.mouth.map(h=>'edge=min(r1538Plane-'+glArray([h[0],h[1]])+','+glArray([h[2],h[3]])+'-r1538Plane);\n'+
   'opening=opening||all(greaterThan(edge,guard));\n'+
   'rimShade=max(rimShade,smoothstep(-aa.x,aa.x,edge.x)*smoothstep(-aa.y,aa.y,edge.y));').join('\n');
  return (i?'else ':'')+'if(r1538Face=='+(i+1)+'){span='+scalar(q.span)+';\n'+
   'float t=clamp(r1538Plane.x/span,0.,1.);foot=mix('+q.foot.map(scalar).join(',')+',t);cap=mix('+q.cap.map(scalar).join(',')+',t);\n'+
   'field='+glArray(q.body)+';stone='+glArray(q.plinth)+';pitch='+scalar(q.pitch)+';lower='+glArray(q.footFinish)+
   ';upper='+glArray(q.eaveFinish)+';sampleWidth='+scalar(q.broadness)+';family='+q.family+'.;\n'+hole+'\n}';
 }).join('\n');
 const custom=`
  vec2 aa=clamp(fwidth(r1538Plane)*.38,vec2(.025),vec2(.61));
  if(r1538Face>0&&dot(normalW,cameraPosition-wp)>0.){
   float span=0.,foot=0.,cap=0.,family=0.,rimShade=0.,pitch=.18,sampleWidth=.6;
   vec2 edge,lower=vec2(.54,.81),upper=vec2(.22,.73),guard=clamp(aa*.68,vec2(.008),vec2(.095));
   bool opening=false;vec3 field=tint,stone=tint;
   ${styles}
   if(opening)discard;
   float elevation=r1538Plane.y-foot,overhang=cap-r1538Plane.y;
   float base=1.-smoothstep(lower.x-aa.y,lower.y+aa.y,elevation);
   float dripping=1.-smoothstep(upper.x,upper.y+aa.y,overhang);
   float wallgrain=1.-smoothstep(.05,.32,aa.y);
   float laps=band(elevation/pitch,.055,.151)*wallgrain;
   float weather=.978+.018*sin(wp.x*.41+wp.z*.099)+.025*sin(wp.x*.23-wp.z*.18+elevation*.65);
   vec3 masonry=mix(field*.68,stone,.80);
   c=mix(field,masonry,base) * mix(1.,weather,.48+.52*sampleWidth) * (1.-.12*dripping-.12*laps-.18*rimShade);
  }
  if(r1538Value.x>0.5){
   vec2 pane=clamp(uv2d,0.,1.);
   if(r1538Value.x<2.5)c=tint*(r1538Value.x>1.5?.85:.64);
   else {
    vec2 pix=clamp(fwidth(pane)*.38,vec2(.005),vec2(.11));
    vec2 brd=min(pane,1.-pane);
    float border=1.-smoothstep(.018-pix.x,.049+pix.x,brd.x)*smoothstep(.036-pix.y,.075+pix.y,brd.y);
    float muntin=r1538Value.z<0.?0.:1.-smoothstep(.013,.023+pix.x,abs(pane.x-r1538Value.z));
    vec3 R=reflect(-normalize(cameraPosition-wp),n);
    vec3 glass=tint*(.81+.19*smoothstep(.11,.97,pane.y))+
      mix(vec3(.011,.016,.015),vec3(.062,.080,.090),smoothstep(-.33,.66,R.y))*.61;
    c=mix(glass,mix(vec3(.146,.137,.119),vec3(.241,.238,.207),r1538Value.y/3.),max(border,muntin)*.65);
   }
  }
 `;
 f=replaceOnce(f,' c*=.61+.51*k;',custom+'\n c*=.61+.51*k;');
 return f?{vertex:v,fragment:f}:undefined;
}
