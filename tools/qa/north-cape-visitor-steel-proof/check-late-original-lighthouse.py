"""One independent same-frame genuine Lighthouse owner loss. CPU --prepare; never launch unless --run is explicit."""
from pathlib import Path
from hashlib import sha256
import argparse, base64, functools, http.server, importlib.util, json, shutil, subprocess, threading
from urllib.parse import urlsplit

c=argparse.ArgumentParser(description=__doc__)
c.add_argument('--checkout',type=Path,required=True);c.add_argument('--deps',type=Path,required=True)
c.add_argument('--stage',type=Path,required=True)
c.add_argument('--run',action='store_true')
c.add_argument('--chromium',type=Path);c.add_argument('--raw',type=Path)
a=c.parse_args()
root,deps,stage=(p.resolve() for p in [a.checkout,a.deps,a.stage])
assert root!=stage and root not in stage.parents
if a.run:assert a.chromium and a.raw
stock_files=['package.json','package-lock.json','tsconfig.json','index.html','vite.config.ts']
def hs(p):return sha256(p.read_bytes()).hexdigest()
def fixed():
 q=importlib.util.spec_from_file_location('review_fixed',root/'tools/qa/fixed-scenery.py')
 m=importlib.util.module_from_spec(q);q.loader.exec_module(m);return m
def fresh(q):
 q.mkdir(parents=True,exist_ok=True)
 assert not list(q.iterdir()),(str(q),'must use a fresh folder')
