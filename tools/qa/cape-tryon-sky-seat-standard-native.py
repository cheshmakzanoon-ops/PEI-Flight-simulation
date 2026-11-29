#!/usr/bin/env python3
"""Replay the current combined Cape Tryon opt-in and physical renderer fallbacks."""
import argparse,base64,importlib.util,io,json
from pathlib import Path
import numpy as np
from PIL import Image
import functools,http.server,shutil,subprocess,tempfile,threading
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
for k in ('checkout','deps','out'):p.add_argument('--'+k,required=True,type=Path)
p.add_argument('--chromium',required=True)
p.add_argument('--case',choices=['standard','stock','legacy','wet','cold'],default='standard')
p.set_defaults(void_probe=False);a=p.parse_args()
sp=importlib.util.spec_from_file_location('fixed',a.checkout/'tools/qa/fixed-scenery.py')
fx=importlib.util.module_from_spec(sp);sp.loader.exec_module(fx)
def stage(repo,root,deps,unused):
 for name in ('index.html','package.json','package-lock.json','tsconfig.json'):
  shutil.copy2(repo/name,root/name)
 shutil.copytree(repo/'src',root/'src')
 shutil.copytree(repo/'tools/art',root/'tools/art',ignore=shutil.ignore_patterns('node_modules','__pycache__'))
 (root/'public').symlink_to(repo/'public',target_is_directory=True)
 (root/'node_modules').symlink_to(deps,target_is_directory=True)
 (root/'vite.config.ts').write_text("import {defineConfig} from 'vite'; export default defineConfig({base:'./',cacheDir:"+json.dumps(str(root/'cache'))+"});")
 j=root/'src/render/world.ts'
 j.write_text(fx.once(j.read_text(),
  'if(skyDiagnostic>.5){gl_FragColor=vec4(1.,0.,1.,1.);return;}',
  'if(skyDiagnostic>.5){gl_FragColor=skyDiagnostic>1.5?vec4(0.,1.,0.,1.):vec4(1.,0.,1.,1.);return;}'))
 # Only this disposable fixture allows the added sky diagnostic palette
 # at admission. Reverse its exact one-line source edit before hashing.
 seat=root/'src/render/cape-tryon-sky-seat.ts'
 code=seat.read_text()
 stage_pair="abi.map((text,i)=>textDigest(i===1?text.replace('if(skyDiagnostic>.5){gl_FragColor=skyDiagnostic>1.5?vec4(0.,1.,0.,1.):vec4(1.,0.,1.,1.);return;}','if(skyDiagnostic>.5){gl_FragColor=vec4(1.,0.,1.,1.);return;}'):text))"
 seat.write_text(fx.once(code,"[...this.skyAbi,...this.shoreAbi].map(textDigest)",stage_pair.replace("abi.map","[...this.skyAbi,...this.shoreAbi].map")))
 j=root/'src/main.ts';main=j.read_text()

 j.write_text(fx.after_world_paint(main,'''
  if(SITES[activeSite].id===__SITE__&&ui.mode==='flight'&&view===0){
   const result=(window as any).movingSeat??=((window as any).movingSeat={start:[f.x,f.z],rows:{}});
   const m=Math.hypot(f.x-result.start[0],f.z-result.start[1]);
   const k=[160,320].find(n=>m>=n&&!result.rows[n]);
   if(k!==undefined){
    const pal=(world as any).sky.material.uniforms.skyDiagnostic,gl=renderer.getContext(),native=world.capeTryonSkySeat;
    const stock=pal.value,actual=renderer.domElement.toDataURL();
    const realStats=[renderer.info.render.calls,renderer.info.render.triangles];
    const r=(add:boolean)=>{
     const end=add?native?.begin(camera):undefined;
     try{renderer.render(scene,camera);return {img:renderer.domElement.toDataURL(),
      stats:[renderer.info.render.calls,renderer.info.render.triangles],status:native?.state??'stock'};}
     finally{end?.();}
    };
    const take=(add:boolean)=>[0,1,2].map(n=>{pal.value=n;return r(add);});
    try{result.rows[k]={m,x:f.x,z:f.z,y:f.y,site:SITES[activeSite].id,view,actual,realStats,start:result.start,
      viewport:[renderer.domElement.width,renderer.domElement.height,renderer.getPixelRatio()],
      projection:camera.projectionMatrix.elements.slice(),worldToView:camera.matrixWorldInverse.elements.slice(),
      nativeEye:camera.position.toArray(),clockNow:now,capeWetState:world.capeWetState??null,
      actualState:native?.state??'stock',before:take(false),after:take(__PAIR__),rollback:take(false),
      err:gl.getError(),samples:gl.getParameter(gl.SAMPLES)};}
    finally{pal.value=stock;}
   }
  }'''.replace('__SITE__',json.dumps('harbour-low' if a.case=='cold' else 'cape-tryon-coast')).replace('__PAIR__','true' if a.case in ('standard','legacy','wet') else 'false')))
