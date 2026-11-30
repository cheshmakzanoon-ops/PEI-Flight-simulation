"""Use the actual extracted update and original archive, then physically fly."""
from http.client import HTTPConnection
import argparse, ast, hashlib, json, re, subprocess, sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser()
for n in ('update','original','observer','chrome'):a.add_argument(n,type=Path)
a.add_argument('--raster',choices=['1200x760','1280x720'],required=True);q=a.parse_args();W,Y=map(int,q.raster.split('x'))
H=lambda d:hashlib.sha256(d).hexdigest()
tree=ast.parse(q.observer.read_text())
NATIVE=next(ast.literal_eval(x.value)for x in tree.body if isinstance(x,ast.Assign)and any(isinstance(n,ast.Name)and n.id=='NATIVE' for n in x.targets))
with TemporaryDirectory()as work,ZipFile(q.update)as z:
 assert z.testzip() is None and sorted(z.namelist())==['START-HERE.txt','assets-v3.zip','play-v3.py']
 z.extractall(work)
 proc=subprocess.Popen([sys.executable,'play-v3.py',str(q.original.resolve()),'--no-browser'],cwd=work,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
 try:
  literal=proc.stdout.readline().strip();v=urlsplit(literal)
  assert v.hostname=='127.0.0.1' and v.query.endswith('kensingtonEnvelope=1&sceneryObserver')
  edge=HTTPConnection(v.hostname,v.port,timeout=5)
  edge.request('GET','/index.html',headers={'Range':'bytes=999999999-999999999'})
  reply=edge.getresponse();assert reply.status==416 and reply.getheader('Content-Length')=='0' and reply.read()==b''
  edge.request('GET','/index.html',headers={'Range':'bytes=0-5'})
  reply=edge.getresponse();assert reply.status==206 and len(reply.read())==6
  edge.close()
  base=f'http://{v.netloc}/'
  with sync_playwright()as p,p.chromium.launch(executable_path=str(q.chrome),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as c:
   page=c.new_page(viewport={'width':W,'height':Y},device_scale_factor=1,service_workers='block')
   page.add_init_script(NATIVE)
   blob=re.compile(r'^blob:'+re.escape(base)+r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$')
   page.route('**/*',lambda b:b.continue_()if b.request.url.startswith(base)or blob.fullmatch(b.request.url)else b.abort())
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   assert page.goto(literal,wait_until='domcontentloaded').status==200
   start=page.locator('#dispatch #kensington-preview-begin')
   start.wait_for(state='visible',timeout=85000);assert start.is_enabled()
   assert page.get_by_text('The detailed Kensington buildings are ready for this pass.',exact=True).is_visible()
   assert page.evaluate("typeof window.islandAirKensingtonPilot==='undefined'")
   start.evaluate("(el)=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
   hit=start.evaluate("(el)=>{const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,valid:el.contains(document.elementFromPoint(x,y))}}")
   assert hit['valid']
   page.mouse.click(hit['x'],hit['y'],delay=25)
   page.locator('#dispatch').wait_for(state='hidden',timeout=20000)
   trust=page.evaluate('window.verifiedKensingtonEvents()')
   assert trust==[{'id':'kensington-preview-begin','trust':True}] and 'Scenery' in page.locator('#view').inner_text()
   page.wait_for_function('window.verifiedKensingtonNative().remaining>=8&&window.verifiedKensingtonNative().artPose>=8&&window.verifiedKensingtonNative().lot>=4&&window.verifiedKensingtonNative().hero>=8&&window.verifiedKensingtonNative().clean',timeout=25000)
   selected=page.evaluate('window.verifiedKensingtonNative()')
   page.keyboard.press('v')
   page.wait_for_function("document.querySelector('#view')?.textContent.includes('Chase')",timeout=15000)
   ended=page.evaluate('window.verifiedKensingtonNative()')
   page.wait_for_function("(p)=>window.verifiedKensingtonNative().old>=p.old+8&&window.verifiedKensingtonNative().oldPose>=p.oldPose+8",arg=ended,timeout=35000)
   outside=page.evaluate('window.verifiedKensingtonNative()')
   for alt in ('Cockpit','Wide chase','Scenery'):
    page.keyboard.press('v')
    page.wait_for_function("(v)=>document.querySelector('#view')?.textContent.includes(v)",arg=alt,timeout=15000)
   again=page.evaluate('window.verifiedKensingtonNative()')
   page.wait_for_function("(p)=>window.verifiedKensingtonNative().old>=p.old+8&&window.verifiedKensingtonNative().oldPose>=p.oldPose+8",arg=again,timeout=35000)
   reentered=page.evaluate('window.verifiedKensingtonNative()')
   assert all(ended[k]==outside[k]==again[k]==reentered[k] for k in ('remaining','hero','lot'))
   assert not errors
   page.close()
   stock=c.new_page(viewport={'width':W,'height':Y},device_scale_factor=1,service_workers='block')
   stock.add_init_script(NATIVE)
   stock.route('**/*',lambda b:b.continue_()if b.request.url.startswith(base)or blob.fullmatch(b.request.url)else b.abort())
   stock.on('pageerror',lambda e:errors.append(str(e)))
   assert stock.goto(literal,wait_until='domcontentloaded').status==200
   ready=stock.wait_for_function("""() => {
    const both=document.querySelector('#dispatch #kensington-preview-begin'),b=document.querySelector('#dispatch #start');
    if(!both||both.hidden||both.disabled||!b||b.disabled)return;
    b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const box=b.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2;
    if(b.contains(document.elementFromPoint(x,y)))return {x,y};
   }""",timeout=85000).json_value()
   stock.mouse.click(ready['x'],ready['y'],delay=25)
   stock.locator('#dispatch').wait_for(state='hidden',timeout=35000)
   ctrl=stock.evaluate('window.verifiedKensingtonEvents()')
   assert ctrl==[{'id':'start','trust':True}]
   stock.wait_for_function("window.verifiedKensingtonNative().oldPose>=8",timeout=35000)
   sr=stock.evaluate('window.verifiedKensingtonNative()')
   assert sr['remaining']==sr['hero']==sr['lot']==0 and not errors
   result={'scope':'Exact downloaded split update, real local launch and actual preview button',
    'baseSHA256':H(q.original.read_bytes()),'updateSHA256':H(q.update.read_bytes()),'initialViewport':[W,Y,1],
    'native':selected,'stockAfterLeaving':outside,'stockAfterReentry':reentered,'ordinaryBegin':{'trusted':ctrl,'native':sr},'userEvent':trust,'noDiagnostics':True,'httpInvalidThenValidRange':True,'complete':True}
   print(json.dumps(result))
 finally:
  proc.terminate();proc.communicate(timeout=7)
