"""Black-box positive official-pose Dalton opt-in and live fallback; no injected app code."""
import argparse,functools,hashlib,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('--dist',type=Path,required=True)
p.add_argument('--out',type=Path,required=True)
p.add_argument('--chromium',required=True)
a=p.parse_args()
a.out.mkdir()
record={'scope':'Exact production compiled app, genuine user actions; no added renderer/camera or scene overrides','observations':[],'consoleErrors':[],'pass':False}
def save():
 (a.out/'receipt.json').write_text(json.dumps(record,indent=2)+'\n')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
pins={'world/buildings/index.json':'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0',
      'world/buildings/tiles.pack':'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'}
read="""()=>({mode:window.islandAirDiagnostics?.mode,site:window.islandAirDiagnostics?.site,
 camera:window.islandAirDiagnostics?.camera,x:window.islandAirDiagnostics?.x,z:window.islandAirDiagnostics?.z,
 dalton:window.islandAirDaltonRoof??null,native:window.__daltonNativeWitness??null})"""
def check_positive(b,url):
 q=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1)
 root=Path(__file__).resolve().parent
 observer=(root/'watch-native-geometry.js').read_text()
 pins_js=(root/'route-smoke-gpu-pins.json').read_text()
 q.add_init_script(script='('+observer+')('+pins_js+');')
 served=[]
 q.on('pageerror',lambda err:record['consoleErrors'].append(str(err)))
 q.on('console',lambda err:record['consoleErrors'].append(err.text) if err.type=='error'else None)
 q.on('response',lambda r:served.append(r)if any(r.url.endswith('/'+k)for k in pins)else None)
 def note(tag):
  v=q.evaluate(read);record['observations'].append([tag,v]);save();return v
 q.goto(url+'/?departure=dalton-studio-campus&diagnostics',wait_until='domcontentloaded')
 q.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDaltonRoof?.readyPainted===true&&window.__daltonNativeWitness?.stock.draws>0",timeout=220000)
 old=note('ordinary-Dispatch-and-Stock-draw-admission')
 assert old['site']=='dalton-studio-campus' and old['camera']=='Chase' and old['dalton']['phase']=='ready' and old['native']['alt']['draws']==0
 transport=[]
 for f,w in pins.items():
  found=[r for r in served if r.url.endswith('/'+f)]
  assert found
  for r in found:
   raw=r.body();sha=hashlib.sha256(raw).hexdigest()
   assert r.status==200 and sha==w
   transport.append([r.url.removeprefix(url),r.status,sha,len(raw)])
 record['actualTransport']=transport;save()
 q.get_by_role('button',name='Begin flight',exact=True).click()
 q.wait_for_function("window.islandAirDiagnostics?.mode==='flight'&&window.islandAirDaltonRoof?.phase==='active'&&window.__daltonNativeWitness?.alt.draws>0",timeout=45000)
 active=note('trusted-Begin-in-original-Chase')
 assert active['camera']=='Chase' and active['dalton']['route']=='dalton-studio-campus'
 p0=old['x'],old['z']
 last=active['native']['alt']['draws']
 for d in (200,320):
  q.wait_for_function("""([x,z,d,last])=>{const p=window.islandAirDiagnostics;return p?.mode==='flight'&&p.camera==='Chase'&&
     window.islandAirDaltonRoof?.phase==='active'&&window.__daltonNativeWitness?.alt.draws>last&&Math.hypot(x-p.x,z-p.z)>=d;}""",arg=[*p0,d,last],timeout=195000)
  p=note(f'ordinary-movement-{d}')
  assert p['dalton']['phase']=='active' and p['native']['alt']['draws']>last
  last=p['native']['alt']['draws']
 before=note('last-active-draw-counters')
 q.keyboard.press('v')
 q.wait_for_function("window.islandAirDiagnostics?.camera==='Cockpit'&&window.islandAirDaltonRoof?.phase!=='active'",timeout=45000)
 fixed=note('actual-camera-change-stock-fallback')
 assert fixed['mode']=='flight' and fixed['dalton']['phase']!='active'
 for camera in ('Wide chase','Chase'):
  q.keyboard.press('v')
  q.wait_for_function("c=>window.islandAirDiagnostics?.camera===c",arg=camera,timeout=25000)
 q.wait_for_function("q=>window.islandAirDaltonRoof?.phase!=='active'&&window.__daltonNativeWitness?.stock.draws>q",
  arg=before['native']['stock']['draws'],timeout=45000)
 end=note('return-to-Chase-keeps-stock-draw-and-does-not-resurrect-preview')
 assert fixed['native']['alt']['draws']==end['native']['alt']['draws']
 q.keyboard.press('m')
 q.wait_for_function("window.islandAirDiagnostics?.mode==='map'&&window.islandAirDaltonRoof?.phase!=='active'",timeout=30000)
 note('genuine-Atlas-opens-without-preview')
 q.close()

def check_negative(b,url):
 q=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1)
 q.goto(url+'/?departure=dalton-studio-campus&scenery=detail&diagnostics',wait_until='domcontentloaded')
 q.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'",timeout=200000)
 data=q.evaluate(read);record['observations'].append(['conflicting-URL-loads-ordinary-Stock',data]);save()
 assert data['site']!='dalton-studio-campus' and data['dalton'] is None
 q.close()

F=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as stock,sync_playwright()as pw:
 threading.Thread(target=stock.serve_forever,daemon=True).start()
 with pw.chromium.launch(executable_path=a.chromium,args=F)as chrome:
  endpoint=f'http://127.0.0.1:{stock.server_port}'
  try:
   check_positive(chrome,endpoint);check_negative(chrome,endpoint)
   assert not record['consoleErrors']
   record['pass']=True;save();print(record,flush=True)
  except Exception as e:
   record['error']=repr(e);save();raise
