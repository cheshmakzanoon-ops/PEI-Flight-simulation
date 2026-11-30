"""Use the actual extracted update and original archive, then physically fly."""
import argparse, ast, hashlib, json, re, subprocess, sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser()
for n in ('update','original','observer','chrome'):a.add_argument(n,type=Path)
q=a.parse_args()
H=lambda d:hashlib.sha256(d).hexdigest()
tree=ast.parse(q.observer.read_text())
NATIVE=next(ast.literal_eval(x.value)for x in tree.body if isinstance(x,ast.Assign)and any(isinstance(n,ast.Name)and n.id=='NATIVE' for n in x.targets))
with TemporaryDirectory()as work,ZipFile(q.update)as z:
 assert z.testzip() is None and sorted(z.namelist())==['START-HERE.txt','assets-v2.zip','play-v2.py']
 z.extractall(work)
 proc=subprocess.Popen([sys.executable,'play-v2.py',str(q.original.resolve()),'--no-browser'],cwd=work,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
 try:
  literal=proc.stdout.readline().strip();v=urlsplit(literal)
  assert v.hostname=='127.0.0.1' and v.query.endswith('kensingtonEnvelope=1&sceneryObserver')
  base=f'http://{v.netloc}/'
  with sync_playwright()as p,p.chromium.launch(executable_path=str(q.chrome),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as c:
   page=c.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
   page.add_init_script(NATIVE)
   blob=re.compile(r'^blob:'+re.escape(base)+r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$')
   page.route('**/*',lambda b:b.continue_()if b.request.url.startswith(base)or blob.fullmatch(b.request.url)else b.abort())
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   assert page.goto(literal,wait_until='domcontentloaded').status==200
   start=page.locator('#dispatch #kensington-preview-begin')
   start.wait_for(state='visible',timeout=85000);assert start.is_enabled()
   assert page.get_by_text('The detailed Kensington building is ready for this pass.',exact=True).is_visible()
   assert page.evaluate("typeof window.islandAirKensingtonPilot==='undefined'")
   start.evaluate("(el)=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
   hit=start.evaluate("(el)=>{const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,valid:el.contains(document.elementFromPoint(x,y))}}")
   assert hit['valid']
   page.mouse.click(hit['x'],hit['y'],delay=25)
   page.locator('#dispatch').wait_for(state='hidden',timeout=20000)
   trust=page.evaluate('window.verifiedKensingtonEvents()')
   assert trust==[{'id':'kensington-preview-begin','trust':True}] and 'Scenery' in page.locator('#view').inner_text()
   page.wait_for_function('window.verifiedKensingtonNative().remaining>=8&&window.verifiedKensingtonNative().artPose>=8',timeout=25000)
   assert not errors
   result={'scope':'Exact downloaded split update, real local launch and actual preview button',
    'baseSHA256':H(q.original.read_bytes()),'updateSHA256':H(q.update.read_bytes()),'initialViewport':[1200,760,1],
    'native':page.evaluate('window.verifiedKensingtonNative()'),'userEvent':trust,'noDiagnostics':True,'complete':True}
   print(json.dumps(result))
 finally:
  proc.terminate();proc.communicate(timeout=7)
