"""Separate lifecycle replay for real controls. One original pack response is delayed intentionally."""
import argparse,functools,hashlib,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser()
P.add_argument('--dist',type=Path,required=True)
P.add_argument('--out',type=Path,required=True)
P.add_argument('--chromium',required=True)
a=P.parse_args();a.out.mkdir()
fence=threading.Event();asked=threading.Event()
track=[];mu=threading.Lock()
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
 def do_GET(self):
  if self.path.split('?',1)[0]=='/world/buildings/tiles.pack':
   delayed=not fence.is_set()
   with mu:track.append({'hasRange':self.headers.get('Range'),'delayed':delayed})
   asked.set()
   if not fence.wait(130):self.send_error(503,'Lifecycle test held response reached deadline');return
  super().do_GET()
scope={'scope':'One separate deterministic delayed original asset negative, genuine Dispatch, Atlas and fresh opt-in lifecycle on the exact compiled app','pass':False,'steps':[],'consoleErrors':[]}
def save():
 with mu:scope['originalPackRequests']=list(track)
 (a.out/'receipt.json').write_text(json.dumps(scope,indent=2)+'\n')
read="""()=>({mode:window.islandAirDiagnostics?.mode,site:window.islandAirDiagnostics?.site,camera:window.islandAirDiagnostics?.camera,
 x:window.islandAirDiagnostics?.x,z:window.islandAirDiagnostics?.z,preview:window.islandAirDaltonRoof??null,native:window.__daltonNativeWitness})"""
F=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(a.dist)))as h,sync_playwright()as pw:
 threading.Thread(target=h.serve_forever,daemon=True).start()
 with pw.chromium.launch(executable_path=a.chromium,args=F)as chrome:
  q=chrome.new_page(viewport={'width':1080,'height':700},device_scale_factor=1)
  here=Path(__file__).resolve().parent
  observer=(here/'watch-native-geometry.js').read_text()
  pins=(here/'route-smoke-gpu-pins.json').read_text()
  q.add_init_script(script='('+observer+')('+pins+');')
  err=scope['consoleErrors']; q.on('pageerror',lambda z:err.append(str(z)))
  q.on('console',lambda z:err.append(z.text) if z.type=='error'else None)
  replies=[];q.on('response',lambda r:replies.append(r) if r.url.endswith('/world/buildings/tiles.pack')else None)
  def step(tag):
   p=q.evaluate(read);scope['steps'].append([tag,p]);save()
   print(tag,p['mode'],p['site'],(p['preview']or{}).get('phase'),p['native']['stock']['draws'],p['native']['alt']['draws'],flush=True)
   return p
  def mode(x):q.wait_for_function("v=>window.islandAirDiagnostics?.mode===v",arg=x,timeout=45000)
  def ready(at_least=0):
   q.wait_for_function("""k=>window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.camera==='Chase'&&
      window.islandAirDaltonRoof?.readyPainted===true&&window.__daltonNativeWitness.stock.draws>k""",arg=at_least,timeout=200000)
  def launch():q.get_by_role('button',name='Begin flight',exact=True).click(timeout=25000)
  def dispatch():
   q.keyboard.press('p');mode('paused')
   q.get_by_role('button',name='Choose departure',exact=True).click(timeout=25000)
   mode('dispatch')
  def go(last=0):
   launch()
   q.wait_for_function("""n=>window.islandAirDiagnostics?.mode==='flight'&&
    window.islandAirDaltonRoof?.phase==='active'&&window.__daltonNativeWitness.alt.draws>n""",arg=last,timeout=60000)
  try:
   q.goto(f'http://127.0.0.1:{h.server_port}/?departure=dalton-studio-campus&diagnostics',wait_until='domcontentloaded')
   q.wait_for_function("""()=>window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site==='dalton-studio-campus'&&
    window.islandAirDaltonRoof?.readyPainted===false""",timeout=90000)
   assert asked.wait(10) and not fence.is_set()
   s=step('mock slow-source: real Dispatch before building pack')
   assert s['native']['stock']['draws']==s['native']['alt']['draws']==0 and s['preview']['phase']=='waiting'
   launch();mode('flight')
   s=step('genuine early Begin remained stock')
   assert s['preview']['phase']!='active' and s['native']['alt']['draws']==0
   fence.set()
   q.wait_for_function("""()=>window.islandAirDiagnostics?.mode==='flight'&&window.islandAirDaltonRoof?.phase!=='active'&&
    window.__daltonNativeWitness.stock.draws>3""",timeout=195000)
   late=step('signed original pack arrived after Begin, no automatic preview')
   assert late['native']['alt']['draws']==0 and len(replies)==1
   raw=replies[0].body()
   actual=hashlib.sha256(raw).hexdigest()
   assert replies[0].status==200 and actual=='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'
   scope['latePack']=dict(status=200,sha256=actual,bytes=len(raw));save()
   dispatch();ready(late['native']['stock']['draws'])
   step('fresh genuine Dispatch and completed stock Ready')
   # An actual DOM click from JS is untrusted; this negative must not arm the preview.
   q.locator('#start').evaluate('(button)=>button.click()')
   mode('flight')
   q.wait_for_function("k=>window.__daltonNativeWitness.stock.draws>k&&window.islandAirDaltonRoof?.phase!=='active'",arg=late['native']['stock']['draws']+3,timeout=60000)
   synthetic=step('synthetic Begin could not grant preview')
   assert synthetic['native']['alt']['draws']==0
   dispatch();ready(synthetic['native']['stock']['draws'])
   reopened=step('second real Dispatch reentry and full Stock Ready')
   go();s=step('fresh real Begin enabled signed alternative')
   assert s['native']['alt']['draws']>0 and reopened['native']['alt']['draws']==0
   q.keyboard.press('m');mode('map')
   q.wait_for_function("window.islandAirDaltonRoof?.phase!=='active'",timeout=45000)
   atlas=step('genuine Atlas action restored stock')
   q.locator('#map-site').select_option(label='Cavendish coast')
   q.locator('#fly-here').click()
   q.wait_for_function("window.islandAirDiagnostics?.mode==='flight'&&window.islandAirDiagnostics?.site==='cavendish'&&window.islandAirDaltonRoof?.phase!=='active'",timeout=45000)
   foreign=step('genuine Fly from here selected a foreign flight and remained stock')
   assert atlas['native']['alt']['draws']==foreign['native']['alt']['draws']
   dispatch();q.locator('#site').select_option(label='Dalton Hall · roof preview')
   ready(foreign['native']['stock']['draws'])
   back=step('fresh campus reselection requires a real stock Ready')
   assert back['native']['alt']['draws']==foreign['native']['alt']['draws']
   go(foreign['native']['alt']['draws'])
   step('fresh trusted campus Begin after foreign flight can grant preview again')
   assert not err
   scope['pass']=True;save()
  except Exception as e:scope['error']=repr(e);save();raise
  finally:fence.set()
