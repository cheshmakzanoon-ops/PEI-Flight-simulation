"""Actual neutral Basin Head frames, before candidate geometry promotion."""
import argparse,base64,functools,io,http.server,importlib.util,json,shutil,subprocess,tempfile,threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
p=argparse.ArgumentParser()
for n in ('checkout','deps','out'):p.add_argument('--'+n,type=Path,required=True)
p.add_argument('--chromium',required=True);p.add_argument('--cases',default='stock,legacy');a=p.parse_args()
repo=a.checkout.resolve();deps=a.deps.resolve();a.out=a.out.resolve()
assert repo!=a.out and repo not in a.out.parents
sf=importlib.util.spec_from_file_location('fixed',repo/'tools/qa/fixed-scenery.py')
fx=importlib.util.module_from_spec(sf);sf.loader.exec_module(fx)
def stage(d):
 for n in ('index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts'):shutil.copy2(repo/n,d/n)
 shutil.copytree(repo/'src',d/'src')
 shutil.copytree(repo/'tools/art',d/'tools/art',ignore=shutil.ignore_patterns('node_modules','__pycache__'))
 (d/'public').symlink_to(repo/'public',target_is_directory=True)
 (d/'node_modules').symlink_to(deps,target_is_directory=True)
 target=d/'src/main.ts';s=target.read_text()
 q=' const capeGL=renderer.getContext(),capeNative='
 s=fx.once(s,q,"""
 const basinWitness=(window as any).basinWitness={frames:{},roles:[],start:null,arm:'normal'};
 const basinDelegate=renderer.renderBufferDirect,basinVariants=new WeakMap();
 renderer.renderBufferDirect=function(c:any,s:any,g:any,m:any,o:any,k:any){

  let model='';
  if(SITES[activeSite]?.id==='basin-head-low'&&ui.mode==='flight'&&view===0){
   let cursor=o;
   while(cursor&&cursor!==scene){if(cursor.name?.startsWith('Basin Head park footbridge'))model='bridge';
    if(cursor.name==='Historic Cannery at Basin Head')model='cannery';cursor=cursor.parent;}
   const tile=(world as any).byId.get('29-13');
   if(o===tile?.fine||o===tile?.coarse)model='original terrain';
   const insetWater=m.isShaderMaterial&&m.fragmentShader.includes('float basinShelter=BasinWetReach');
   const key=basinWitness.arm;
   if((model==='bridge'||model==='cannery'||insetWater)&&typeof key==='string'&&key.startsWith((insetWater?'wet':model)+':')){
     let set=basinVariants.get(m);if(!set)basinVariants.set(m,set=new Map());
     let picked=set.get(key);
     if(!picked){
      const original=m;
      const slots=original.isShaderMaterial?Object.values(original.uniforms).map((entry:any)=>entry.value)
       .filter((value:any)=>value?.isTexture).map((value:any)=>[value,value.version,value.source,value.source.version]):[];
      picked=original.isShaderMaterial?
       new THREE.ShaderMaterial().copy(Object.create(original,{uniforms:{value:{}}})):
       original.clone();
      if(slots.some(([tex,ver,source,sver]:any)=>tex.version!==ver||tex.source!==source||source.version!==sver))
       throw Error('detached Basin observer must not mutate the exact original texture owner');
      const level=key.endsWith(':1')?'1.':'0.';
      if(insetWater){
       const sample='vec2 inlet=basinChannelAt(p.xz);',end='#include <colorspace_fragment>';
       if(m.fragmentShader.split(sample).length!==2||m.fragmentShader.split(end).length!==2)throw Error('water native marker anchor');
       picked.uniforms=m.uniforms;
       picked.fragmentShader=m.fragmentShader.replace(sample,'float qaBeforeBasin=shore;'+sample)
       .replace(end,end+'\\n if(qaBeforeBasin>=0.&&shore<0.)gl_FragColor.rgb=vec3('+level+');');
      }else{
       const prior=m.onBeforeCompile;
       picked.customProgramCacheKey=()=>original.customProgramCacheKey()+'-observed-'+key;
       picked.onBeforeCompile=(shader:any,ctx:any)=>{
        prior.call(original,shader,ctx);const tail='#include <dithering_fragment>';
        if(shader.fragmentShader.split(tail).length!==2)throw Error('native actor material anchor');
        shader.fragmentShader=shader.fragmentShader.replace(tail,tail+'\\n gl_FragColor.rgb=vec3('+level+');');
       };
      }
      set.set(key,picked);
     }
     m=picked;
   }
   if(model){const ct=g.index?.count??g.attributes.position.count;
     basinWitness.roles.push({model,count:ct,name:o.name,mat:m.type,rawRole:!!g.attributes.surveyWeight});}
  }
  return basinDelegate.call(this,c,s,g,m,o,k);
 };"""+q)
 q=' const endRidge=world.beginKingsRidgeDraw(camera);'
 s=fx.once(s,q,' basinWitness.roles=[];\n'+q)
 s=fx.after_world_paint(s,"""
 if(SITES[activeSite]?.id==='basin-head-low'&&ui.mode==='flight'&&view===0&&basinWitness.start){
  const [x0,z0]=basinWitness.start,d=Math.hypot(f.x-x0,f.z-z0),k=[160,318,393,490].find(n=>d>=n&&!basinWitness.frames[n]);
  if(k!==undefined){
   const g=renderer.getContext();
   basinWitness.frames[k]={d,xyz:[f.x,f.y,f.z],simulationTime:f.time,mode:ui.mode,view,
    sceneClock:world.t.value,camera:camera.position.toArray(),worldToView:camera.matrixWorldInverse.elements.slice(),projection:camera.projectionMatrix.elements.slice(),
    raw:g.getError(),samples:g.getParameter(g.SAMPLES),dimensions:[g.drawingBufferWidth,g.drawingBufferHeight,renderer.getPixelRatio()],
    sand:basinSandStandard?.state??null,shore:cover.basin?.plan.id??null,bank:!!bankGround,actors:[!!basinFootbridge,!!basinCannery,!!basinWharf],
    palette:renderer.domElement.toDataURL(),roles:basinWitness.roles.slice(),totals:[renderer.info.render.calls, renderer.info.render.triangles],
    surface:world.surface(f.x,f.z),near:(world as any).byId.get('29-13')?.lod};
   const frame=basinWitness.frames[k],parts=(frame.arms={}),u=basinSandStandard?.uniforms.basinSandGain,stock=u?.value;
   try{
    for(const key of ['normal','sand-off','bridge:0','bridge:1','cannery:0','cannery:1','wet:0','wet:1','restore']){
     basinWitness.arm=key;if(u)u.value=key==='sand-off'?0:stock!;
     basinWitness.roles=[];renderer.render(scene,camera);
     parts[key]={image:renderer.domElement.toDataURL(),roles:basinWitness.roles.slice(),
      counts:[renderer.info.render.calls,renderer.info.render.triangles],err:g.getError()};
    }
   }finally{if(u)u.value=stock!;basinWitness.arm='normal';}
  }
 }
 """)
 target.write_text(s)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def run(browser,url):
 for case in a.cases.split(','):
  page=browser.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);requests=[];errors=[]
  page.on('request',lambda e:requests.append(urlsplit(e.url).path) if '/world/' in e.url else None)
  page.on('pageerror',lambda e:(errors.append(str(e)),print('page error',str(e),flush=True)))
  page.on('console',lambda e:(errors.append(e.text),print('console error',e.text[:2500],flush=True)) if e.type=='error' else None)
  tail={'stock':'','legacy':'&basinChannel','candidate':'&basinStandardCoast'}[case]
  page.goto(url+'/?departure=basin-head-low&diagnostics'+tail,wait_until='domcontentloaded')
  page.wait_for_function("window.islandAirDiagnostics?.site==='basin-head-low'&&window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.detail?.ready>0&&window.islandAirDiagnostics?.detail?.loading===0",timeout=160000)
  if case=='candidate':
   page.wait_for_function("window.islandAirBasinStandardCoast?.phase==='ready'&&window.islandAirBasinStandardCoast.lod===112&&/ready/i.test(document.querySelector('#local-scenery')?.textContent??'')",timeout=85000)
  start=page.evaluate("""()=>[window.islandAirDiagnostics.x,window.islandAirDiagnostics.z]""")
  page.evaluate('(xz)=>window.basinWitness.start=xz',start)
  page.locator('button#start').click()
  save=a.out/case;save.mkdir(exist_ok=True)
  cases={}
  for target in (160,318,393,490):
   page.wait_for_function('(n)=>!!window.basinWitness?.frames[n]',arg=target,timeout=120000)
   f=page.evaluate('(n)=>window.basinWitness.frames[n]',target)
   def get(img):return base64.b64decode(img.split(',',1)[1])
   def rgba(a):return np.asarray(Image.open(io.BytesIO(a)).convert('RGBA'),dtype=np.int16)
   raw=get(f.pop('palette'))
   (save/f'{target}-stock-or-live.png').write_bytes(raw)
   A={}
   for name,part in f['arms'].items():
    arm=get(part.pop('image'));A[name]=rgba(arm)
    (save/f'{target}-{name.replace(":","-")}.png').write_bytes(arm)
   original=rgba(raw)
   dif=lambda x,y:np.max(np.abs(x[:,:,:3]-y[:,:,:3]),axis=2)
   rs={k:int((dif(A[k+':0'],A[k+':1'])>0).sum())for k in ('bridge','cannery','wet')}
   wet_arg=np.abs(A['wet:1'][:,:,:3]-A['wet:0'][:,:,:3]);wet_full=(wet_arg>=250).all(axis=2)
   sand_change=dif(A['normal'],A['sand-off'])>0
   f['optical']={'actualMatchesNormal':bool(np.array_equal(original,A['normal'])),
      'normalRepeats':bool(np.array_equal(A['normal'],A['restore'])),
      'normalAlphaRetainedAllArms':all(np.array_equal(x[:,:,3],original[:,:,3])for x in A.values()),
      'signedScopePixels':rs,'sandRGBOverTwo':int((dif(A['normal'],A['sand-off'])>2).sum()),
      'fullyCoveredNewWetPixels':int(wet_full.sum()),'sandChangedOnFullyNewWet':int((wet_full&sand_change).sum())}
   print('local scope',case,target,f['optical'],{k:v['err'] for k,v in f['arms'].items()},flush=True)
   assert f['optical']['normalRepeats'] and f['optical']['normalAlphaRetainedAllArms'] and all(not v['err'] for v in f['arms'].values())
   count={k:0 for k in ('bridge','cannery','original terrain')}
   for row in f['roles']:count[row['model']]+=1
   assert f['dimensions']==[1080,700,1] and f['samples']==4 and not f['raw'] and not errors and target<=f['d']<=target+6.5
   assert count['original terrain']==1 and not f['actors'][-1]
   cases[str(target)]={**f,'observedDraws':count}
   (save/'moving-receipt.json').write_text(json.dumps({'case':case,'start':start,'rows':cases,'requests':requests,'errors':errors},indent=2)+'\n')
   print(case,target,{k:v for k,v in f.items()if k not in ('roles','projection','worldToView')},count,flush=True)
  if case=='stock':assert all(not q['bank'] and not q['shore'] and q['sand'] for q in cases.values())
  if case=='legacy':assert all(q['bank'] and q['shore'] and q['sand'] is None for q in cases.values())
  if case=='candidate':
   assert all(q['bank'] and q['shore'] and q['sand']['active'] and q['optical']['actualMatchesNormal']
              and not q['optical']['sandChangedOnFullyNewWet'] for q in cases.values()),cases
   for k in ('318','393'):
    assert cases[k]['optical']['sandRGBOverTwo']>=15 and all(n>0 for n in cases[k]['optical']['signedScopePixels'].values()),cases[k]
  page.close()
a.out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory(prefix='pei-basin-witness-') as temp:
 work=Path(temp);stage(work)
 with (a.out/'build.log').open('w') as log:subprocess.run(['node',str(deps/'vite/bin/vite.js'),'build'],cwd=work,stdout=log,stderr=log,check=True)
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(work/'dist'))) as host,sync_playwright() as pw:
  threading.Thread(target=host.serve_forever,daemon=True).start()
  with pw.chromium.launch(executable_path=a.chromium,args=fx.FLAGS) as browser:
   run(browser,f'http://127.0.0.1:{host.server_port}')
