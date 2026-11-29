import * as T from 'three';
/** Original-only finite window filter; no measured or edited roof. */
export const CHARTS = [
  {row:48,first:3177,end:3225,tags:[67,67,67,67,65,71,95,71]},
  {row:168,first:10896,end:10920,tags:[44,59,63,35]},
] as const;
export type Phase='off'|'on'|'eligibleA'|'eligibleB'|'keptA'|'keptB'|'roleA'|'roleB'|'repeat'|'gainHalf'|'gainFull';
const name='oldStockWindowTag',marker='oldStockWindowProbe',id='oldStockChartId';
const v=(...x:number[])=>'vec4('+x.join(',')+')';
const x0=v(.17,.145,.135,.465),x1=v(.79,.815,.84,.495),y0=v(.23,.19,.81,.25),y1=v(.82,.24,.86,.80);
const header='flat varying highp int '+name+','+id+';\n'+CHARTS.map((q,i)=>'const int oldStockChart'+i+'['+q.tags.length+']=int['+q.tags.length+']('+q.tags.join(',')+');').join('\n')+'\n';
const set=name+'=0;'+id+'=-1;'+CHARTS.map((q,i)=>'if(gl_VertexID>='+q.first+'&&gl_VertexID<'+q.end+'){int j=(gl_VertexID-'+q.first+')/6;'+name+'=oldStockChart'+i+'[j];'+id+'=j+'+(i?8:0)+';}').join('');
const channels=[['x','glass'],['y','reveal'],['z','sill'],['w','mullion']];
const hit=(p:string,s:string)=>'hit'+p+'.'+s;
const reduce=channels.map(([k,t])=>'if('+hit('X',k)+'&&'+hit('Y',k)+'){'+t+'*=keep;'+marker+'=2.;}').join('\n');
const surviving=channels.map(([k])=>'('+hit('X',k)+'&&'+hit('Y',k)+')').join('||');
const fit=[
 'vec2 oldDW=max(fwidth(grid),vec2(.001));',
 'if('+name+'>0&&max(oldDW.x,oldDW.y)<.20){',
 'ivec2 cell=ivec2(floor(grid));vec2 local=fract(grid);',
 'int wanted='+name+'>>5,mask='+name+'&31;',
 'bool chosen=false;if(cell.x>=0&&cell.x<5&&cell.y==wanted)chosen=(mask&(1<<cell.x))!=0;',
 'vec2 lo=local-.5*oldDW,hi=local+.5*oldDW;',
 'bvec4 hitX=lessThan(vec4(lo.x),'+x1+');',
 'hitX=bvec4('+channels.map(([k])=>'hitX.'+k+'&&hi.x>'+x0+'.'+k).join(',')+');',
 'bvec4 hitY=lessThan(vec4(lo.y),'+y1+');',
 'hitY=bvec4('+channels.map(([k])=>'hitY.'+k+'&&hi.y>'+y0+'.'+k).join(',')+');',
 'if(chosen){float keep=1.-oldStockWindowGain*(1.-smoothstep(.14,.20,max(oldDW.x,oldDW.y)));'+reduce+'}',
 'else if('+surviving+')'+marker+'=1.;','}'
].join('\n');
export function originalOpeningMaterial(old:T.ShaderMaterial,phase:Phase){
 if(old.transparent||!old.depthWrite||!old.depthTest||old.side!==T.DoubleSide||!old.visible||old instanceof T.RawShaderMaterial)
  throw Error('unknown original stock drawing state');
 const a='void main(){vec4 p=modelMatrix*vec4(position,1.);', b='void main(){\n #include <logdepthbuf_fragment>',
  m='float mullion=band(grid.x,.465,.495)*band(grid.y,.25,.80);',c='#include <tonemapping_fragment>';
 const v0=old.vertexShader,f0=old.fragmentShader;
 if(v0.split(a).length!==2||[b,m,c].some(e=>f0.split(e).length!==2))throw Error('stock model shader changed');
 const q=new T.ShaderMaterial().copy(Object.create(old,{uniforms:{value:{}}})as T.ShaderMaterial);
 q.uniforms={...old.uniforms,oldStockWindowGain:{value:['on','repeat','gainFull'].includes(phase)?1:phase==='gainHalf'?.5:0}};
 q.onBeforeCompile=old.onBeforeCompile;q.customProgramCacheKey=()=>old.customProgramCacheKey()+';stock-window-probe/1/'+phase;
 q.vertexShader=header+v0.replace(a,a.replace('vec4 p=',set+'vec4 p='));
 q.fragmentShader='uniform float oldStockWindowGain;\nflat varying highp int '+name+','+id+';\n'+
  f0.replace(b,b+'\n float '+marker+'=0.;').replace(m,m+fit);
 if(phase==='gainHalf'||phase==='gainFull'){
  q.fragmentShader=q.fragmentShader.replace('1.-oldStockWindowGain*(1.-smoothstep(.14,.20,max(oldDW.x,oldDW.y)))','1.-oldStockWindowGain');
 }
 if(phase==='roleA'||phase==='roleB'){
  // Independent signed-window role continues through the old fade cutoff.
  // Full coverage is identified by complementary exact R endpoints.
  q.fragmentShader=q.fragmentShader.replace('&&max(oldDW.x,oldDW.y)<.20','');
  q.fragmentShader=q.fragmentShader.replace(
   'if(chosen){float keep=', 'if(chosen&&('+surviving+')){'+
   'float w=max(oldDW.x,oldDW.y);float code=w<=.14?floor(29.*w/.14):w<.20?'+
   '30.+floor(169.*(w-.14)/.06):200.+floor(55.*clamp((w-.20)/.20,0.,1.));'+
   'gl_FragColor=vec4('+(phase==='roleA'?'1.':'0.')+',float(1+5*'+id+'+cell.x)/255.,code/255.,1.);return;}'+
   'if(chosen){float keep=');
 }else if(phase.endsWith('A')||phase.endsWith('B')){
  const k=phase.startsWith('eligible')?'2.':'1.';
  q.fragmentShader=q.fragmentShader.replace(c,'if('+marker+'=='+k+'){gl_FragColor=vec4(1.,'+(phase.endsWith('A')?'1.,0.':'0.,1.')+',1.);return;}\n'+c);
 }
 return q;
}
