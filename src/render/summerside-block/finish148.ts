/** Original architectural study for selected mapped faces. No claimed business,
 * signage, exact materials, or as-built openings. Coordinates are tile-local. */
export type Face148=Readonly<{
 row:number;
 origin:readonly [number,number];
 axis:readonly [number,number];
 width:number;
 foot:readonly [number,number];
 cap:readonly [number,number];
 family:0|1|2;
 openings:readonly (readonly [number,number,number,number])[];
 returns:readonly (readonly [number,number])[];
}>;
const f=(n:number)=>n.toFixed(9);
const v=(a:readonly number[])=>'vec'+a.length+'('+a.map(f).join(',')+')';

export function seatFaces148(faces:readonly Face148[],sideBase:number){
 return faces.map((a,i)=>'if(gl_VertexID>='+a.row+'&&gl_VertexID<'+(a.row+6)+'){sbSide='+(sideBase+i+1)+
   ';sbXY=vec2(dot(position.xz-'+v(a.origin)+','+v(a.axis)+'),position.y);}').join('\n');
}

export function finishFaces148(faces:readonly Face148[],sideBase:number){
 const cases=faces.map((a,i)=>{
  const splits=a.returns.map(([l,r])=>'web=max(web,smoothstep('+f(l-.18)+','+f(l+.14)+',u)*(1.-smoothstep('+f(r-.13)+','+f(r+.19)+',u)));').join('\n');
  const holes=a.openings.map(([l,b,r,t])=>
   'edge=min(sbXY-'+v([l,b])+','+v([r,t])+'-sbXY);\n'+
   'mouth=mouth||all(greaterThan(edge,holeGuard));\n'+
   'rime=max(rime,stepShaded(edge,sbScale));').join('\n');
  return (i?'else ':'')+'if(sbSide=='+(sideBase+i+1)+'){ t=clamp(u/'+f(a.width)+',0.,1.);\n'+
   'foot=mix('+a.foot.map(f).join(',')+',t); head=mix('+a.cap.map(f).join(',')+',t);\n'+
   'family='+a.family+'.;\n'+splits+'\n'+holes+'\n}';
 }).join('\n');
 return `
 if(sbSide>${sideBase}&&dot(normalW,cameraPosition-wp)>0.){
  float u=sbXY.x,h=sbXY.y,foot=0.,head=0.,family=0.,web=0.,t=0.,rime=0.;
  vec2 edge,holeGuard=clamp(.31*sbScale,vec2(.008),vec2(.135));
  bool mouth=false;
  ${cases}
  if(mouth)discard;
  float above=h-foot,under=head-h;
  float aa=clamp(sbScale.y*.42,.09,.58);
  float foundation=1.-smoothstep(1.87-aa,2.03+aa,above);
  float lower=1.-smoothstep(.45,1.76+aa,above);
  float crown=1.-smoothstep(.69-aa,.96+aa,under);
  float balance=family==0.?.14+.19*smoothstep(10.8,17.,u):family==1.?.53:.84;
  vec3 stone=mix(vec3(.38133,.21586,.15293),vec3(.33716,.20508,.14703),balance);
  vec3 field=mix(mix(tint,stone,.86),vec3(.26225,.21953,.16827),foundation*.88);
  field=mix(field,vec3(.24620,.15593,.11697),crown*.73);
  float variation=.986+.020*sin(wp.x*.131+wp.z*.090+h*.21)+.017*sin(wp.x*.047-wp.z*.033+h*.19);
  float joint=(family==2.?0.:.035)*(1.-smoothstep(.22,.48+aa,abs(h-10.20)));
  c=field*variation*(1.-.090*lower-.094*web-joint);
  c=mix(c,c*vec3(.69,.66,.62),rime*.37);
 }
 `;
}

export const finishInner148=`
  if(look==4.){
   if(role<2.5){
    c=tint*(.53+.24*k);
   }else{
    vec2 pane=clamp(uv2d,0.,1.);
    vec2 aa=clamp(fwidth(pane)*.48,vec2(.007),vec2(.14));
    vec2 border=min(pane,1.-pane);
    float rim=1.-smoothstep(.019-aa.x,.048+aa.x,border.x)*smoothstep(.037-aa.y,.079+aa.y,border.y);
    float divider=sbData.z<0.?0.:1.-smoothstep(.012,.025+aa.x,abs(pane.x-sbData.z));
    vec3 reflectSky=reflect(-A,n);
    vec2 skyCoord=vec2(1.012+atan(reflectSky.z,reflectSky.x)*.159154943,.5+asin(clamp(reflectSky.y,.009,1.))*.3183099);
    float sky=dot(textureLod(townWallSky,skyCoord,5.4).rgb,vec3(.2126,.7152,.0722));
    vec3 shaded=tint*(.67+.33*smoothstep(.06,.95,pane.y))+
      vec3(.013,.017,.017)*(.3+.38*clamp(sky,0.,1.)+.47*grazing);
    c=mix(shaded,vec3(.108,.115,.104),.60*max(rim,divider));
   }
  }
`;
