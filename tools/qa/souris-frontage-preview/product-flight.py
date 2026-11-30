"""Opt-in runtime lifecycle through the actual desktop entry point, no fixed pose."""
import argparse,hashlib,json,functools,http.server,threading,time
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--chromium',type=Path,required=True);p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
O=a.out;O.mkdir(parents=True,exist_ok=False)
R={'scope':'Explicit desktop Souris lower-frontage opt-in. Original width, physics and other scenery. Positive native draw and departure/raster/late fallbacks.','cases':{}}
def save():(O/'receipt.json').write_text(json.dumps(R,indent=2)+'\n')
H=lambda b:hashlib.sha256(b).hexdigest()
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as s,sync_playwright()as p:
 threading.Thread(target=s.serve_forever,daemon=True).start()
 flags=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
 raw=f'http://127.0.0.1:{s.server_port}/?departure=souris-waterfront-pass&diagnostics'
 option=raw+'&sourisCivicFrontPreview'
 asset=lambda url:url.split('?')[0].endswith('/art/souris-town-front.webp')
 def read(q):
  return q.evaluate("""()=>{const d=window.islandAirDiagnostics,w=window.islandAirSourisCivicFront;
   const foot=document.querySelector('#local-scenery');return {d,w:w??null,status:foot?.textContent??null};}""")
 def page(b,k,size=(1080,700)):
  q=b.new_page(viewport={'width':size[0],'height':size[1]},device_scale_factor=1)
  obj=R['cases'][k]={'errors':[],'assetRequests':0}
  def req(v):
   if asset(v.url):obj['assetRequests']+=1
  q.on('request',req);q.on('pageerror',lambda e:obj['errors'].append(str(e)))
  q.on('console',lambda m:obj['errors'].append(m.text)if m.type=='error'else None)
  return q,obj
 def board(q):
  q.wait_for_function("""()=>{const d=window.islandAirDiagnostics;
   return d?.site==='souris-waterfront-pass'&&d.mode==='dispatch'&&d.camera==='Chase'&&d.buildingTiles?.ready>0&&
    !d.buildingTiles.loading&&!d.buildingTiles.pending&&d.sourisEastExterior===true;}""",timeout=140000)
 with p.chromium.launch(executable_path=str(a.chromium),args=flags)as b:
  try:
   q,o=page(b,'optIn');served=[]
   q.on('response',lambda x:served.append(x)if asset(x.url)else None)
   q.goto(raw,wait_until='domcontentloaded');board(q)
   o['entryCard']=read(q);assert o['entryCard']['w']is None and o['assetRequests']==0
   q.get_by_role('button',name='Try lower Main Street frontage',exact=True).click()
   q.wait_for_url('**/*sourisCivicFrontPreview');board(q)
   assert q.get_by_role('button',name='Use original frontage',exact=True).is_visible()
   q.wait_for_function("""()=>['ready','stock'].includes(window.islandAirSourisCivicFront?.phase)&&document.querySelector('#local-scenery')?.textContent?.length>0""",timeout=120000)
   o['dispatch']=read(q);save()
   assert all(o['dispatch']['w'][k]==v for k,v in {'phase':'ready','painted':False,'site':'souris-waterfront-pass'}.items())
   assert len(served)==1 and served[0].status==200 and H(served[0].body())=='96ffd6946cec9c34da093c78b75af257c3579e4b5f593361e96de64075c36f25'
   start=o['dispatch']['d'];o['source']={'sha256':H(served[0].body()),'bytes':len(served[0].body())}
   q.get_by_role('button',name='Begin flight',exact=True).click()
   q.wait_for_function("""()=>{const w=window.islandAirSourisCivicFront;
    return w?.phase==='stock'||w?.history?.at(-1)?.d>=534;}""",timeout=360000)
   o['native']=read(q);save()
   assert o['native']['w']['painted']and o['native']['d']['sourisEastExterior']and o['native']['d']['camera']=='Chase'
   def two_windows(history,expected):
    ans=[]
    for i in (520,534):
     k=next(k for k,v in enumerate(history)if v['d']>=i)
     assert k>0 and history[k-1]['d']<i<=history[k]['d']<i+8 and history[k-1]['time']<history[k]['time']
     assert history[k]['painted']is expected and history[k]['mode']=='flight'and history[k]['view']==0
     ans.append(history[k])
    return ans
   o['windows']=two_windows(o['native']['w']['history'],True)
   pre=o['dispatch']['w']['native']
   assert pre['stock'] and pre['prelinked']and pre['stock']!=pre['prelinked']and pre['stockEBO']and pre['stockVAO']and pre['plate']and pre['last']is None
   for w in o['windows']:
    v=w['native'];n=v['last']
    assert v['prelinked']==n['alt']==pre['prelinked'] and v['stock']==pre['stock']
    assert v['stockEBO']==n['oldIndex']==pre['stockEBO'] and n['plate']==pre['plate']
    assert n['vao']and n['vao']!=pre['stockVAO'] and n['args']==[4,34203,5123,0]
   scene=O/'Souris-Town-Hall-preview.png';q.screenshot(path=str(scene));o['screenshotSHA256']=H(scene.read_bytes());save()
   # Trusted ordinary camera cycling, only AFTER the passing flight sightline.
   q.keyboard.press('v')
   q.wait_for_function("""()=>window.islandAirDiagnostics?.camera==='Cockpit'&&window.islandAirSourisCivicFront?.phase==='stock'""",timeout=30000)
   o['afterViewLoss']=read(q);assert not o['afterViewLoss']['w']['painted']
   q.keyboard.press('v');q.wait_for_function("()=>window.islandAirDiagnostics?.camera==='Wide chase'",timeout=30000)
   q.keyboard.press('v');q.wait_for_function("()=>window.islandAirDiagnostics?.camera==='Chase'",timeout=30000)
   o['returnToChase']=read(q);assert o['returnToChase']['w']['phase']=='stock'and not o['returnToChase']['w']['painted'];assert not o['errors']
   q.keyboard.press('Escape')
   q.wait_for_function("()=>window.islandAirDiagnostics?.mode==='paused'",timeout=29000)
   q.get_by_role('button',name='Choose departure',exact=True).click();board(q)
   assert read(q)['w']['phase']=='stock'
   q.get_by_role('button',name='Use original frontage',exact=True).click()
   q.wait_for_function("()=>!location.search.includes('sourisCivicFrontPreview')",timeout=60000);board(q)
   o['guiOptOff']=read(q)
   assert o['guiOptOff']['w']is None and o['assetRequests']==1 and not o['errors']
   q.get_by_role('button',name='Try lower Main Street frontage',exact=True).click()
   q.wait_for_url('**/*sourisCivicFrontPreview');board(q)
   q.wait_for_function("()=>window.islandAirSourisCivicFront?.phase==='ready'",timeout=100000)
   o['guiFreshReady']=read(q);assert not o['guiFreshReady']['w']['painted'] and o['assetRequests']==2
   q.close();save()

   q,o=page(b,'ordinary');q.goto(raw,wait_until='domcontentloaded');board(q);o['dispatch']=read(q)
   assert o['dispatch']['w']is None and o['assetRequests']==0 and not o['errors'];q.close();save()

   q,o=page(b,'unsupported',(950,600));q.goto(option,wait_until='domcontentloaded');board(q)
   q.wait_for_function("()=>window.islandAirSourisCivicFront?.phase==='stock'",timeout=60000)
   o['dispatch']=read(q);assert not o['dispatch']['w']['painted'] and o['assetRequests']==0 and not o['errors'];q.close();save()

   q,o=page(b,'earlyBegin');held=[]
   q.route('**/art/souris-town-front.webp',lambda r:held.append(r))
   q.goto(option,wait_until='domcontentloaded');board(q)
   start_wait=time.monotonic()
   while not held and time.monotonic()-start_wait<80:q.wait_for_timeout(200)
   assert held and read(q)['w']['phase']=='waiting'
   o['dispatch']=read(q)
   q.get_by_role('button',name='Begin flight',exact=True).click()
   q.wait_for_function("()=>window.islandAirDiagnostics?.mode==='flight'&&window.islandAirSourisCivicFront?.phase==='stock'",timeout=50000)
   o['attempted']=len(held)
   for route in held:
    try:route.continue_()
    except Exception:pass
   q.wait_for_function("()=>window.islandAirSourisCivicFront?.history?.at(-1)?.d>=534",timeout=360000)
   o['neverReArmed']=read(q)
   o['windows']=two_windows(o['neverReArmed']['w']['history'],False)
   assert o['attempted']>=1 and o['neverReArmed']['w']['phase']=='stock'and not o['neverReArmed']['w']['painted']and not o['errors'];q.close()
  finally:save()
