/** Small deterministic self-contained glTF and geometry-based comparison.
 * Existing repository meshes only. No photos, app, browser or renderer. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync as write} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {makeJoinedRoof,GLASS_ROLE,VROLE,chart,depth} from './src/joined-roof.ts';
import {validate} from './validate.mjs';
const H=b=>createHash('sha256').update(b).digest('hex');
const baseDir='out/';
const report=[];
const save=(name,data)=>{
 const b=Buffer.from(data);write(baseDir+name,b);
 report.push({name,bytes:b.length,sha256:H(b)});
};
const f32=a=>Buffer.from(Float32Array.from(a).buffer),u16=a=>Buffer.from(Uint16Array.from(a).buffer);
const crc=Uint32Array.from({length:256},(_,i)=>{
 let c=i;for(let b=0;b<8;b++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);return c;
});
const chunk=(tag,b)=>{
 const a=Buffer.alloc(8);a.writeUInt32BE(b.length);a.write(tag,4,4,'ascii');
 let c=0xffffffff;for(const d of [Buffer.from(tag),b])for(const x of d)c=(c>>>8)^crc[(c^x)&255];
 const k=Buffer.alloc(4);k.writeUInt32BE((c^0xffffffff)>>>0);
 return Buffer.concat([a,b,k]);
};
const width=128,height=128,header=Buffer.alloc(13),sceneTexture=Buffer.alloc(height*(width*3+1));
header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fade=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const f=x=>x-Math.floor(x);
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const u=(x+.5)*4/width,v=(y+.5)*4/height,j=Math.floor(v),xx=u+(j%2)*.48,i=Math.floor(xx)%4;
 const local=(Math.sin((i*10+j*7+1)*9.13)+Math.sin((i*1+j*19+5)*1.08))*.5;
 const edge=1-fade(.007,.060,Math.min(f(xx),1-f(xx))),lap=1-fade(.014,.073,f(v));
 const speck=Math.sin(2*Math.PI*x/width*24+Math.cos(2*Math.PI*y/height*21)*1.4)*Math.cos(2*Math.PI*y/height*21+Math.sin(2*Math.PI*x/width*15)*1.0);
 const val=Math.round(241+local*7-edge*5-lap*7+speck*1.3),at=y*(width*3+1)+1+x*3;
 sceneTexture.fill(val,at,at+3);
}
const shingles=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(sceneTexture,{level:9})),chunk('IEND',Buffer.alloc(0))]);
const comp=(r)=>r<=1?0:r===VROLE.flashing?2:r===GLASS_ROLE?3:1;
const vecMin=a=>[0,1,2].map(i=>Math.min(...a.filter((_,j)=>j%3===i)));
const vecMax=a=>[0,1,2].map(i=>Math.max(...a.filter((_,j)=>j%3===i)));
const materials=[
 {name:'Original muted shingle palette / small invented periodic tile',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.94}},
 {name:'Opaque painted casings, edge and trims',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.9}},
 {name:'Subtle weathered flashing on joint',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.79}},
 {name:'Recessed opaque backed glass',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.58}}
];
function glb(faces,extras,name,hipWords){
 const views=[],accessors=[],chunks=[];let len=0;
 const buffer=(b,target)=>{
  const pad=(4-len%4)%4;if(pad){chunks.push(Buffer.alloc(pad));len+=pad;}
  const view={buffer:0,byteOffset:len,byteLength:b.length};
  if(target)view.target=target;views.push(view);chunks.push(b);len+=b.length;
  return views.length-1;
 };
 const accessor=(data,componentType,unit,target,arity={})=>{
  const type=unit===1?'SCALAR':'VEC'+unit;
  const b=componentType===5123?u16(data):f32(data);
  accessors.push({bufferView:buffer(b,target),byteOffset:0,componentType,type,count:data.length/unit,...arity});
  return accessors.length-1;
 };
 const prim=[];
 for(let m=0;m<materials.length;m++){
  const rows=faces.filter(f=>comp(f.v[0].role)===m);
  if(!rows.length)continue;
  const positions=[],normals=[],colors=[],uvs=[],idx=[],seen=new Map();
  for(const f of rows)for(const v of f.v){
   const uv=m===0?[v.uv[0]/(4*.324),v.uv[1]/(4*.148)]:v.uv;
   const k=[...v.p,...v.n,...v.c,...uv].map(Math.fround).join(',');let i=seen.get(k);
   if(i===undefined){
    i=positions.length/3;seen.set(k,i);positions.push(...v.p.map(Math.fround));normals.push(...v.n);
    colors.push(...v.c);uvs.push(...uv);
   }
   idx.push(i);
  }
  assert(idx.length%3===0&&positions.length/3<65536);
  if(m===0){
   const first=f32(idx.slice(0,18).flatMap(i=>positions.slice(i*3,i*3+3)));
   assert.equal(H(first),hipWords);
  }
  prim.push({attributes:{
   POSITION:accessor(positions,5126,3,34962,{min:vecMin(positions),max:vecMax(positions)}),
   NORMAL:accessor(normals,5126,3,34962),COLOR_0:accessor(colors,5126,3,34962),
   ...(m===0?{TEXCOORD_0:accessor(uvs,5126,2,34962)}:{})
  },indices:accessor(idx,5123,1,34963,{min:[Math.min(...idx)],max:[Math.max(...idx)]}),material:m,mode:4});
 }
 const image=buffer(shingles,undefined),pad=(4-len%4)%4;
 if(pad){chunks.push(Buffer.alloc(pad));len+=pad;}
 const body={asset:{version:'2.0',generator:'Island Air PEI / original detached roof model utility'},scene:0,
  scenes:[{name:'Unplaced comparative study',nodes:[0]}],nodes:[{mesh:0,name}],
  meshes:[{name,primitives:prim}],materials,accessors,bufferViews:views,
  buffers:[{byteLength:len}],textures:[{source:0,sampler:0}],
  samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],
  images:[{bufferView:image,mimeType:'image/png',name:'Original generated shingle tone; not source image'}],extras};
 const j=Buffer.from(JSON.stringify(body)),q=(4-j.length%4)%4,fullJ=Buffer.concat([j,Buffer.alloc(q,0x20)]);
 const out=Buffer.alloc(28);out.writeUInt32LE(0x46546c67);out.writeUInt32LE(2,4);out.writeUInt32LE(28+fullJ.length+len,8);
 out.writeUInt32LE(fullJ.length,12);out.writeUInt32LE(0x4e4f534a,16);
 out.writeUInt32LE(len,20);out.writeUInt32LE(0x004e4942,24);
 return Buffer.concat([out.subarray(0,20),fullJ,out.subarray(20),...chunks]);
}
const detail=makeJoinedRoof('near'),before=[...detail.oldRoof,...detail.oldDormer.filter(x=>detail.oldCaseParts.includes(x.part))];
const after=detail.structural;
for(const quality of ['near','mid']){
 const m=makeJoinedRoof(quality),control=m.oldOverlay,joined=m.faces;
 const hipH=H(f32(m.oldRoof.slice(0,6).flatMap(f=>f.v.flatMap(v=>v.p))));
 for(const [state,faces]of [['overlay-control',control],['joined',joined]]){
  const tag='mclean-inn-'+quality+'-'+state;
  save(tag+'.glb',glb(faces,{scope:m.scope,tier:quality,mode:state,exactSixHipPositionSHA256:hipH,
   drawingNotMounted:true,meshParts:['Roof planes', 'Painted trim and old eave', 'Structural flashing', 'Opaque glazing'],
   archivalOverlaysMayInterpenetrate:state==='overlay-control',triangles:faces.length},tag,hipH));
 }
}
const pts=before.find(f=>f.origin==='dormer-1'&&f.v[0].role===GLASS_ROLE);
const glass=before.filter(f=>f.origin==='dormer-1'&&f.v[0].role===GLASS_ROLE).flatMap(f=>f.v.map(v=>chart(v.p)[0]));
const s=(Math.min(...glass)+Math.max(...glass))/2;
assert(pts&&Number.isFinite(s));
const section=(fs)=>{
 const out=[];
 const seen=new Set();
 for(const tri of fs){
  const line=[];
  for(let i=0;i<3;i++){
   const a=tri.v[i].p,b=tri.v[(i+1)%3].p,xa=chart(a)[0]-s,xb=chart(b)[0]-s;
   if((xa>0)===(xb>0))continue;
   const t=xa/(xa-xb),d=depth(a)+(depth(b)-depth(a))*t,y=a[1]+(b[1]-a[1])*t;
   line.push([d,y]);
  }
  if(line.length!==2||Math.hypot(line[0][0]-line[1][0],line[0][1]-line[1][1])<=2e-7)continue;
  const k=line.map(v=>v.map(x=>x.toFixed(6)).join(',')).sort().join('|');
  if(seen.has(k))continue;
  seen.add(k);out.push({role:tri.v[0].role,line});
 }
 return out;
};
const controls=[section(before),section(after)];
const vxy=(d,y,base)=>[base+43+(d+.19)*456,129+(-y-.13)*200];
const palette=(r)=>{
 if(r===GLASS_ROLE)return '#60c9cc';if(r===VROLE.flashing)return '#ffd076';if(r===VROLE.cheek)return '#d1ae79';
 return r<=1?'#879ca7':r===VROLE.dormerBase?'#ee896c':'#dfe7e6';
};
function sectionSVG(sets){
 const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
 const label=(x,y,s,txt,fill='#dce6e6',b='normal')=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-size="'+s+'" font-weight="'+b+'">'+txt+'</text>';
 const line=(a,b,c,w,d='')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+c+'" stroke-width="'+w+'" '+d+'/>';
 const header='<svg xmlns="http://www.w3.org/2000/svg" width="1260" height="540" viewBox="0 0 1260 540"><g font-family="system-ui, sans-serif">';
 let x0=header+rect(0,0,1260,540,'#17232b');
 x0+=label(29,37,23,'McLean House Inn · through the first arched dormer','#f0eeeb','bold');
 x0+=label(30,63,13,'Same 3D geometry section and scale • old overlay versus physical roof join • not an in-game view');
 for(const [i,x]of [36,649].entries()){
  x0+=rect(x,82,543,388,'#202e37');
  x0+=label(x+18,108,17,i?'Joined physical case':'Previous closed overlay','#fff','bold');
  const a0=vxy(-.19,-.13,x),a1=vxy(.86,-1.62,x);
  x0+='<defs><clipPath id="cut'+i+'"><rect x="'+a0[0]+'" y="'+a0[1]+'" width="'+(a1[0]-a0[0])+'" height="'+(a1[1]-a0[1])+'"/></clipPath></defs>';
  for(let xi=0;xi<5;xi++){
   const a=vxy(xi*.20,-.13,x),b=vxy(xi*.20,-1.62,x);
   x0+=line(a,b,'#3f515b',.7)+label(b[0]-10,441,10,(xi*.20).toFixed(2),'#a1b3bb');
  }
  x0+='<g clip-path="url(#cut'+i+')">';
  for(const s of sets[i]){
   const [p,q]=s.line;
   const a=vxy(...p,x),b=vxy(...q,x);
   x0+=line(a,b,palette(s.role),s.role===GLASS_ROLE?3.6:2.4,s.role===VROLE.dormerBase?'stroke-dasharray="6 4"':'');
  }
  x0+='</g>';
  x0+=label(x+18,458,12,i?'Glass and trim unchanged. The front case meets the original bell.':'Salmon dashes show the old front case and back through the gray roof.');
  x0+=label(x+399,420,10,'front depth (m) →','#a1b3bb');
 }
 x0+=label(38,503,13,'Cyan: opaque glass backing','#60c9cc');
 x0+=label(298,503,13,'Gold: 32 mm flashed collar on the physical cut','#ffd076');
 x0+=label(697,503,13,'Gray: original bell; hip untouched; no ground/placement claim.');
 return x0+'</g></svg>';
}
save('mclean-inn-joined-section.svg',sectionSVG(controls));
save('SECTION-CUT.json',JSON.stringify({scope:'True 3D cut through known local front axis; no surveyed dormer placement.',
 chartS:s,diagramPlotDepthM:[-.19,.86],diagramPlotY:[-1.62,-.13],control:controls[0],joined:controls[1]},null,2)+'\n');
const verification=['near','mid'].map(validate);
assert(verification.every(x=>x.joinedStructural.connectedBodies===1&&x.recessedPane.exactFirstHitsRetained>40));
write(baseDir+'ARTIFACTS.json',JSON.stringify({
 scope:'Exact old detached control vs joined archetype, artifact-only. New periodic texture and collar are original, no third-party image or app mount.',
 artifacts:report,units:'metres in the existing relative structure frame, modeled analytical cut zero',verification
},null,2)+'\n');
console.log(JSON.stringify(report,null,2));
