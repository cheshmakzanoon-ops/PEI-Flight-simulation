/** Detached art study for original anonymous compact shells, no scene mount. */
import {Color,type ShaderMaterial} from 'three';
import profiles from './PROFILES.json' with {type:'json'};
import {forkLiveShaderUniforms} from './live-shader-uniforms.ts';
export const ART_GAIN='q822CompactWeatherOn';
type Profile={wall:number;roof:number;trim:number;course:number;gableVertical:boolean;rain:number;lichen:number};
export const looks:Readonly<Record<number,Profile>>={
 211:{wall:0x8c9488,roof:0x55554f,trim:0xb4b3a4,course:.183,gableVertical:false,rain:.63,lichen:.64},
 242:{wall:0xa8a08f,roof:0x65594e,trim:0xb7aea0,course:.167,gableVertical:true,rain:.40,lichen:.26},
 191:{wall:0x858e96,roof:0x525a64,trim:0xa4a9aa,course:.177,gableVertical:false,rain:.59,lichen:.44},
 176:{wall:0x9c9281,roof:0x60574d,trim:0xb9aa93,course:.208,gableVertical:false,rain:.65,lichen:.32},
 206:{wall:0xa3a198,roof:0x4a5355,trim:0xb3b0a7,course:.158,gableVertical:true,rain:.42,lichen:.50},
 245:{wall:0x9e9387,roof:0x56504c,trim:0xb8b0a6,course:.194,gableVertical:true,rain:.72,lichen:.22}
};
const v=(n:number)=>n.toFixed(9);
const vec=(a:number[])=>`vec${a.length}(${a.map(v).join(',')})`;
const lin=(c:number)=>vec(new Color(c).toArray());
const known=profiles.rows;
export function sourceRole(vertex:number,facade:number,top:number){
 if(!Number.isInteger(vertex)||facade!==0)return;
 const c=known.findIndex(x=>vertex>=x.span[0]&&vertex<x.span[1]);
 if(c<0)return;
 const d=vertex-known[c].span[0],role=d<24?1:d<36?2:3;
 if(top!==(role===2?1:0))return;
 return {case:c+1,role,side:d<24?Math.floor(d/6):d<36?Math.floor((d-24)/6):Math.floor((d-36)/3)};
}
export const exactRoles=known.map(({span:[a,b]},j)=>
 `if(gl_VertexID>=${a}&&gl_VertexID<${b}) {
  int lane=gl_VertexID-${a};
  int role=lane<24?1:lane<36?2:3;
  if((role==2&&topFlag==1.0)||(role!=2&&topFlag==0.0)) {
   int side=lane<24?lane/6:lane<36?(lane-24)/6:(lane-36)/3;
   qCompactR=ivec3(${j+1},role,side);
  }
 }`).join('\n');
