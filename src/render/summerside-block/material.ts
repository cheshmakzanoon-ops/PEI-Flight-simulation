import {finishFaces148,finishInner148,seatFaces148,type Face148} from './finish148.ts';
import {materialLook} from './look.ts';
export type Panel=Readonly<{id:number;style:0|1|2|3;width:number;origin:readonly number[];axis:readonly number[];
 foot:readonly number[];cap:readonly number[];opening:readonly Readonly<{l:number;b:number;r:number;t:number}>[]}>;
const f=(x:number)=>x.toFixed(9);
const vec=(a:readonly number[])=>'vec'+a.length+'('+a.map(f).join(',')+')';
const each=(a:string,k:string,v:string)=>a.split(k).length===2?a.replace(k,()=>v):undefined;
export function authorBlock(vertex:string,fragment:string,w:readonly Panel[],rosterMax:number,more?:readonly Face148[]){
 if(w.length!==12||rosterMax!==69906)return;
 const common='varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
 const q=each(vertex,common,common+'\nattribute vec4 sbLook;flat out highp int sbSide;flat out highp int sbBack;out highp vec2 sbXY;out highp vec4 sbData;');
 const pos='gl_Position=projectionMatrix*viewMatrix*p;';
 const match=w.map((s,i)=>'if(gl_VertexID>='+s.id+'&&gl_VertexID<'+(s.id+6)+'){sbSide='+(i+1)+
  ';sbXY=vec2(dot(position.xz-'+vec(s.origin)+','+vec(s.axis)+'),position.y);}').join('\n');
 const extraMatch=more?seatFaces148(more,w.length)+'\n':'';
 const extraFinish=more?finishFaces148(more,w.length):'';
 const v=q&&each(q,pos,
  'sbSide=0;sbBack=gl_VertexID>='+rosterMax+'?1:0;sbXY=vec2(0.);sbData=sbBack==1?sbLook:vec4(0.);\n'+match+'\n'+extraMatch+pos);
 const a=each(fragment,common,common+'\nflat in highp int sbSide;flat in highp int sbBack;in highp vec2 sbXY;in highp vec4 sbData;\n');
 if(!v||!a)return;
 const main='void main(){';
 const optical=each(a,main,main+'\n vec2 sbScale=max(vec2(.005),fwidth(sbXY));');
 const light=' c*=.61+.51*k;';
 const branches=w.map((p,i)=>{
  const s=materialLook[p.style];
  const coverage=p.opening.map(x=>
   'edge=min(sbXY-'+vec([x.l,x.b])+','+vec([x.r,x.t])+'-sbXY);\n'+
   'cut=cut||all(greaterThan(edge,bed));\n'+
   'rel=max(rel,stepShaded(edge,sbScale));').join('\n');
  return (i?'else ':'')+'if(sbSide=='+(i+1)+'){\n'+
   'st=clamp(sbXY.x/'+f(p.width)+',0.,1.); \n'+
   'toe=mix('+p.foot.map(f).join(',')+',st);\n'+
   'cap=mix('+p.cap.map(f).join(',')+',st);\n'+
   'body=mix(tint,'+vec(p.style===2?[.163,.230,.263]:s.body)+',.66);\n'+
   'mineral='+vec(s.mineral)+'; look='+p.style+'.; bays='+vec(s.bays)+';\n'+coverage+'\n}';
 }).join('\n');
 const helper=`
 float stepShaded(vec2 edge,vec2 s){
  vec2 shade=smoothstep(-max(s*.54,vec2(.08)),max(s*.45,vec2(.135)),edge);
  return shade.x*shade.y;
 }
 `;
 const c=optical&&each(optical,main,helper+main);
 const shape=`
 if(sbSide>0${more?'&&sbSide<=12':''}&&dot(normalW,cameraPosition-wp)>0.){
  float toe=0.,cap=0.,st=0.,look=0.,rel=0.;
  vec2 edge;vec2 bed=max(vec2(.018),.52*sbScale),bays=vec2(.35,.68);
  vec3 body=tint,mineral=tint;
  bool cut=false;
 `+branches+
 `
  if(cut)discard;
  float y=sbXY.y-toe,dz=cap-sbXY.y,course=y/max(.1,cap-toe);
  float hAA=max(.14,sbScale.y*.66);
  float toeLine=look==2.?1.66:look==3.?1.19:look==1.?1.32:1.51;
  float stone=1.-smoothstep(toeLine-hAA,toeLine+hAA,y);
  float coping=1.-smoothstep(.115,.22+hAA,abs(y-toeLine));
  float head=1.-smoothstep(.15,.87+hAA,dz);
  float lintel=(1.-smoothstep(.11,.30+hAA,abs(dz-.92)))*(look==2.?.21:look==3.?.18:look==0.?.14:.10);
  float wallEnd=min(st,1.-st);
  float edgeContact=1.-smoothstep(.018,.071,wallEnd);
  float pier=1.-smoothstep(.022,.061,abs(st-(look==3.?.477:.513)));
  float coarse=townNoise(vec2(wp.x*.120+look*5.86,wp.z*.14+sbXY.y*.24));
  float broad=townNoise(vec2(wp.x*.234+look*2.51,wp.z*.237-sbXY.y*.41));
  float panel=townNoise(vec2(sbXY.x*.58+look*19.11,sbXY.y*.61));
  float pitch=look==0.?4.91:look==3.?5.59:2.68;
  float grain=townRepeat(.02,.16,y*pitch,max(.003,sbScale.y*pitch))*(1.-smoothstep(.45,1.14,max(sbScale.x,sbScale.y)));
  float levelY=look==2.?4.20:look==3.?3.23:look==1.?3.49:3.51;
  float sill=1.-smoothstep(.13,.43+hAA,abs(y-levelY));
  float sashBay=smoothstep(bays.x-.063,bays.x+.014,st)*(1.-smoothstep(bays.y-.022,bays.y+.062,st));
  float groundShade=1.-smoothstep(.10,.76+hAA,y);
  vec3 wall=body*(.993+(coarse-.5)*.173+(broad-.5)*.110+(panel-.5)*.044-.061*grain-
        .21*head+.087*edgeContact+.084*pier+(look==2.?-.078:look==3.?.094:look==1.?-.083:.051)*sashBay);
  wall*=1.-sill*(look==2.?.158:look==3.?.075:.097);
  wall+=mix(vec3(.033,.031,.026),vec3(.054,.059,.061),step(1.5,look))*lintel*6.;
  vec3 foundation=mineral*(.79+.085*broad-.25*groundShade);
  c=mix(wall,foundation,stone*.93);
  c+=coping*(look==2.?vec3(.037,.040,.043):vec3(.039,.035,.027))*(.85+.15*broad);
  c=mix(c,c*mix(vec3(.47,.52,.54),vec3(.56,.54,.49),float(look==1.||look==3.)),rel*.79);
  if(look==2.){
   // Restrained aged slate body: retain the old construction hierarchy and replace
   // bright printed edge chatter, not real visible trim or pane geometry.
   float softPanel=smoothstep(.10,.92,townNoise(vec2(wp.x*.073+3.8,wp.z*.071-sbXY.y*.081)));
   float broadCourses=1.-smoothstep(.24,.48+hAA,abs(y-levelY));
   float endShadow=1.-smoothstep(.013,.076,wallEnd);
   float wing=1.-smoothstep(.011,.082,abs(st-.54));
   vec3 slate=body*(1.008+.083*(softPanel-.5)+.034*(broad-.5)-.012*grain-
                      .192*head+.047*endShadow+.031*wing-.105*broadCourses-.058*sashBay);
   slate+=vec3(.015,.020,.025)*(.095+lintel)*2.0;
   vec3 stoneSlate=mix(mineral,body,.38)*(.905+.058*broad-.145*groundShade);
   c=mix(slate,stoneSlate,stone*.82)+vec3(.014,.020,.025)*coping*.72;
   float mouth=rel*(.590-.150*smoothstep(.24,.78,max(sbScale.x,sbScale.y)));
   c=mix(c,c*vec3(.47,.52,.56),mouth);
  }
 }
${extraFinish} if(sbBack==1){
  float role=sbData.x,look=sbData.y;
  vec3 A=normalize(cameraPosition-wp);
  float facing=clamp(dot(n,A),0.,1.0),grazing=1.-facing;
  if(role<1.5)c=tint*(.68+.16*k);
  else if(role<2.5)c=tint*(.87+.11*k);
  if(look==2.&&role<2.5){
   vec3 greySlate=role<1.5?vec3(.143,.202,.235):vec3(.147,.191,.232);
   c=mix(tint,greySlate,role<1.5?.35:.67)*(role<1.5?.71+.12*k:.85+.10*k);
  }
  if(role>=2.5){
   float w=townNoise(vec2(sbData.z*.39+13.197*look,sbData.w*.38));
   vec3 film=look==1.||look==3.?vec3(.098,.127,.148):vec3(.101,.134,.166);
   vec3 r=reflect(-A,n);
   vec2 sUV=vec2(1.012+atan(r.z,r.x)*.159154943,.5+asin(clamp(r.y,.009,1.))*.3183099);
   vec3 cloud=textureLod(townWallSky,sUV,4.7).rgb;
   float luma=dot(cloud,vec3(.2126,.7152,.0722));
   c=mix(tint,film,.13+.30*grazing+.175*w);
   c+=(.013+.033*clamp(luma,.08,.73))*(.4+.6*grazing)*vec3(.87,.96,1.11);
   if(look==2.){
    c=mix(tint,film,.154+.275*grazing+.098*w);
    c+=(.009+.024*clamp(luma,.08,.73))*(.45+.55*grazing)*vec3(.94,.99,1.06);
   }
  }
${more?finishInner148:''} }
 `;
 const patched=c&&each(c,light,shape+light);
 if(!patched)return;
 return {v,f:patched};
}