source_inject=r'''
 const lateLamp:any=(window as any).islandVisitorLateLampProof={paintID:0,calls:[],queue:[],start:null,pending:false,prior:null,fault:null,after:null,trusted:null};
 document.addEventListener('click',e=>{
  if((e.target as Element|null)?.closest?.('button#start'))
   lateLamp.trusted={trusted:e.isTrusted,priorMode:ui.mode,flightBefore:[f.x,f.y,f.z,f.time],
    ready:!!capeLightReadyDisplayed&&visitorShown,backing:[renderer.domElement.width,renderer.domElement.height],
    dpr:window.devicePixelRatio};
 },{capture:true});
 const lateLampBound=[-61176.34124825946,-62001.40112926205,-61167.541248259455,-61992.601129262046] as const;
 const lateLampDraw=renderer.renderBufferDirect,lateLampGL=renderer.getContext(),lateLampPrograms=new WeakMap<WebGLProgram,number>();
 let lateLampNextProgram=1;
 renderer.renderBufferDirect=function(c:any,s:any,g:any,m:any,o:any,k:any){
   const before=renderer.info.render.calls;
   const result=lateLampDraw.call(renderer,c,s,g,m,o,k);
   const issued=renderer.info.render.calls-before;
   if(c!==camera||s!==scene||!lateLamp.start)return result;
   let role=o===(buildings as any)?.meshes?.get('q2232')?'visitor':
     o.name==='North Cape tower, authored timber and gallery'?'solid':
     o.name==='North Cape tower, illustrative lantern glazing'?'pane':
     o===lateLamp.ground?'ground':'';
   lateLamp.queue.push([o.id,g.id,m.id,k?.start??-1,k?.count??-1,issued]);
   if(!role)return result;
   const p=lateLampGL.getParameter(lateLampGL.CURRENT_PROGRAM) as WebGLProgram|null;
   let program=p?lateLampPrograms.get(p):undefined;
   if(p&&!program){program=lateLampNextProgram++;lateLampPrograms.set(p,program);}
   if(issued!==1||!p||!lateLampGL.isProgram(p)||!lateLampGL.getProgramParameter(p,lateLampGL.LINK_STATUS))throw Error('no exact linked real direct submission '+role);
   lateLamp.calls.push({role,object:o.id,geometry:g.id,material:m.id,program,
    count:g.index?.count??g.attributes.position.count,issued,
    visitorCoat:role==='visitor'&&typeof m.fragmentShader==='string'&&m.fragmentShader.includes('ncVisitorFinish')});
   return result;
 };
'''
before_real_outer=r'''
    else if(capeLightPreview){
     if(lateLamp.start&&lateLamp.pending&&!lateLamp.fault){
      const near=world.northCapeLightGroundOwner(lateLampBound);
      if(ui.mode!=='flight'||SITES[activeSite].id!=='northcape-light-low'||view!==0||!near||
         capeLightPreview.phase!=='active'||visitorPhase!=='active'||!visitorSteel?.current())
       throw Error('late controlled fixture requires both actual leases immediately before the real outer paint');
      const g=near.mesh.geometry,copy=g.clone();
      const sameWords=(p:any,q:any)=>{
       if(!p||!q||p===q||p.array===q.array||p.array.constructor!==q.array.constructor||p.array.byteLength!==q.array.byteLength||
          p.itemSize!==q.itemSize||p.normalized!==q.normalized||p.count!==q.count)return false;
       const a=new Uint8Array(p.array.buffer,p.array.byteOffset,p.array.byteLength),
        b=new Uint8Array(q.array.buffer,q.array.byteOffset,q.array.byteLength);
       return a.every((v,i)=>v===b[i]);
      };
      const attrs=Object.keys(g.attributes).sort();
      if(copy===g||Object.keys(copy.attributes).length!==attrs.length||
         !attrs.every(k=>sameWords(g.getAttribute(k),copy.getAttribute(k)))||!sameWords(g.index,copy.index)||
         g.drawRange.start!==copy.drawRange.start||g.drawRange.count!==copy.drawRange.count)
       throw Error('fault clone must be bit-identical to the real active q5-0 typed geometry');
      lateLamp.fault={candidateBefore:visitorPhase,lampBefore:capeLightPreview.phase,
       originalSceneGeometry:g.id,replacementGeometry:copy.id,groundObject:near.mesh.id,attributeNames:attrs,
       bitsExact:true,prepaintTravel:Math.hypot(f.x-lateLamp.start[0],f.z-lateLamp.start[1]),
       priorRealPaints:lateLamp.paintID,pose:[f.x,f.y,f.z,f.time],phaseAfterSwap:capeLightPreview.phase};
      near.mesh.geometry=copy;
      lateLamp.ground=near.mesh;
      lateLamp.fault.phaseAfterSwap=capeLightPreview.phase;
      // Deliberately no phase setter, motion, viewport, alternate branch or synthetic renderer default.
     }
     capeLightPreview.render(renderer,camera,paintCapeWorld);
    }
'''
marker_after=r'''
 if(lateLamp.start&&ui.mode==='flight'&&SITES[activeSite].id==='northcape-light-low'&&view===0){
   const d=Math.hypot(f.x-lateLamp.start[0],f.z-lateLamp.start[1]);lateLamp.paintID++;
   const shot=()=>({raw:renderer.domElement.toDataURL(),stats:[renderer.info.render.calls,renderer.info.render.triangles],
    calls:lateLamp.calls.slice(),queue:lateLamp.queue.slice(),distance:d,id:lateLamp.paintID,phase:[capeLightPreview?.phase??null,visitorPhase],
    dpr:renderer.getPixelRatio(),samples:lateLampGL.getParameter(lateLampGL.SAMPLES),
    dimensions:[lateLampGL.drawingBufferWidth,lateLampGL.drawingBufferHeight],
    matrixP:camera.projectionMatrix.elements.slice(),matrixV:camera.matrixWorldInverse.elements.slice(),
    mode:ui.mode,position:[f.x,f.y,f.z,f.time],err:lateLampGL.getError()});
   if(!lateLamp.prior&&d>=286){
    lateLamp.prior=shot();lateLamp.pending=true;
   }else if(lateLamp.fault&&!lateLamp.after){
    const held=shot();
    lateLamp.calls=[];lateLamp.queue=[];renderer.render(scene,camera);const stock=shot();
    lateLamp.calls=[];lateLamp.queue=[];renderer.render(scene,camera);const repeat=shot();
    lateLamp.after={held,stock,repeat,draw:visitorDraw??null};
   }else if(lateLamp.after&&!lateLamp.exit&&d>=lateLamp.fault.prepaintTravel+45){
    lateLamp.exit=shot();
   }
 }
'''
def stage_source():
 fresh(stage)
 for n in stock_files:shutil.copyfile(root/n,stage/n)
 shutil.copytree(root/'src',stage/'src',ignore=shutil.ignore_patterns('__pycache__','.DS_Store'))
 shutil.copytree(root/'tools/art',stage/'tools/art',ignore=shutil.ignore_patterns('node_modules','__pycache__'))
 (stage/'public').symlink_to(root/'public',target_is_directory=True)
 (stage/'node_modules').symlink_to(deps,target_is_directory=True)
 fx=fixed();target=stage/'src/main.ts';t=target.read_text()
 original=hs(target)
 assert "if(capeLightPreview?.phase!=='active')" in t or "if(capeLightPreview?.phase !== 'active')" in t,t[t.index('const paintCapeWorld') :t.index('const clearCapeLightDispatch')]
 anchor=' const capeGL=renderer.getContext(),capeNative='
 t=fx.once(t,anchor,source_inject+anchor)
 anchor='    else if(capeLightPreview)capeLightPreview.render(renderer,camera,paintCapeWorld);'
 t=fx.once(t,anchor,before_real_outer)
 anchor=' const endRidge=world.beginKingsRidgeDraw(camera);'
 t=fx.once(t,anchor,' lateLamp.calls=[];lateLamp.queue=[];if(!lateLamp.fault)lateLamp.ground=world.northCapeLightGroundOwner(lateLampBound)?.mesh;\n'+anchor)
 target.write_text(fx.after_world_paint(t,marker_after))
 paths=[stage/n for n in stock_files]+list((stage/'src').rglob('*'))+list((stage/'tools/art').rglob('*'))
 source={str(p.relative_to(stage)):hs(p) for p in sorted(paths) if p.is_file()}
 manifest={'originalMain':original,'faultObserverMain':source['src/main.ts'],'sourceSHA256':source,'driver':hs(Path(__file__)),
   'touches':'Only stage main diagnostic observer, before original Light render; immutable typed replacement q5-0, official existing local assets, no roof geometry, input, other sources or public code writes.'}
 (stage/'SEALED-SOURCE.json').write_text(json.dumps(manifest,indent=2)+'\n')
 with (stage/'build.log').open('wb')as log:
  for argv in (['node',str(deps/'typescript/bin/tsc'),'-p','tsconfig.json'],
    ['node',str(deps/'vite/bin/vite.js'),'build']):
   subprocess.run(argv,cwd=stage,check=True,stdout=log,stderr=subprocess.STDOUT)
 build={str(p.relative_to(stage)):hs(p)for p in sorted((stage/'dist').rglob('*'))if p.is_file()}
 (stage/'SEALED-BUILD.json').write_text(json.dumps(build,indent=2)+'\n')
 print('PREPARED ONLY',hs(stage/'SEALED-SOURCE.json'),hs(stage/'SEALED-BUILD.json'),flush=True)

