import * as T from 'three';
import {certifyOld,mintLobeChart,scoreLobe,forkLobe,sameRGBA,EXACT_ROLES} from './qa-prince-current-lobe.ts';
import {attestNative,haveAtlas,uploadExactChart,currentRaster} from './qa-prince-lobe-attest.ts';
const partial:Record<string,unknown[]>={},audit:Record<string,unknown>={},charts:Uint8Array[]=[];
const hashBytes=(view:Uint8Array<ArrayBuffer>)=>crypto.subtle.digest('SHA-256',view).then(b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join(''));
function chartBase64(i:number){const f=charts[i];if(!f)return;
 let bin='';for(let k=0;k<f.length;k+=16384)bin+=String.fromCharCode(...f.subarray(k,k+16384));return btoa(bin);
}


import type {Vegetation} from './vegetation.ts';import {leafVertex,leafFragment} from './stock-crown-program.ts';
import {opaqueCoverageBlend} from './opaque-coverage-alpha.ts';import{OLD_FOREST_ROLES as rows}from './qa-prince-woodland-roles.ts';
const frames:unknown[]=[];let state:unknown={},fault='',begin:{id:string;trusted:boolean}|undefined,orig:{x:number;z:number}|undefined;
const key=(t:number[])=>t.join('/'),idByKey=new Map(rows.map((x,i)=>[key(x.tuple),i+1])),ident=new T.Matrix4();
type Flight={time:number;x:number;y:number;z:number;heading:number;status:string};
window.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('button#start'))begin={id:'start',trusted:e.isTrusted};},{capture:true});
const sha=async(a:T.BufferAttribute|T.InterleavedBufferAttribute|string)=>{const b=typeof a==='string'?new TextEncoder().encode(a):new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength) as Uint8Array<ArrayBuffer>;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');};
function req(v:unknown,why:string):asserts v{if(!v)throw Error(why);}
const src='gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);',post='#include <colorspace_fragment>';
const vertex='uniform int qaSlots[13];uniform int qaStop;flat varying int qaSubject;flat varying int qaControl;\n'+leafVertex.replace(src,`qaSubject=0;qaControl=0;if(gl_InstanceID<qaStop){
  for(int j=0;j<13;j++){if(gl_InstanceID==qaSlots[j])qaSubject=j+1;}
  if(qaSubject==0){float d=length(cameraPosition-(stem+vec3(0.,shape.x*.63,0.)));qaControl=d<=50.?1:(d>=120.?2:0);}
 }`+src);
const fragment='uniform int qaMode,qaPlane,qaReverse;flat varying int qaSubject;flat varying int qaControl;\n'+leafFragment.replace(post,post+`
 bool treeHere=qaSubject>0&&(qaMode==1||qaMode==2),other=(qaMode==3&&qaControl==1)||(qaMode==4&&qaControl==2);
 if(treeHere||other){vec3 bits=vec3(1.,0.,1.);
 if(qaMode==2){int n=qaSubject>>(3*qaPlane);bits=vec3(float(n&1),float((n>>1)&1),float((n>>2)&1));}
 gl_FragColor.rgb=qaReverse==1?vec3(1.)-bits:bits;}`);
