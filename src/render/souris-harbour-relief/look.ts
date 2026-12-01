/** New art selects only appended terrace-local roles; original cap and six
 * weathered profiles remain in the exact prior compiler path. No texture. */
import {Color} from 'three';
import type {Role} from './architecture.ts';
const hex:Record<number,number[]>={
 1:[0,0x9a9d87,0x61685d,0x828475,0xb4b29d,0x767e72,0xa7ab9b,0x657e86,0x9aa08e,0x56685d],
 2:[0,0xa9b1af,0x636c6d,0x8a9594,0xc2c3b6,0x7d8789,0xa4aa9e,0x617580,0x8e9da1,0x6d6360]
};
export function surfaceColor(id:number,r:Role){
 const v=hex[id===211?1:2][r];
 if(!v)throw Error('unmapped original authored material');
 return new Color(v).toArray();
}
const one=(s:string,x:string,z:string)=>s.split(x).length===2?s.replace(x,z):undefined;
const helper=`
 flat varying highp vec4 srsPairWall;
 float warmWindowHash(vec2 uv);
 float area(float a,float b,float c);
 float pairNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(warmWindowHash(i),warmWindowHash(i+vec2(1.,0.)),f.x),mix(warmWindowHash(i+vec2(0.,1.)),warmWindowHash(i+vec2(1.)),f.x),f.y);
 }
 vec3 pairMaterial(vec3 material,vec3 n,vec3 p,vec2 uv,vec2 physicalPixel,float role,float house,float eave){
  float coarse=pairNoise(uv*vec2(.57,.81)+vec2(house*2.7,house*.43));
  float channels=pairNoise(uv*vec2(1.13,.41)+vec2(house*.53,house*1.67));
  float fine=1.-smoothstep(.053,.29,max(physicalPixel.x,physicalPixel.y));
  if(role==1.){
   float lap=house==1.?uv.y/.188:uv.y/.205,foot=max(.001,physicalPixel.y/(house==1.?.188:.205));
   float seat=clamp((area(lap+foot*.5,.02,.095)-area(lap-foot*.5,.02,.095))/foot,0.,1.);
   float course=1.-smoothstep(.50,1.35,foot);
   float basal=(1.-smoothstep(.28,1.51,uv.y));
   float deep=(channels-.5)*.13+(coarse-.5)*.085;
   material*=1.+deep-basal*.081-course*.17*seat;
   float baseWidth=house==1.?.285:.267, baseAA=max(physicalPixel.y*.64,.010);
   float foundation=1.-smoothstep(baseWidth-baseAA,baseWidth+baseAA,uv.y);
   float rim=1.-smoothstep(.17-baseAA,.17+baseAA,eave-p.y);
   vec3 base=material*mix(vec3(.54,.58,.57),vec3(.66,.68,.66),coarse);
   material=mix(material,base,foundation);
   material=mix(material,material*(.87+.048*channels),rim*.71);
  }else if(role==2.){
   material*=(.86+.12*coarse+.08*channels+fine*(pairNoise(uv*vec2(11.0,19.0))-.5)*.086);
   material=mix(material,material*vec3(.83,.88,.87),(1.-smoothstep(.035,.44,uv.y))*.58);
  }else if(role==3.){
   material*=.93+.09*channels;
  }else if(role==7.){
   vec3 eye=normalize(cameraPosition-p),mirror=reflect(-eye,n);
   float grazing=pow(1.-clamp(abs(dot(n,eye)),0.,1.),2.9);
   float sky=smoothstep(-.25,.70,mirror.y+.085*(coarse-.5));
   vec3 inner=mix(vec3(.039,.049,.051),vec3(.120,.106,.083),.51*smoothstep(.51,.83,coarse));
   vec3 reflected=mix(vec3(.079,.108,.113),vec3(.157,.202,.232),sky);
   material=mix(inner,reflected,.19+.59*grazing+.115*sky);
   material*=.92+.20*smoothstep(1.03,2.25,uv.y)+.041*(channels-.5);
  }else if(role==4.||role==5.||role==8.){
   material*=role==5.?.67+.086*coarse:role==8.?.92+.095*coarse:.83+.095*coarse;
  }else if(role==9.){
   material*=.84+.13*channels;
   float wear=(1.-smoothstep(.38,1.65,uv.y));
   material*=1.-.13*wear;
  }else if(role==6.){
   material*=.90+.09*coarse+.038*channels;
  }
  return material;
 }
`;
export function createPairShader(v:string,f:string,begin:number,end:number){
 const va=' attribute float topFlag, facadeStyle;',fa=' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
 if(!v.includes('qCompactR')||!v.includes('qHomeFinish')||!v.includes('capSource75')||!f.includes('q822CompactWeatherOn')||
    !f.includes('capGain75')||v.includes('srsPairWall')||begin!==22275||end<=begin||end>=26000)return;
 const vd=one(v,va,va+'\n flat varying highp vec4 srsPairWall;');
 const vi=vd&&one(vd,'void main(){',`void main(){srsPairWall=(gl_VertexID>=${begin}&&gl_VertexID<${end}&&topFlag==0.&&facadeStyle==0.)?homeFinish:vec4(0.);`);
 const fd=one(f,fa,fa+helper);
 const fi=fd&&one(fd,' c*=.61+.51*k;',`
 vec2 pairFoot=fwidth(uv2d);
 if(srsPairWall.x>=1.0)c=pairMaterial(tint,n,wp,uv2d,pairFoot,srsPairWall.x,srsPairWall.y,srsPairWall.z);
 c*=.61+.51*k;`);
 return vi&&fi?{vertex:vi,fragment:fi}:undefined;
}