def img(d):return np.asarray(Image.open(io.BytesIO(base64.b64decode(d.split(',',1)[1]))).convert('RGBA'),dtype=np.int16)

def capture(a,browser,url):
 site='harbour-low' if a.case=='cold' else 'cape-tryon-coast'
 suffix={'standard':'','stock':'&stockCapeTryonSkySeat','legacy':'&capeTryonSkySeatReview','wet':'&capeTryonSkySeatReview&capeTryonWaterReview','cold':''}[a.case]
 page=browser.new_page(viewport={'width':860,'height':580},device_scale_factor=1)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 page.goto(url+'/?diagnostics&departure='+site+suffix,wait_until='domcontentloaded')
 page.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.detail?.ready>0&&window.islandAirDiagnostics?.detail?.loading===0",timeout=125000)
 cold=page.evaluate('()=>({site:window.islandAirDiagnostics.site,seat:window.islandAirDiagnostics.capeTryonSkySeat})')
 page.locator('button#start').click()
 out={}
 for k in (160,320):
  page.wait_for_function('(k)=>!!window.movingSeat?.rows[k]',arg=k,timeout=90000)
  d=page.evaluate('(k)=>window.movingSeat.rows[k]',k)
  before,after,rolled=[[img(x['img']) for x in d[phase]] for phase in ('before','after','rollback')]
  actual=img(d['actual'])
  old=np.max(np.abs(before[1][:,:,:3]-before[2][:,:,:3]),axis=2)
  new=np.max(np.abs(after[1][:,:,:3]-after[2][:,:,:3]),axis=2)
  changes=(before[0][:,:,:3]!=after[0][:,:,:3]).any(axis=2)
  strong=np.max(np.abs(before[0][:,:,:3]-after[0][:,:,:3]),axis=2)>=10
  row=out[str(k)]={key:d[key] for key in ['m','x','z','y','site','view','actualState','realStats','samples','err','start','viewport','projection','worldToView','nativeEye','clockNow','capeWetState']}
  row.update(cold=cold,case=a.case,actualMatches=bool(np.array_equal(actual,after[0])),
   pairStats=[d[phase][0]['stats'] for phase in ('before','after','rollback')],
   changed=int(changes.sum()),strong=int(strong.sum()),occupiedChanged=int((changes&(old==0)).sum()),
   alphaChanged=int((before[0][:,:,3]!=after[0][:,:,3]).sum()),
   removedPure=int(((old>=247)&(new<247)).sum()),increasedSky=int((new>old+1).sum()),
   rollback=all(np.array_equal(x,y) for x,y in zip(before,rolled)),errors=errors)
  def preserve(name,data):
   (a.out/f'{k}-{name}.png').write_bytes(base64.b64decode(data.split(',',1)[1]))
  preserve('actual',d['actual'])
  for phase in ('before','after','rollback'):
   for variant,obj in zip(('beauty','skyA','skyB'),d[phase]):
    preserve(f'{phase}-{variant}',obj['img'])
  (a.out/'moving.json').write_text(json.dumps(out,indent=2)+'\n')
  print(k,row,flush=True)
 page.close()
 for k,row in out.items():
  threshold=int(k)
  assert threshold<=row['m']<=threshold+6.5 and row['viewport']==[860,580,1] and row['samples']==4 and not row['err'] and not row['errors'],row
  assert row['realStats']==row['pairStats'][1] and row['rollback'] and row['actualMatches'] and not row['occupiedChanged'] and not row['alphaChanged'] and not row['increasedSky'],row
  if a.case=='standard':
   assert row['actualState']=='mounted' and row['pairStats'][1]==[row['pairStats'][0][0]+1,row['pairStats'][0][1]+55],row
   assert row['removedPure']>=15 and row['strong']>=15,row
  elif a.case=='legacy':
   assert row['actualState']=='mounted' and row['pairStats'][1]==[row['pairStats'][0][0]+1,row['pairStats'][0][1]+55],row
  elif a.case in ('stock','wet','cold'):
   assert row['actualState']!='mounted' and row['changed']==0 and row['pairStats'][0]==row['pairStats'][1],row
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def run(a):
 repo=a.checkout.resolve(); deps=a.deps.resolve(); a.out=a.out.resolve()
 if repo==a.out or repo in a.out.parents:
  raise ValueError('Use an output directory outside the checkout')
 a.out.mkdir(parents=True,exist_ok=True)
 with tempfile.TemporaryDirectory(prefix='pei-moving-shore-') as tmp:
  work=Path(tmp);stage(repo,work,deps,False)
  with (a.out/'build.log').open('w') as log:
   subprocess.run(['node',str(deps/'vite/bin/vite.js'),'build'],cwd=work,stdout=log,stderr=log,check=True)
  dist=work/'dist'
  with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist))) as srv,sync_playwright() as pw:
   threading.Thread(target=srv.serve_forever,daemon=True).start()
   with pw.chromium.launch(executable_path=a.chromium,args=fx.FLAGS) as browser:
    capture(a,browser,f'http://127.0.0.1:{srv.server_port}')
if __name__=='__main__':run(a)
