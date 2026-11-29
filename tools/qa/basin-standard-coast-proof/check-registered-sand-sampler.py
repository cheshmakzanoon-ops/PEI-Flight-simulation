"""Actual neutral Basin Head frames, before candidate geometry promotion."""
import argparse,base64,functools,io,http.server,importlib.util,json,shutil,subprocess,tempfile,threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
p=argparse.ArgumentParser()
for n in ('checkout','deps','out'):p.add_argument('--'+n,type=Path,required=True)
p.add_argument('--chromium',required=True);p.add_argument('--cases',default='candidate')
p.add_argument('--reference',required=True,type=Path);a=p.parse_args()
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
   const sandReturn='return mix(col,pale,min(1.,valid*1.13)*gate*.90*basinSandGain);';
   const sandSurface=m.isShaderMaterial&&m.fragmentShader.split(sandReturn).length===2;
   const key=basinWitness.arm;
   if((model==='bridge'||model==='cannery'||insetWater||sandSurface)&&typeof key==='string'&&key.startsWith((insetWater?'wet':sandSurface?'sand':model)+':')){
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
      if(sandSurface){
       const end='#include <colorspace_fragment>';
       if(original.fragmentShader.split(end).length!==2)throw Error('sand sampler marker terminal');
       picked.uniforms=original.uniforms;
       picked.fragmentShader='bool qaSandApplied=false;'+original.fragmentShader
        .replace(sandReturn,'qaSandApplied = min(1.,valid*1.13)*gate*.90*basinSandGain>0.;'+sandReturn)
        .replace(end,end+'\\n if(qaSandApplied)gl_FragColor.rgb=vec3('+level+');');
      }else if(insetWater){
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
  const [x0,z0]=basinWitness.start,d=Math.hypot(f.x-x0,f.z-z0),k=[318].find(n=>d>=n&&!basinWitness.frames[n]);
  if(k!==undefined){
   const g=renderer.getContext();
   basinWitness.frames[k]={d,xyz:[f.x,f.y,f.z],simulationTime:f.time,mode:ui.mode,view,
    sceneClock:world.t.value,camera:camera.position.toArray(),worldToView:camera.matrixWorldInverse.elements.slice(),projection:camera.projectionMatrix.elements.slice(),
    raw:g.getError(),samples:g.getParameter(g.SAMPLES),dimensions:[g.drawingBufferWidth,g.drawingBufferHeight,renderer.getPixelRatio()],
    sand:basinSandStandard?.state??null,shore:cover.basin?.plan.id??null,bank:!!bankGround,actors:[!!basinFootbridge,!!basinCannery,!!basinWharf],
    palette:renderer.domElement.toDataURL(),roles:basinWitness.roles.slice(),totals:[renderer.info.render.calls, renderer.info.render.triangles],
    surface:world.surface(f.x,f.z),near:(world as any).byId.get('29-13')?.lod};
   const frame=basinWitness.frames[k],parts=(frame.arms={}),u=basinSandStandard?.uniforms.basinSandGain,stock=u?.value;
   const pose=basinWitness.reference,oldP=camera.projectionMatrix.clone(),oldI=camera.projectionMatrixInverse.clone(),
     oldX=camera.position.clone(),oldQ=camera.quaternion.clone(),clock=world.t.value,auto=camera.matrixWorldAutoUpdate;
   try{
    camera.position.fromArray(pose.camera);
    camera.quaternion.setFromRotationMatrix(new THREE.Matrix4().fromArray(pose.worldToView).invert());
    camera.projectionMatrix.fromArray(pose.projection);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();camera.matrixWorldAutoUpdate=false;camera.matrixWorldInverse.fromArray(pose.worldToView);
    world.t.value=12;
    for(const key of ['normal','sand-off','sand:0','sand:1','restore']){
     basinWitness.arm=key;if(u)u.value=key==='sand-off'?0:stock!;
     basinWitness.roles=[];renderer.render(scene,camera);
     parts[key]={image:renderer.domElement.toDataURL(),roles:basinWitness.roles.slice(),
      counts:[renderer.info.render.calls,renderer.info.render.triangles],err:g.getError()};
    }
    frame.registeredCamera=camera.matrixWorldInverse.elements.slice();
   }finally{
    if(u)u.value=stock!;basinWitness.arm='normal';
    world.t.value=clock;camera.position.copy(oldX);camera.quaternion.copy(oldQ);
    camera.projectionMatrix.copy(oldP);camera.projectionMatrixInverse.copy(oldI);
    camera.matrixWorldAutoUpdate=auto;camera.updateMatrixWorld();
   }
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
  ref=json.loads(a.reference.read_text())['rows']['318']
  page.evaluate("([p,d])=>{window.basinWitness.start=p;window.basinWitness.reference=d;}",[start,ref])
  page.locator('button#start').click()
  page.wait_for_function('!!window.basinWitness?.frames[318]',timeout=180000)
  d=page.evaluate('()=>window.basinWitness.frames[318]')
  assert d['registeredCamera']==ref['worldToView'] and d['samples']==4 and not errors
  def take(img):return base64.b64decode(img.split(',',1)[1])
  A={}
  for k,v in d['arms'].items():
   raw=take(v.pop('image'));A[k]=np.asarray(Image.open(io.BytesIO(raw)).convert('RGBA'),dtype=np.int16)
   (a.out/('registered-'+k.replace(':','-')+'.png')).write_bytes(raw)
  shade=np.any(A['normal'][:,:,:3]!=A['sand-off'][:,:,:3],axis=2)
  role=np.any(A['sand:0'][:,:,:3]!=A['sand:1'][:,:,:3],axis=2)
  assert not (shade&~role).any() and np.array_equal(A['normal'],A['restore'])
  assert all(np.array_equal(A['normal'][:,:,3],img[:,:,3])for img in A.values()) and not any(v['err']for v in d['arms'].values())
  d.pop('palette')
  (a.out/'registered-sand-proof.json').write_text(json.dumps({'supportPixels':int(role.sum()),
       'shadePixels':int(shade.sum()),'shadeOutsideOriginalSignedSampler':int((shade&~role).sum()),'record':d},indent=2)+'\n')
  page.close()
a.out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory(prefix='pei-basin-witness-') as temp:
 work=Path(temp);stage(work)
 with (a.out/'build.log').open('w') as log:subprocess.run(['node',str(deps/'vite/bin/vite.js'),'build'],cwd=work,stdout=log,stderr=log,check=True)
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(work/'dist'))) as host,sync_playwright() as pw:
  threading.Thread(target=host.serve_forever,daemon=True).start()
  with pw.chromium.launch(executable_path=a.chromium,args=fx.FLAGS) as browser:
   run(browser,f'http://127.0.0.1:{host.server_port}')
