"""Actual neutral Basin Head frames, before candidate geometry promotion."""
import argparse,base64,functools,http.server,importlib.util,json,shutil,subprocess,tempfile,threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
for n in ('checkout','deps','out'):p.add_argument('--'+n,type=Path,required=True)
p.add_argument('--chromium',required=True);p.add_argument('--cases',default='stock,candidate');p.add_argument('--reference',type=Path,required=True);a=p.parse_args()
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
 const basinWitness=(window as any).basinWitness={frames:{},roles:[],start:null};
 const basinDelegate=renderer.renderBufferDirect;
 renderer.renderBufferDirect=function(c:any,s:any,g:any,m:any,o:any,k:any){
  const result=basinDelegate.call(this,c,s,g,m,o,k);
  if(SITES[activeSite]?.id==='basin-head-low'&&ui.mode==='flight'&&view===0){
   let cursor=o,model='';
   while(cursor&&cursor!==scene){if(cursor.name?.startsWith('Basin Head park footbridge'))model='bridge';
    if(cursor.name==='Historic Cannery at Basin Head')model='cannery';cursor=cursor.parent;}
   const tile=(world as any).byId.get('29-13');
   if(o===tile?.fine||o===tile?.coarse)model='original terrain';
   if(model){const ct=g.index?.count??g.attributes.position.count;
     basinWitness.roles.push({model,count:ct,name:o.name,mat:m.type,rawRole:!!g.attributes.surveyWeight});}
  }
  return result;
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
   const pick=basinWitness.reference?.[k];
   if(pick){
    // Diagnostic comparison only; the genuinely played frame was already copied.
    // Keep rendering inputs within the same actual trajectory window.
    const oldP=camera.projectionMatrix.clone(),oldI=camera.projectionMatrixInverse.clone(),oldX=camera.position.clone(),
     oldQ=camera.quaternion.clone(),visible=aircraft.root.visible,clock=world.t.value,oldAuto=camera.matrixWorldAutoUpdate;
    try{
     camera.position.fromArray(pick.camera);
     camera.quaternion.setFromRotationMatrix(new THREE.Matrix4().fromArray(pick.worldToView).invert());
     camera.projectionMatrix.fromArray(pick.projection);
     camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
     camera.updateMatrixWorld();camera.matrixWorldAutoUpdate=false;camera.matrixWorldInverse.fromArray(pick.worldToView);
     aircraft.root.visible=false;world.t.value=12;
     renderer.render(scene,camera);
     const same=renderer.domElement.toDataURL(),n=renderer.info.render;
     renderer.render(scene,camera);
     basinWitness.frames[k].registeredDiagnostic={image:same,matchingRepeat:renderer.domElement.toDataURL()===same,
      submitted:[n.calls,n.triangles],camera:camera.position.toArray(),sceneClock:world.t.value,
      placement:camera.matrixWorldInverse.elements.slice(),noAircraft:true};
    }finally{
     world.t.value=clock;camera.position.copy(oldX);camera.quaternion.copy(oldQ);
     camera.projectionMatrix.copy(oldP);camera.projectionMatrixInverse.copy(oldI);
     aircraft.root.visible=visible;camera.matrixWorldAutoUpdate=oldAuto;camera.updateMatrixWorld();
    }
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
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
  tail={'stock':'','legacy':'&basinChannel','candidate':'&basinStandardCoast'}[case]
  page.goto(url+'/?departure=basin-head-low&diagnostics'+tail,wait_until='domcontentloaded')
  page.wait_for_function("window.islandAirDiagnostics?.site==='basin-head-low'&&window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.detail?.ready>0&&window.islandAirDiagnostics?.detail?.loading===0",timeout=160000)
  start=page.evaluate("""()=>[window.islandAirDiagnostics.x,window.islandAirDiagnostics.z]""")
  ref=json.loads(a.reference.read_text())['rows']
  page.evaluate("([xz,ref])=>{window.basinWitness.start=xz;window.basinWitness.reference=ref;}",[start,ref])
  page.locator('button#start').click()
  save=a.out/case;save.mkdir(exist_ok=True)
  cases={}
  for target in (160,318,393,490):
   page.wait_for_function('(n)=>!!window.basinWitness?.frames[n]',arg=target,timeout=120000)
   f=page.evaluate('(n)=>window.basinWitness.frames[n]',target)
   (save/f'{target}-stock-or-live.png').write_bytes(base64.b64decode(f.pop('palette').split(',',1)[1]))
   diag=f['registeredDiagnostic'];(save/f'{target}-registered.png').write_bytes(base64.b64decode(diag.pop('image').split(',',1)[1]));assert diag['matchingRepeat'] and diag['noAircraft']
   count={k:0 for k in ('bridge','cannery','original terrain')}
   for row in f['roles']:count[row['model']]+=1
   assert f['dimensions']==[1080,700,1] and f['samples']==4 and not f['raw'] and not errors and target<=f['d']<=target+6.5
   assert count['original terrain']==1 and not f['actors'][-1]
   cases[str(target)]={**f,'observedDraws':count}
   (save/'moving-receipt.json').write_text(json.dumps({'case':case,'start':start,'rows':cases,'requests':requests,'errors':errors},indent=2)+'\n')
   print(case,target,{k:v for k,v in f.items()if k not in ('roles','projection','worldToView')},count,flush=True)
  if case=='stock':assert all(not q['bank'] and not q['shore'] and q['sand'] for q in cases.values())
  if case=='legacy':assert all(q['bank'] and q['shore'] and q['sand'] is None for q in cases.values())
  if case=='candidate':assert all(q['bank'] and q['shore'] and q['sand'] for q in cases.values())
  page.close()
a.out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory(prefix='pei-basin-witness-') as temp:
 work=Path(temp);stage(work)
 with (a.out/'build.log').open('w') as log:subprocess.run(['node',str(deps/'vite/bin/vite.js'),'build'],cwd=work,stdout=log,stderr=log,check=True)
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(work/'dist'))) as host,sync_playwright() as pw:
  threading.Thread(target=host.serve_forever,daemon=True).start()
  with pw.chromium.launch(executable_path=a.chromium,args=fx.FLAGS) as browser:
   run(browser,f'http://127.0.0.1:{host.server_port}')