def run():
 from playwright.sync_api import sync_playwright
 from PIL import Image
 import numpy as np
 source=json.loads((stage/'SEALED-SOURCE.json').read_bytes())
 assert source['driver']==hs(Path(__file__)) and all(hs(stage/p)==h for p,h in source['sourceSHA256'].items())
 build=json.loads((stage/'SEALED-BUILD.json').read_bytes())
 assert all(hs(stage/p)==h for p,h in build.items())
 raw=a.raw.resolve();assert stage not in raw.parents and root not in raw.parents and raw!=stage and raw!=root
 fresh(raw)
 class Quiet(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 fx=fixed()
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(stage/'dist')))as server,sync_playwright() as pw:
  threading.Thread(target=server.serve_forever,daemon=True).start()
  with pw.chromium.launch(executable_path=str(a.chromium.resolve()),args=fx.FLAGS)as b:
   page=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);errors=[];requests=[]
   page.on('request',lambda e:requests.append(urlsplit(e.url).path))
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
   url=f'http://127.0.0.1:{server.server_address[1]}/?departure=northcape-light-low&northCapeVisitorSteel&diagnostics'
   page.goto(url,wait_until='domcontentloaded')
   page.wait_for_function("window.islandAirNorthCapeLightPreview?.phase==='ready'&&window.islandAirNorthCapeVisitorSteel?.shown===true&&window.islandAirDiagnostics?.mode==='dispatch'&&/ready/i.test(document.querySelector('#local-scenery')?.textContent??'')",timeout=170000)
   page.evaluate("""()=>{window.islandVisitorLateLampProof.start=[window.islandAirDiagnostics.x,window.islandAirDiagnostics.z]}""")
   page.locator('button#start').click()
   captureError=None
   try:
    page.wait_for_function('window.islandVisitorLateLampProof?.after?.held?.id>0',timeout=160000)
    page.wait_for_function('window.islandVisitorLateLampProof?.exit?.id>0',timeout=125000)
   except Exception as e:
    captureError=str(e)
   q=page.evaluate("""()=>{let z=window.islandVisitorLateLampProof;
    return Object.fromEntries(['start','trusted','prior','fault','after','exit'].map(k=>[k,z[k]??null]));}""")
   faults=q['fault'];prior=q['prior'];out=q['exit'];aft=q['after'] or {}
   h=aft.get('held');stock=aft.get('stock');repeat=aft.get('repeat')
   frames={k:f for k,f in {'before':prior,'held':h,'same-frame-original':stock,'repeat':repeat,'after-45m':out}.items() if f}
   images={}
   for k,f in frames.items():
    qPath=raw/f'{k}.png';qPath.write_bytes(base64.b64decode(f.pop('raw').split(',',1)[1],validate=True))
    f['pngSHA256']=hs(qPath)
    images[k]=np.array(Image.open(qPath).convert('RGBA'),copy=True)
   q['version']='visitor-late-actual-lighthouse-ground-1';q['errors']=errors;q['requests']=requests;q['captureError']=captureError
   q['sourceSeal']=hs(stage/'SEALED-SOURCE.json');q['buildSeal']=hs(stage/'SEALED-BUILD.json')
   (raw/'receipt-unadjudicated.json').write_text(json.dumps(q,indent=2)+'\n')
   assert not captureError and len(frames)==5 and not errors
   assert q['start']==[-60641.941248259536,-61909.001129262324]
   assert q['trusted']['trusted'] and q['trusted']['priorMode']=='dispatch' and q['trusted']['ready']
   assert q['trusted']['backing']==[1080,700] and q['trusted']['dpr']==1
   assert [q['trusted']['flightBefore'][i] for i in (0,2)]==q['start']
   assert all(not f['err'] and f['dpr']==1 and f['samples']==4 and f['dimensions']==[1080,700] and f['mode']=='flight' for f in frames.values())
   assert all(m.shape==(700,1080,4) and np.array_equal(m[...,3],images['before'][...,3]) for m in images.values())
   assert 286<=prior['distance']<=292.5 and prior['phase']==['active','active']
   rows=lambda f,k:[r for r in f['calls']if r['role']==k]
   assert len(rows(prior,'solid'))==len(rows(prior,'pane'))==len(rows(prior,'visitor'))==len(rows(prior,'ground'))==1
   assert rows(prior,'visitor')[0]['visitorCoat'] and rows(prior,'visitor')[0]['count']==858
   assert all(faults[k]=='active' for k in ['candidateBefore','lampBefore','phaseAfterSwap']) and faults['bitsExact']
   assert faults['originalSceneGeometry']!=faults['replacementGeometry'] and rows(prior,'ground')[0]['geometry']==faults['originalSceneGeometry']
   assert faults['priorRealPaints']==prior['id']==h['id']-1 and h['distance']>prior['distance']
   for f in [h,stock,repeat,out]:
    assert f['phase']==['held','held'] and not rows(f,'solid') and not rows(f,'pane')
    assert len(rows(f,'visitor'))==len(rows(f,'ground'))==1 and rows(f,'visitor')[0]['count']==858 and not rows(f,'visitor')[0]['visitorCoat']
    assert rows(f,'ground')[0]['geometry']==faults['replacementGeometry'] and rows(f,'ground')[0]['object']==faults['groundObject']
   assert q['after']['draw'] is None or q['after']['draw']['substitutions']==0
   assert all(f['matrixP']==h['matrixP'] and f['matrixV']==h['matrixV'] and f['stats']==h['stats'] and f['position']==h['position'] and f['calls']==h['calls'] and f['queue']==h['queue'] for f in [stock,repeat])
   assert all(np.array_equal(images[n],images['held']) for n in ['same-frame-original','repeat'])
   assert out['distance']>=faults['prepaintTravel']+45 and out['id']>h['id'] and out['position'][3]>h['position'][3]
   q['pass']=True
   (raw/'receipt.json').write_text(json.dumps(q,indent=2)+'\n')
   print('PASS',hs(raw/'receipt.json'),flush=True)
if a.run:run()
else:stage_source()
