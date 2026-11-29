"""Actual neutral Basin Head frames, before candidate geometry promotion."""
import argparse,base64,functools,http.server,importlib.util,json,shutil,subprocess,tempfile,threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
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
 const basinTrial=(window as any).basinTrial={nativePaints:0,spawn:null,last:null};
 const realBasinRender=renderer.render;
 renderer.render=function(sc:any,cam:any){
   if(sc===scene&&cam===camera)basinTrial.nativePaints++;
   return realBasinRender.call(renderer,sc,cam);
 };
 """+q)
 q='  groundY.copy(aircraft.root.position);world.update(camera.position,time);'
 s=fx.once(s,q,q+"""
  if(basinTrial.firePending&&!basinTrial.replaced){
   const tile=(world as any).byId.get('29-13'),m=tile?.fine;
   if(!m||tile.lod!==112)throw Error('no real Basin 112 owner for controlled identity loss');
   const old=m.geometry,copy=old.clone(),a=old.getAttribute('position').array,b=copy.getAttribute('position').array;
   if(a===b||a.length!==b.length||!a.every((v:number,i:number)=>v===b[i]))throw Error('proof must retain bit-identical geometry');
   basinTrial.replaced={old:old.id,next:copy.id,fBeforeValidation:{...f},frameClock:time,paints:basinTrial.nativePaints};
   m.geometry=copy;
  }
 """)
 q="  writeBasinStatus('held');"
 s=fx.once(s,q,q+"""
  if(basinTrial.replaced)basinTrial.held={pilot:{...f},time,acc,paints:basinTrial.nativePaints,prior:basinTrial.last};
 """)
 s=fx.after_world_paint(s,"""
  if(basinTrial.spawn&&ui.mode==='flight'&&SITES[activeSite].id==='basin-head-low'){
   const n=Math.hypot(f.x-basinTrial.spawn[0],f.z-basinTrial.spawn[1]);
   basinTrial.last={pilot:{...f},time,acc,paints:basinTrial.nativePaints,m:n};
   if(n>=318&&!basinTrial.replaced)basinTrial.firePending=true;
  }
 """)
 target.write_text(s)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def run(browser,url):
 page=browser.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 page.goto(url+'/?departure=basin-head-low&diagnostics&basinStandardCoast',wait_until='domcontentloaded')
 page.wait_for_function("window.islandAirBasinStandardCoast?.phase==='ready'&&window.islandAirBasinStandardCoast.lod===112&&/ready/i.test(document.querySelector('#local-scenery')?.textContent??'')",timeout=180000)
 page.evaluate("""()=>window.basinTrial.spawn=[window.islandAirDiagnostics.x,window.islandAirDiagnostics.z]""")
 page.locator('button#start').click()
 page.wait_for_function('window.islandAirBasinStandardCoast?.phase==="held"&&!!window.basinTrial.held',timeout=155000)
 q=page.evaluate('window.basinTrial')
 assert q['firePending'] and q['replaced']['old']!=q['replaced']['next']
 cmp=q['held'];before=cmp['prior']
 assert 318<=before['m']<=324.5
 assert cmp['pilot']==before['pilot'] and cmp['acc']==before['acc'] and cmp['time']==before['time']
 assert cmp['paints']==before['paints']==q['replaced']['paints']
 assert q['replaced']['fBeforeValidation']['time']>=before['pilot']['time']
 page.wait_for_timeout(450)
 after=page.evaluate('()=>({paints:window.basinTrial.nativePaints,phase:window.islandAirBasinStandardCoast.phase})')
 assert after=={'paints':cmp['paints'],'phase':'held'} and not errors,(after,errors)
 (a.out/'geometry-loss-actual.json').write_text(json.dumps({'trial':q,'subsequent':after,'errors':errors},indent=2)+'\n')
 print('Exact real after-update loss reverted pilot motion without a new scene paint',q,flush=True)
 page.close()
a.out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory(prefix='pei-basin-witness-') as temp:
 work=Path(temp);stage(work)
 with (a.out/'build.log').open('w') as log:subprocess.run(['node',str(deps/'vite/bin/vite.js'),'build'],cwd=work,stdout=log,stderr=log,check=True)
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(work/'dist'))) as host,sync_playwright() as pw:
  threading.Thread(target=host.serve_forever,daemon=True).start()
  with pw.chromium.launch(executable_path=a.chromium,args=fx.FLAGS) as browser:
   run(browser,f'http://127.0.0.1:{host.server_port}')