const V=' attribute float topFlag, facadeStyle;';
const F=' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
const tag=(s:string,m:string,i:string)=>s.split(m).length===2?s.replace(m,m+i):undefined;
const cases=known.map((x,i)=>{
 const z=looks[x.id];
 const z0=x.roofY[0],z1=x.roofY[1];
 const span=x.walls.map(a=>a.span[1]-a.span[0]),a=x.gables.map(a=>a.span[1]-a.span[0]);
 return `if (id==${i+1}) { 
    paint=${lin(z.wall)}; cap=${lin(z.roof)}; trim=${lin(z.trim)};
    shell=${vec([z0,z1,z.course,z.rain])}; 
    origin=${vec([x.origin[0],x.origin[2]])};
    wallSpan=${vec(span)}; gableSpan=${vec(a)};
    roofAge=${v(z.lichen)}; verticalGable=${z.gableVertical?'1.':'0.'};
 }`;
}).join('\n');
const functions=`
 flat varying highp ivec3 qCompactR;
 varying highp vec2 qCompactLocalXZ;
 uniform float ${ART_GAIN};
 float warmWindowHash(vec2 p);
 float area(float p,float a,float b);
 struct CompactLook {vec3 paint,cap,trim; vec4 shell; vec2 origin; vec4 wallSpan;vec2 gableSpan;float roofAge,verticalGable;};
 CompactLook compactLook(int id){
   vec3 paint=vec3(.278),cap=vec3(.076),trim=vec3(.41);
   vec4 shell=vec4(0.,3.,.18,.5), wallSpan=vec4(6.);
   vec2 origin=vec2(0.),gableSpan=vec2(6.);float roofAge=.4,verticalGable=0.;
   ${cases}
   return CompactLook(paint,cap,trim,shell,origin,wallSpan,gableSpan,roofAge,verticalGable);
 }
 float compactRunNoise(vec2 p) {
   vec2 k=floor(p),f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(warmWindowHash(k),warmWindowHash(k+vec2(1.,0.)),f.x),
              mix(warmWindowHash(k+vec2(0.,1.)),warmWindowHash(k+vec2(1.)),f.x),f.y);
 }
 float compactBand(float p,float a,float b,float width){
   float w=max(width,.001);
   return clamp((area(p+w*.5,a,b)-area(p-w*.5,a,b))/w,0.,1.);
 }
 float compactClose(float p,float a,float b,float foot){
   // Convolve a finite soft trim interval rather than paint a hard pixel.
   return smoothstep(a-max(.001,foot)*.38,b+max(.001,foot)*.38,p);
 }
 vec3 compactRoofWeather(CompactLook l,vec3 n,vec3 p,vec2 local,vec2 measure,float footY,float dist,float seed){
   float rise=max(.60,l.shell.y-l.shell.x), y=max(0.,p.y-l.shell.x);
   vec2 drain=normalize(n.xz+vec2(1e-6));
   vec2 run=vec2(-drain.y,drain.x);
   float lateral=dot(local,run),fall=y/max(.22,length(n.xz));
   // A finite drainage field: broad channels run down the actual slope.
   float patina=compactRunNoise(vec2(lateral*.82+seed,fall*.36+seed*.21));
   float wide=compactRunNoise(local*.31+vec2(seed*.61,-seed*.42));
   float washed=(patina-.5)*.19+(wide-.5)*.15;
   float damp=1.-compactClose(y,.11,.78,footY);
   float fromRidge=1.-compactClose(rise-y,.06,.36,footY);
   vec3 c=l.cap*(.98+washed-.12*damp+fromRidge*.075);
   c=mix(c,c*vec3(.83,1.045,.88),l.roofAge*damp*smoothstep(.36,.73,patina)*.54);
   // Laps use the original planar pitch rather than axis-aligned wallpaper.
   // When a course is smaller than the actual foreground pixel, it averages out.
   float stepRoof=.248;
   float footprint=max(footY,.001)/max(.22,length(n.xz))/stepRoof;
   float intact=(1.-smoothstep(.40,1.38,footprint))*(1.-smoothstep(48.,440.,dist));
   float gap=compactBand(fall/stepRoof,.015,.11,footprint),lap=compactBand(fall/stepRoof,.14,.22,footprint);
   c*=1.-intact*.13*gap+intact*.044*lap;
   // Sun-facing microtexture is deliberately low amplitude and derivative-limited.
   float powder=1.-smoothstep(.105,.62,max(measure.x,measure.y));
   c*=1.+powder*.058*(compactRunNoise(local*3.7+vec2(seed,seed*.7))-.5);
   return c;
 }
 vec3 compactWallWeather(CompactLook l,vec3 p,vec3 n,vec2 dUV,vec2 local,float footY,vec3 cameraEye,float seed,int role,int side){
   float U=uv2d.x, V=uv2d.y;
   bool gable=role==3;
   float width=gable?l.gableSpan[side]:l.wallSpan[side];
   float y=max(V,0.);
   float d=length(cameraEye-p);
   float paintPatch=compactRunNoise(vec2(U*.73+seed,y*.41+seed*.37));
   float flow=compactRunNoise(vec2(U*1.55+seed,y*.27+seed*.74));
   float daylight=compactRunNoise(local*.24+vec2(seed,-seed*.55));
   float wear=(paintPatch-.5)*.14+(daylight-.5)*.12;
   vec3 c=l.paint*(.99+wear);
   float line=mix(y,U,gable?l.verticalGable:0.)/l.shell.z;
   float dw=max(.001,mix(dUV.y,dUV.x,gable?l.verticalGable:0.))/l.shell.z;
   float micro=(1.-smoothstep(.45,1.35,dw))*(1.-smoothstep(60.,410.,d));
   c*=1.-.12*micro*compactBand(line,.035,.15,dw)+.042*micro*compactBand(line,.16,.24,dw);
   float nearBase=1.-compactClose(y,.21,.89,dUV.y);
   float depth=max(0.,l.shell.x-p.y);
   float under=1.-compactClose(depth,.10,.54,footY);
   float corner=1.-compactClose(min(U,width-U),.062,.16,dUV.x);
   if(gable) {
    // Stock gable triangles are visually separate from both wall openings and roof.
    // Do not invent attic vents or use the rectangular wall stencil on this cap.
    float y1=clamp((p.y-l.shell.x)/max(.60,l.shell.y-l.shell.x),0.,1.);
    float atBase=1.-compactClose(y,.05,.31,dUV.y);
    return mix(c*.88,c*1.025,y1)*(.93-.085*atBase-.07*l.shell.w*smoothstep(.53,.83,flow));
   }
   c*=1.-nearBase*(.21+.10*l.shell.w*smoothstep(.41,.83,flow))-.17*under;
   c=mix(c,l.trim*(.72+.11*daylight),.39*corner*(1.-.45*nearBase));
   c*=1.-.106*l.shell.w*smoothstep(.48,.82,flow)*(.56+.44*under);
   // Keep exactly the existing stock window envelope; alter glazing, not glass
   // placement, counts, or the silhouettes. The whole plate remains opaque.
   float dx=dUV.x/2.62, dy=dUV.y/3.08;
   vec2 g=uv2d/vec2(2.62,3.08);
   float h=compactBand(g.x,.17,.79,dx), vert=compactBand(g.y,.23,.82,dy);
   float window=clamp(h*vert,0.,1.);
   float inset=compactBand(g.x,.195,.765,dx)*compactBand(g.y,.264,.792,dy);
   float trim=clamp(window-inset,0.,1.);
   vec3 lantern=normalize(cameraEye-p),reflection=reflect(-lantern,n);
   float reflectSky=pow(clamp(1.-abs(dot(n,lantern)),0.,1.),3.);
   float lay=smoothstep(-.16,.68,reflection.y);
   float bias=compactRunNoise(vec2(floor(g.x)*1.41+seed*.57,seed+floor(g.y)*1.61));
   vec3 glass=mix(vec3(.028,.038,.044),vec3(.091,.140,.157),(.22+.48*lay+.27*reflectSky));
   glass=mix(glass,vec3(.105,.087,.067),.32*smoothstep(.59,.88,bias));
   float horizon=compactBand(g.y,.47,.62,dy);
   glass*=.84+.15*bias+.17*horizon*lay;
   float mull=compactBand(g.x,.468,.494,dx)*inset;
   float sill=compactBand(g.y,.787,.817,dy)*compactBand(g.x,.18,.78,dx);
   c=mix(c,glass,.96*window);
   c=mix(c,l.trim*(.58+.11*daylight),clamp(trim*.80+mull*.38+sill*.27,0.,.88));
   return c;
 }
`;
export function shaderText(stockV:string,stockF:string){
 if(!stockV.includes('qHomeFinish')||!stockV.includes('capSource75')||!stockF.includes('srsWestLive')||stockV.includes('qCompactR'))return;
 const v=tag(stockV,V,'\n flat varying highp ivec3 qCompactR; varying highp vec2 qCompactLocalXZ;');
 const vertex=v?.split('void main(){').length===2?v.replace('void main(){',`void main(){qCompactR=ivec3(0);qCompactLocalXZ=position.xz;if(facadeStyle==0.0){${exactRoles}}\n`):undefined;
 const f=tag(stockF,F,'\n'+functions);
 const anchor=' c*=.61+.51*k;';
 const fragment=f?.split(anchor).length===2?f.replace(anchor,`
  if (${ART_GAIN} == 1.0) {
   // Evaluate derivatives for all fragments in this stock material before the
   // per-primitive authored membership (non-uniform) branch.
   vec2 duv=fwidth(uv2d);float fy=fwidth(wp.y);
   if (qCompactR.x != 0) {
    CompactLook f=compactLook(qCompactR.x);
    vec2 local=qCompactLocalXZ-f.origin;
    float seed=14.17+float(qCompactR.x)*4.317;
    vec3 rgb=qCompactR.y==2?compactRoofWeather(f,n,wp,local,duv,fy,d,seed):
                    compactWallWeather(f,wp,n,duv,local,fy,cameraPosition,seed,qCompactR.y,qCompactR.z);
    float fade=1.-smoothstep(580.,1020.,d);
    c=mix(c,rgb,fade);
   }
  }
 `+anchor):undefined;
 if(!vertex||!fragment)return;
 return {vertex,fragment};
}
export function detachedWeatheredCompact(stock:ShaderMaterial){
 if(!stock.isShaderMaterial||!stock.vertexColors||stock.transparent||!stock.depthWrite||!stock.depthTest)return;
 const s=shaderText(stock.vertexShader,stock.fragmentShader);if(!s)return;
 const gain={value:0},material=forkLiveShaderUniforms(stock,{[ART_GAIN]:gain});
 material.fragmentShader=s.fragment;material.vertexShader=s.vertex;return {gain,material};
}