const planeMats=new WeakMap<T.Material,[T.MeshStandardMaterial,T.MeshStandardMaterial]>();
function planeFork(m:T.MeshStandardMaterial,rev:number){
 let pair=planeMats.get(m);if(!pair){const create=(up:boolean)=>{const q=m.clone();q.onBeforeCompile=src=>{const tag='#include <dithering_fragment>';req(src.fragmentShader.split(tag).length===2,'unexpected aircraft output hook');src.fragmentShader=src.fragmentShader.replace(tag,tag+'\ngl_FragColor.rgb=vec3('+(up?'0.,1.,0.':'1.,0.,1.')+');');};q.customProgramCacheKey=()=>'prince-old-airframe-role-'+Number(up);return q;};pair=[create(false),create(true)];planeMats.set(m,pair);}return pair[rev];
}
let original:T.ShaderMaterial|undefined,fork:T.ShaderMaterial|undefined;
export function recordPrinceWoodlandStock(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,v:Vegetation,departure:string,mode:string,view:number,f:Flight,plane:T.Group,draw:()=>void){
 if(departure!=='prince-woodland-view')return false;if(mode==='dispatch'&&f.time===0)orig={x:f.x,z:f.z};
 const b=v.stockBordenCanopyOwners(),g=b?.crown.geometry,d=orig?Math.hypot(f.x-orig.x,f.z-orig.z):0,j=frames.length;
 state={departure,mode,view,t:f.time,d,begin,available:!!g,fault,frames:j};
 if(mode!=='flight'||view!==0||!orig||!begin?.trusted||f.status!=='flying'||j>=2||fault||d<[120,240][j])return false;
 let drew=false;
 const pending:unknown[]=[];partial[String(j)]=pending;
 try{const gl=r.getContext(),rank=[120,240][j];req(d<=rank+5.5&&!!b&&!!g?.index&&g.isInstancedBufferGeometry&&r.getRenderTarget()===null&&gl.getParameter(gl.SAMPLES)===4&&r.getPixelRatio()===1&&r.domElement.width===1200&&r.domElement.height===760&&b.shadow.geometry===g&&!s.overrideMaterial&&!r.xr.isPresenting,'wrong source view');
 const base=b.crown.material,shadow=b.shadow.material;req(base.uniformsGroups.length===0&&shadow.uniformsGroups.length===0&&base.vertexShader===leafVertex&&base.fragmentShader===leafFragment&&base.alphaToCoverage&&!base.transparent&&base.depthWrite&&base.depthTest&&base.side===T.DoubleSide&&!base.clippingPlanes?.length&&base.onBeforeCompile===T.Material.prototype.onBeforeCompile&&Object.entries(opaqueCoverageBlend).every(([k,z])=>base[k as keyof typeof opaqueCoverageBlend]===z),'foreign source program');
 const old=r.renderBufferDirect,a=g.getAttribute('stem'),h=g.getAttribute('shape'),e=g.index,p=g.getAttribute('position'),u=g.getAttribute('uv'),hg=g.getAttribute('hedgeGround'),rr=v.ordinarySceneryCrownRoster();req(rr.stems===a.array&&rr.shapes===h.array&&g.instanceCount===rr.total&&rr.original>0&&rr.stock===b.shadow&&b.crown.matrixWorld.equals(ident)&&g.index.count===6&&p.count===4,'wrong original roster');
 const tex=base.uniforms.canopy.value as T.Texture,source=tex.source,img=tex.image as HTMLImageElement,info=[tex.version,source.version],sun=base.uniforms.canopySun;
 req(gl instanceof WebGL2RenderingContext&&haveAtlas(tex)&&currentRaster(r,gl),'missing exact old atlas or native raster');
 req(img?.complete&&img.naturalWidth===1024&&img.naturalHeight===512&&new URL(img.currentSrc).pathname.endsWith('/art/canopy.webp'),'unsigned texture');
 if(original!==base||!fork){fork?.dispose();original=base;fork=new T.ShaderMaterial().copy(Object.create(base,{uniforms:{value:{}}})as T.ShaderMaterial);fork.vertexShader=vertex;fork.fragmentShader=fragment;fork.uniforms={...base.uniforms,qaSlots:{value:new Int32Array(13)},qaStop:{value:rr.original},qaMode:{value:0},qaPlane:{value:0},qaReverse:{value:0}};}const mark=fork;
 req(mark.uniforms.canopy===base.uniforms.canopy&&mark.uniforms.canopySun===sun,'copied shade or atlas');
 const reg=rows.map((row,i)=>({id:i+1,uid:row.uid,tuple:row.tuple,expected:row.views.includes(j),slot:-1,liveSlant:-1,admitted:false}));
 const enrolled=new Int32Array(13).fill(-1);let near=0,far=0;
 for(let i=0;i<rr.original;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),H=h.getX(i),W=h.getY(i),family=h.getZ(i),tone=h.getW(i),dist=Math.hypot(x-c.position.x,y+.63*H-c.position.y,z-c.position.z);
  const now=[x,y,z,H,W,family,tone],id=idByKey.get(key(now));if(id){const row=reg[id-1];req(row.slot===-1&&now.every((n,i)=>Object.is(n,row.tuple[i])),'duplicate or non-bit-exact signed root');row.slot=i;row.liveSlant=dist;if(row.expected&&dist>=50&&dist<=90){row.admitted=true;enrolled[id-1]=i;continue;}}if(dist<=50)near++;if(dist>=120)far++;}
 req(reg.filter(z=>z.expected).length===(j?7:6)&&reg.every(z=>z.slot>=0)&&near>0&&far>0,'missing one of the thirteen original signed roots or control');
 mark.uniforms.qaSlots.value=enrolled;mark.uniforms.qaStop.value=rr.original;
 const aircraft=new Set<T.Object3D>();plane.traverse(o=>aircraft.add(o));req(plane.parent===s&&plane.visible&&aircraft.size>1,'no actual aircraft');
 const P=c.projectionMatrix.elements.slice(),V=c.matrixWorldInverse.elements.slice(),pose=c.position.toArray(),sunVec=base.uniforms.canopySun.value.toArray();
 req(reg.filter(z=>z.admitted).map(q=>q.id).join()===EXACT_ROLES[j].join()&&enrolled[10]===-1,'new rank or root11, no substitute');
 const lanes=[a,u,p,h,hg,e];
 req(lanes.every(k=>k instanceof T.BufferAttribute),'foreign attribute backing class');
 const native=attestNative(r,gl,g,tex,rr.total),liveVersions=lanes.map(q=>q.version),liveArrays=lanes.map(q=>q.array),baseVersion=base.version,shadeVersion=shadow.version;
 audit[String(j)]={trace:native.trace};
 const ok=()=>{const q=v.ordinarySceneryCrownRoster();
  return r.renderBufferDirect===old&&currentRaster(r,gl)&&q.revision===rr.revision&&q.original===rr.original&&q.total===rr.total&&
   q.stems===rr.stems&&q.shapes===rr.shapes&&b.crown.parent===s&&b.shadow.parent===s&&b.crown.material===base&&b.shadow.material===shadow&&
   b.crown.geometry===g&&b.shadow.geometry===g&&base.version===baseVersion&&shadow.version===shadeVersion&&
   base.uniforms.canopy.value===tex&&tex.source===source&&tex.image===img&&tex.version===info[0]&&source.version===info[1]&&haveAtlas(tex)&&
   lanes.every((x,i)=>x.version===liveVersions[i]&&x.array===liveArrays[i])&&
   g.getAttribute('position')===p&&g.getAttribute('uv')===u&&g.getAttribute('stem')===a&&g.getAttribute('shape')===h&&g.getAttribute('hedgeGround')===hg&&g.index===e&&
   P.every((x,i)=>x===c.projectionMatrix.elements[i])&&V.every((x,i)=>x===c.matrixWorldInverse.elements[i])&&
   pose.every((x,i)=>x===c.position.toArray()[i])&&sunVec.every((x:number,i:number)=>x===sun.value.toArray()[i]);};
 const raw:Record<string,Uint8Array>={};
 const metric={position:Array.from(p.array),uv:Array.from(u.array),index:Array.from(e.array)};
 const arm=(name:string,role:number,bit:number,rev:number,art?:{m:T.ShaderMaterial;tex:T.DataTexture;on:number})=>{
  req(ok(),'never draw after old custody mismatch '+name);
  let phase:''|'crown'|'shadow'='';
  const queue:string[]=[];let crown=0,shade=0,planeDraws=0,planeRefs=0;const ap:string[]=[];
  mark.uniforms.qaMode.value=role;mark.uniforms.qaReverse.value=rev;mark.uniforms.qaPlane.value=bit;mark.uniformsNeedUpdate=true;
  r.renderBufferDirect=(...v)=>{const [cam,scene,geo,m,o,group]=v;req(cam===c&&scene===s&&r.getRenderTarget()===null,'foreign nested draw');queue.push([o.id,geo.id,m.uuid,group?.materialIndex??-1].join(':'));
   if(o===b.crown){req(geo===g&&m===base&&group===null,'wrong crown input');crown++;if(art)v[3]=art.m;else if(role>=0&&role<5)v[3]=mark;phase='crown';}
   if(o===b.shadow){req(geo===g&&m===shadow,'wrong shadow');shade++;phase='shadow';}
   if(aircraft.has(o)){planeDraws++;const st=m as T.MeshStandardMaterial;if(st.isMeshStandardMaterial&&!st.transparent&&st.opacity===1&&st.depthWrite&&st.depthTest&&st.colorWrite&&!st.alphaTest&&!st.alphaMap&&!st.alphaHash&&!st.stencilWrite&&st.onBeforeCompile===T.Material.prototype.onBeforeCompile&&st.customProgramCacheKey===T.Material.prototype.customProgramCacheKey){planeRefs++;ap.push([o.id,geo.id,m.uuid].join(':'));if(role===5)v[3]=planeFork(st,rev);}}
   try{return old.apply(r,v);}finally{phase='';}
  };try{
   native.run(name,art?'lobe':role>=0&&role<5?'marker':'stock',()=>phase,()=>{draw();drew=true;},
    art?{tex:art.tex,on:art.on,slots:enrolled}:undefined,role>=0&&role<5?{mode:role,plane:bit,reverse:rev,stop:rr.original,slots:enrolled}:undefined);
  }finally{r.renderBufferDirect=old;}
  req(crown===1&&shade===1&&planeRefs>0&&planeDraws>=planeRefs&&gl.getError()===gl.NO_ERROR&&info[0]===tex.version&&info[1]===source.version&&g.getAttribute('stem')===a&&g.getAttribute('shape')===h&&g.getAttribute('hedgeGround')===hg&&g.index===e&&g.instanceCount===rr.total&&P.every((x,i)=>x===c.projectionMatrix.elements[i])&&V.every((x,i)=>x===c.matrixWorldInverse.elements[i]),'changed native owner or context');
  req(ok(),'old custody lost after actual '+name);
  const view=new Uint8Array(1200*760*4);gl.readPixels(0,0,1200,760,gl.RGBA,gl.UNSIGNED_BYTE,view);req(gl.getError()===gl.NO_ERROR,'current raw alpha read');
  raw[name]=view;
  const receipt={name,png:r.domElement.toDataURL(),rawNativeSHA:hashBytes(view),queue,calls:r.info.render.calls,triangles:r.info.render.triangles,crown,shade,planeDraws,planeRefs,planeRoster:ap};
  pending.push(receipt);return receipt;
 };
 const arms=[arm('old',-1,0,0),arm('off',0,0,0),arm('unionA',1,0,0),arm('unionB',1,0,1),arm('id0A',2,0,0),arm('id0B',2,0,1),arm('id1A',2,1,0),arm('id1B',2,1,1),arm('nearA',3,0,0),arm('nearB',3,0,1),arm('farA',4,0,0),arm('farB',4,0,1),arm('aircraftA',5,0,0),arm('aircraftB',5,0,1),arm('restored',-1,0,0)];
 req(arms.every(v=>v.queue.join()===arms[0].queue.join()&&v.calls===arms[0].calls&&v.triangles===arms[0].triangles&&v.planeRoster.join()===arms[0].planeRoster.join()),'different old peer queue/order');
 const oldProof=certifyOld(raw,reg,j,P,V,pose,sunVec),chart=mintLobeChart(oldProof);charts[j]=chart.image;
 req(ok(),'old native gate epoch no longer valid after current chart');const t=uploadExactChart(r,gl,chart.image);let art:T.ShaderMaterial|undefined;
 let score:ReturnType<typeof scoreLobe>|undefined;
 const finalArms=[];
 try{
  const owned=art=forkLobe(base,enrolled,t);req(owned.uniformsGroups.length===0,'unexpected lobe UBO');
  const series=(name:string,on:number)=>{owned.uniforms.peiLobeOn.value=on;owned.uniformsNeedUpdate=true;return arm(name,-1,0,0,{m:owned,tex:t,on});};
  finalArms.push(series('lobeOff',0));req(sameRGBA(raw.lobeOff,raw.old),'compiled neutral material not exact stock');
  finalArms.push(series('lobeActive',1),series('lobeRepeat',1),arm('lobeRestore',-1,0,0));
  req(sameRGBA(raw.lobeActive,raw.lobeRepeat)&&sameRGBA(raw.lobeRestore,raw.old),'actual candidate repeat or literal original restoration failed');
  req(finalArms.every(v=>v.queue.join()===arms[0].queue.join()&&v.calls===arms[0].calls&&v.triangles===arms[0].triangles&&v.planeRoster.join()===arms[0].planeRoster.join()),'changed active old peer queue/order');
  score=scoreLobe(raw.old,raw.lobeActive,chart.image,oldProof.neg);
 }finally{art?.dispose();t.dispose();}
 const chartHash=hashBytes(new Uint8Array(chart.image));
 frames.push({distanceM:d,f:{...f},origin:orig,pose,matrixP:P,matrixV:V,matrixWorld:b.crown.matrixWorld.elements.slice(),metric,original:rr.original,total:rr.total,revision:rr.revision,atlas:[img.naturalWidth,img.naturalHeight],versions:info,sun:sunVec,near,far,reg,
 lobe:{old:{controls:oldProof.controls,facts:oldProof.facts,marked:oldProof.changed},chart:{authorized:chart.authorized,contributors:chart.contributors},chartHash,score,trace:native.trace},seal:Promise.all([sha(e),sha(leafVertex),sha(leafFragment),sha(p),sha(u),sha(a),sha(h),sha(hg),sha(shadow.vertexShader),sha(shadow.fragmentShader)]),arms:[...arms,...finalArms]});
 return true;
 }catch(e){fault=String(e);try{draw();drew=true;}catch{};return drew;}
}
Object.assign(window,{__princeWoodlandStockState:()=>({...state as object,fault,frames:frames.length}),__princeWoodlandStockFrames:frames,__princeLobePartial:partial,__princeLobeAudit:audit,__princeLobeChart:chartBase64});
