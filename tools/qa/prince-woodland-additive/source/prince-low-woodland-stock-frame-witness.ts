import * as T from 'three';import {createArt} from './qa-prince-branch-model.ts';
import type {Vegetation} from './vegetation.ts';import {leafVertex,leafFragment} from './stock-crown-program.ts';
import {opaqueCoverageBlend} from './opaque-coverage-alpha.ts';import{OLD_FOREST_ROLES as rows}from './qa-prince-woodland-roles.ts';
const frames:{distanceM:number;[key:string]:unknown}[]=[];let state:unknown={},fault='',begin:{id:string;trusted:boolean}|undefined,orig:{x:number;z:number}|undefined;
const key=(t:number[])=>t.join('/'),idByKey=new Map(rows.map((x,i)=>[key(x.tuple),i+1])),ident=new T.Matrix4();
type Flight={time:number;x:number;y:number;z:number;heading:number;status:string};
window.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('button#start'))begin={id:'start',trusted:e.isTrusted};},{capture:true});
const sha=async(a:T.BufferAttribute|T.InterleavedBufferAttribute|string)=>{const b=typeof a==='string'?new TextEncoder().encode(a):new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength) as Uint8Array<ArrayBuffer>;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');};
function req(v:unknown,why:string):asserts v{if(!v)throw Error(why);}
const src='gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);',post='#include <colorspace_fragment>';
const vertex='uniform int qaSlots[13];uniform int qaStop,qaEleven;flat varying int qaSubject;flat varying int qaControl;\n'+leafVertex.replace(src,`qaSubject=0;qaControl=0;if(gl_InstanceID<qaStop){
  for(int j=0;j<13;j++){if(gl_InstanceID==qaSlots[j])qaSubject=j+1;}
  if(gl_InstanceID==qaEleven)qaControl=3;else if(qaSubject==0){float d=length(cameraPosition-(stem+vec3(0.,shape.x*.63,0.)));qaControl=d<=50.?1:(d>=120.?2:0);}
 }`+src);
const fragment='uniform int qaMode,qaPlane,qaReverse;uniform ivec3 qaTriplet;flat varying int qaSubject;flat varying int qaControl;\n'+leafFragment.replace(post,post+`
 bool treeHere=qaSubject>0&&(qaMode==1||qaMode==2),other=(qaMode==3&&qaControl==1)||(qaMode==4&&qaControl==2)||(qaMode==8&&qaControl==3);
 if(treeHere||other){vec3 bits=vec3(1.,0.,1.);
 if(qaMode==2){int n=qaSubject>>(3*qaPlane);bits=vec3(float(n&1),float((n>>1)&1),float((n>>2)&1));}
 gl_FragColor.rgb=qaReverse==1?vec3(1.)-bits:bits;}
 if(qaMode==5&&qaSubject>0){if(qaTriplet.x==qaSubject)gl_FragColor.r=qaReverse==0?1.:0.;if(qaTriplet.y==qaSubject)gl_FragColor.g=qaReverse==0?1.:0.;if(qaTriplet.z==qaSubject)gl_FragColor.b=qaReverse==0?1.:0.;}`);
const planeMats=new WeakMap<T.Material,[T.MeshStandardMaterial,T.MeshStandardMaterial]>();
function planeFork(m:T.MeshStandardMaterial,rev:number){
 let pair=planeMats.get(m);if(!pair){const create=(up:boolean)=>{const q=m.clone();q.onBeforeCompile=(src,renderer)=>{m.onBeforeCompile.call(m,src,renderer);const tag='#include <dithering_fragment>';req(src.fragmentShader.split(tag).length===2,'unexpected aircraft output hook');src.fragmentShader=src.fragmentShader.replace(tag,tag+'\ngl_FragColor.rgb=vec3('+(up?'0.,1.,0.':'1.,0.,1.')+');');};q.customProgramCacheKey=()=>'prince-old-opaque-role-'+m.customProgramCacheKey()+'-'+Number(up);return q;};pair=[create(false),create(true)];planeMats.set(m,pair);}return pair[rev];
}
let original:T.ShaderMaterial|undefined,fork:T.ShaderMaterial|undefined,art:Awaited<ReturnType<typeof createArt>>|undefined,started=false;
const sampledHard=new WeakMap<T.ShaderMaterial,[T.ShaderMaterial,T.ShaderMaterial]>();
function hardFork(m:T.ShaderMaterial,rev:number){let p=sampledHard.get(m);if(!p){const make=(sign:number)=>{const z=new T.ShaderMaterial().copy(Object.create(m,{uniforms:{value:{}}}) as T.ShaderMaterial);z.uniforms=m.uniforms;z.fragmentShader=m.fragmentShader.replace(post,post+'\ngl_FragColor.rgb=vec3('+(sign?'0.,1.,0.':'1.,0.,1.')+');');return z;};p=[make(0),make(1)];sampledHard.set(m,p);}return p[rev];}
const triplets=[[[2,3,5],[6,8,10]],[[1,4,7],[9,12,13]]];
const encode64=(u:Uint8Array)=>{let s='';for(let i=0;i<u.length;i+=24576)s+=String.fromCharCode(...u.subarray(i,i+24576));return btoa(s);};
async function transfer(bytes:Uint8Array<ArrayBuffer>,base?:Uint8Array<ArrayBuffer>){const data=bytes.slice();if(base){const out=new Uint32Array(data.buffer),old=new Uint32Array(base.buffer);for(let i=0;i<out.length;i++)out[i]^=old[i];}const [packed,hash]=await Promise.all([new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(),crypto.subtle.digest('SHA-256',bytes)]);return {bytes:encode64(new Uint8Array(packed)),lowHash:Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')};}

export function recordPrinceWoodlandStock(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,v:Vegetation,departure:string,mode:string,view:number,f:Flight,plane:T.Group,draw:()=>void){
 if(departure!=='prince-woodland-view')return false;if(mode==='dispatch'&&f.time===0)orig={x:f.x,z:f.z};
 const b=v.stockBordenCanopyOwners(),g=b?.crown.geometry,d=orig?Math.hypot(f.x-orig.x,f.z-orig.z):0,j=frames.length;
 if(!started&&mode==='dispatch'&&b&&g&&b.crown.material.vertexShader===leafVertex&&b.crown.material.fragmentShader===leafFragment){started=true;createArt(s,b.crown.material).then(x=>{art=x;}).catch(e=>{fault=String(e);});}
 const aview=Math.floor(j/2),rank=j%2&&j<4?frames[j-1].distanceM+5:[120,240][aview];
 state={departure,mode,view,t:f.time,d,begin,available:!!art&&!!g,fault,frames:j,rank};
 if(mode!=='flight'||view!==0||!orig||!begin?.trusted||f.status!=='flying'||j>=4||fault||d<rank)return false;
 let drew=false;const live=art;
 try{const gl=r.getContext();req(gl instanceof WebGL2RenderingContext&&!!live&&d<=rank+5.5&&!!b&&!!g?.index&&g.isInstancedBufferGeometry&&r.getRenderTarget()===null&&gl.getParameter(gl.SAMPLES)===4&&r.getPixelRatio()===1&&r.domElement.width===1200&&r.domElement.height===760&&b.shadow.geometry===g&&!s.overrideMaterial&&!r.xr.isPresenting,'wrong source view');
 const base=b.crown.material,shadow=b.shadow.material;req(base.vertexShader===leafVertex&&base.fragmentShader===leafFragment&&base.alphaToCoverage&&!base.transparent&&base.depthWrite&&base.depthTest&&base.side===T.DoubleSide&&!base.clippingPlanes?.length&&base.onBeforeCompile===T.Material.prototype.onBeforeCompile&&Object.entries(opaqueCoverageBlend).every(([k,z])=>base[k as keyof typeof opaqueCoverageBlend]===z),'foreign source program');
 const old=r.renderBufferDirect,a=g.getAttribute('stem'),h=g.getAttribute('shape'),e=g.index,p=g.getAttribute('position'),u=g.getAttribute('uv'),hg=g.getAttribute('hedgeGround'),rr=v.ordinarySceneryCrownRoster();req(rr.stems===a.array&&rr.shapes===h.array&&g.instanceCount===rr.total&&rr.original>0&&rr.stock===b.shadow&&b.crown.matrixWorld.equals(ident)&&g.index.count===6&&p.count===4,'wrong original roster');
 const tex=base.uniforms.canopy.value as T.Texture,source=tex.source,img=tex.image as HTMLImageElement,info=[tex.version,source.version],sun=base.uniforms.canopySun;
 req(img?.complete&&img.naturalWidth===1024&&img.naturalHeight===512&&new URL(img.currentSrc).pathname.endsWith('/art/canopy.webp'),'unsigned texture');
 if(original!==base||!fork){fork?.dispose();original=base;fork=new T.ShaderMaterial().copy(Object.create(base,{uniforms:{value:{}}})as T.ShaderMaterial);fork.vertexShader=vertex;fork.fragmentShader=fragment;fork.uniforms={...base.uniforms,qaSlots:{value:new Int32Array(13)},qaStop:{value:rr.original},qaEleven:{value:-1},qaMode:{value:0},qaPlane:{value:0},qaReverse:{value:0},qaTriplet:{value:new Int32Array(3)}};}const mark=fork;
 req(mark.uniforms.canopy===base.uniforms.canopy&&mark.uniforms.canopySun===sun,'copied shade or atlas');
 const reg=rows.map((row,i)=>({id:i+1,uid:row.uid,tuple:row.tuple,expected:row.views.includes(aview),slot:-1,liveSlant:-1,admitted:false}));
 const enrolled=new Int32Array(13).fill(-1);let near=0,far=0;
 for(let i=0;i<rr.original;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),H=h.getX(i),W=h.getY(i),family=h.getZ(i),tone=h.getW(i),dist=Math.hypot(x-c.position.x,y+.63*H-c.position.y,z-c.position.z);
  const id=idByKey.get(key([x,y,z,H,W,family,tone]));if(id){const row=reg[id-1];req(row.slot===-1,'duplicate signed root');row.slot=i;row.liveSlant=dist;if(row.id!==11&&row.expected&&dist>50&&dist<90&&Math.hypot(x-c.position.x,z-c.position.z)>50){row.admitted=true;enrolled[id-1]=i;continue;}}if(dist<=50)near++;if(dist>=120)far++;}
 req(reg.filter(z=>z.expected).length===(aview?7:6)&&reg.every(z=>z.slot>=0)&&near>0&&far>0,'missing one of the thirteen original signed roots or control');
 mark.uniforms.qaSlots.value=enrolled;mark.uniforms.qaStop.value=rr.original;mark.uniforms.qaEleven.value=reg[10].slot;
 const aircraft=new Set<T.Object3D>();plane.traverse(o=>aircraft.add(o));req(plane.parent===s&&plane.visible&&aircraft.size>1,'no actual aircraft');
 const P=c.projectionMatrix.elements.slice(),V=c.matrixWorldInverse.elements.slice(),pose=c.position.toArray(),sunVec=base.uniforms.canopySun.value.toArray();
 const metric={position:Array.from(p.array),uv:Array.from(u.array),index:Array.from(e.array)};
 const binding=live.bind(c,reg,aview),geoByObj=new Map(live.groups.map((z,i)=>[z.o as T.Object3D,i]));req(binding.ids.flat().filter(z=>z===11).length===0&&binding.ids.flat().sort((a,b)=>a-b).join('/')===reg.filter(z=>z.admitted).map(z=>z.id).join('/'),'derived binding vs exact input');
 const typedVersions=live.groups.map(z=>[z.id.version,z.stem.version,z.shape.version,z.spin.version,z.o.geometry.instanceCount]);
 const aVer=[a,h,hg,p,u,e].map(z=>(z as T.BufferAttribute).version),stateObj=[base.version,shadow.version,tex.version,source.version];
 let lowOld:Uint8Array<ArrayBuffer>|undefined;
 const arm=(name:string,show:boolean,oldMode:number,newMode:number,bit:number,rev:number,triple:number)=>{
  live.root.visible=show;const tr=triplets[aview][triple],queue:string[]=[],add:number[]=[],linked:string[]=[],hardRoster:string[]=[];
  let crown=0,shade=0,planeDraws=0,planeRefs=0,hardCandidate=0,hardCovered=0;const ap:string[]=[];
  for(const [m,role]of[[mark,oldMode],[live.mat,newMode]]as const){m.uniforms.qaMode.value=role;m.uniforms.qaPlane.value=bit;m.uniforms.qaReverse.value=rev;m.uniforms.qaTriplet.value=new Int32Array(tr);m.uniformsNeedUpdate=true;}
  r.renderBufferDirect=(...v)=>{const [cam,scene,geo,m,o,group]=v;req(cam===c&&scene===s&&r.getRenderTarget()===null,'foreign nested draw');
    const ai=geoByObj.get(o);
    if(ai!==undefined){const ob=live.groups[ai];req(show&&geo===ob.o.geometry&&m===live.mat&&ob.o.geometry.instanceCount===ob.ids.length&&ob.o.matrixWorld.equals(ident)&&m.visible&&m.depthTest&&m.depthWrite&&m.alphaToCoverage,'unexpected added material/geometry');add.push(ai);}
    else queue.push([o.id,geo.id,m.uuid,group?.materialIndex??-1].join(':'));
    if(o===b.crown){req(geo===g&&m===base&&group===null,'wrong crown input');crown++;if(oldMode>=0&&(oldMode<=5||oldMode===8))v[3]=mark;}
    if(o===b.shadow){req(geo===g&&m===shadow,'wrong shadow');shade++;}
    if(aircraft.has(o)){planeDraws++;const st=m as T.MeshStandardMaterial;if(st.isMeshStandardMaterial&&!st.transparent&&st.opacity===1&&st.depthWrite&&st.depthTest&&st.colorWrite&&!st.alphaTest&&!st.alphaMap&&!st.alphaHash&&!st.stencilWrite&&st.onBeforeCompile===T.Material.prototype.onBeforeCompile&&st.customProgramCacheKey===T.Material.prototype.customProgramCacheKey){planeRefs++;ap.push([o.id,geo.id,m.uuid].join(':'));if(oldMode===6)v[3]=planeFork(st,rev);}}
    let road=false;for(let h:T.Object3D|null=o;h;h=h.parent)if(h.name==='PEI National Road Network')road=true;
    const building=!!(geo.getAttribute('topFlag')&&geo.getAttribute('facadeStyle')),sm=m as T.ShaderMaterial;
    if(road||building){hardCandidate++;if(!sm.transparent&&sm.depthTest&&sm.depthWrite&&sm.colorWrite&&sm.opacity===1&&!sm.stencilWrite&&!sm.clippingPlanes?.length&&!sm.alphaHash){
     if(sm.isShaderMaterial&&sm.onBeforeCompile===T.Material.prototype.onBeforeCompile&&sm.fragmentShader.split(post).length===2){hardCovered++;hardRoster.push([o.id,geo.id,m.uuid,road?'R':'B'].join(':'));if(oldMode===7)v[3]=hardFork(sm,rev);}
     else if((m as T.MeshStandardMaterial).isMeshStandardMaterial&&(m.onBeforeCompile===T.Material.prototype.onBeforeCompile||road&&m.customProgramCacheKey().startsWith('pei-road-surface-v3'))){hardCovered++;hardRoster.push([o.id,geo.id,m.uuid,'Rstd'].join(':'));if(oldMode===7)v[3]=planeFork(m as T.MeshStandardMaterial,rev);}
    }}
    const out=old.apply(r,v);
    if(ai!==undefined||o===b.crown||o===b.shadow){const p=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null;req(p&&gl.getProgramParameter(p,gl.LINK_STATUS)&&gl.getParameter(gl.VERTEX_ARRAY_BINDING),'unlinked subject');linked.push(ai===undefined?(o===b.crown?'original crown':'original shade'):'branch '+ai);}
    return out;
  };try{draw();drew=true;}finally{r.renderBufferDirect=old;}
  req(crown===1&&shade===1&&planeRefs>0&&planeDraws>=planeRefs&&add.length===(show?binding.draws:0)&&new Set(add).size===add.length&&gl.getError()===gl.NO_ERROR&&info[0]===tex.version&&info[1]===source.version&&g.getAttribute('stem')===a&&g.getAttribute('shape')===h&&g.getAttribute('hedgeGround')===hg&&g.index===e&&g.instanceCount===rr.total&&[a,h,hg,p,u,e].every((z,i)=>(z as T.BufferAttribute).version===aVer[i])&&[base.version,shadow.version,tex.version,source.version].every((z,i)=>z===stateObj[i])&&live.groups.every((z,i)=>[z.id.version,z.stem.version,z.shape.version,z.spin.version,z.o.geometry.instanceCount].every((n,j)=>n===typedVersions[i][j]))&&P.every((x,i)=>x===c.projectionMatrix.elements[i])&&V.every((x,i)=>x===c.matrixWorldInverse.elements[i]),'changed native owner or context');
  const bytes=new Uint8Array(1200*760*4);gl.readPixels(0,0,1200,760,gl.RGBA,gl.UNSIGNED_BYTE,bytes);req(gl.getError()===gl.NO_ERROR,'default-target read failed');const packed=transfer(bytes,lowOld);if(!lowOld)lowOld=bytes;
  return {name,packed,present:['old','new','restored'].includes(name)?r.domElement.toDataURL():null,queue,add,linked,calls:r.info.render.calls,triangles:r.info.render.triangles,crown,shade,planeDraws,planeRefs,planeRoster:ap,hardCandidate,hardCovered,hardRoster};
 };
 const arms=[arm('old',false,-1,0,0,0,0),arm('new',true,-1,0,0,0,0),arm('off',false,0,0,0,0,0)];
 const pair=(name:string,show:boolean,oldM:number,newM:number,bit=0,tr=0)=>{for(const rev of[0,1])arms.push(arm(name+(rev?'B':'A'),show,oldM,newM,bit,rev,tr));};
 pair('oldUnion',false,1,0);pair('combinedUnion',true,1,1);pair('union',true,-1,1);for(let i=0;i<2;i++)pair('id'+i,true,-1,2,i);pair('depth',true,-1,3);
 for(let i=0;i<4;i++)pair('corner'+i,true,-1,4,i);
 for(let i=0;i<2;i++){pair('o'+i,false,5,0,0,i);pair('c'+i,true,5,5,0,i);}
 for(const [k,oldM]of[['near',3],['far',4],['aircraft',6],['hard',7],['eleven',8]]as const)pair(k,false,oldM,0);
 arms.push(arm('again',true,-1,0,0,0,0),arm('restored',false,-1,0,0,0,0));live.root.visible=false;
 const allPins=live.groups.map(z=>Promise.all([z.stem,z.shape,z.spin,z.id].map(sha)));const hold=c.position.toArray();
 req(hold.every((z,i)=>z===pose[i])&&b.crown.geometry===g&&b.shadow.geometry===g&&b.crown.material===base&&b.shadow.material===shadow,'post epoch mismatch');
 frames.push({distanceM:d,aperture:aview,companion:!!(j%2),threshold:rank,f:{...f},origin:orig,pose,matrixP:P,matrixV:V,matrixWorld:b.crown.matrixWorld.elements.slice(),metric,original:rr.original,total:rr.total,revision:rr.revision,atlas:[img.naturalWidth,img.naturalHeight],versions:info,sun:sunVec,near,far,reg,binding,triple:triplets[aview],artPrograms:live.programs,template:live.pins,attributeVersions:typedVersions,
   armNames:arms.map(q=>q.name),newAttributeDigest:Promise.all(allPins),seal:Promise.all([sha(e),sha(leafVertex),sha(leafFragment),sha(p),sha(u),sha(a),sha(h),sha(hg),sha(shadow.vertexShader),sha(shadow.fragmentShader)]),arms});return true;
 }catch(e){if(live)live.root.visible=false;fault=String(e);return drew;}
}
Object.assign(window,{__princeWoodlandStockState:()=>state,__princeWoodlandStockFrames:frames});
