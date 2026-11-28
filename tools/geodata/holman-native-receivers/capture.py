from pathlib import Path
from hashlib import sha256
import base64,json,re,sys,time
from playwright.sync_api import TimeoutError,sync_playwright
D=Path(sys.argv[5]).resolve()
out=D/sys.argv[1];out.mkdir();url='http://127.0.0.1:'+sys.argv[3]
hash=lambda x:sha256(x).hexdigest()
manifest=(D/'BUILD.sha256').read_bytes();assert hash(manifest)==sys.argv[4]
for row in manifest.decode().splitlines():
 k,p=row.split(maxsplit=1);assert hash((D/p).read_bytes())==k
def save(r): (out/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
r={'status':'INCOMPLETE','build':hash(manifest),'prelock':hash((D/'plan.json').read_bytes()),'windows':[],'outside':[],'errors':[]}
save(r)
def blob(data,ext):
 h=hash(data);p=out/(h+ext)
 if not p.exists():p.write_bytes(data)
 return {'file':p.name,'bytes':len(data),'sha256':h}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
 page.set_default_timeout(450000)
 page.add_init_script("""Object.defineProperty(window,'__holmanStockCapture',{value:'record-submitted-receivers'});
 addEventListener('click',e=>{if(e.isTrusted&&e.target.closest('button#start')){
  const d=window.islandAirDiagnostics;
  window.__realHolmanBegin={site:d?.site,mode:d?.mode,camera:d?.camera,x:d?.x,z:d?.z,road:d?.roadSeat,receivers:window.__holmanRecorder?.status()};}},true);""")
 def blocked(route):r['outside'].append(route.request.url);route.abort()
 page.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),blocked)
 page.on('pageerror',lambda e:r['errors'].append(str(e)))
 page.on('console',lambda m:r['errors'].append(m.text) if m.type=='error' else None)
 site='spinnakers-low'
 try:
  page.goto(url+'/?departure='+site+'&diagnostics',wait_until='domcontentloaded')
  page.wait_for_function("""()=>{const d=window.islandAirDiagnostics,w=window.__holmanRecorder?.status().last;return d?.site==='spinnakers-low'&&d.mode==='dispatch'&&w?.road&&w.parking;}""",polling=180,timeout=180000)
  r['ready']=page.evaluate('window.__holmanRecorder.status()');save(r)
  page.get_by_role('button',name='Begin flight',exact=True).click()
  r['launch']=page.evaluate('window.__realHolmanBegin');assert r['launch']['site']==site and r['launch']['mode']=='dispatch' and r['launch']['camera']=='Chase';save(r)
  for i in range(2):
   t=time.monotonic()+360
   while time.monotonic()<t:
    try:
     page.wait_for_function("""()=>{const w=window.__holmanRecorder.status();return w.queued||w.refusal||window.islandAirDiagnostics?.mode==='crash';}""",polling=180,timeout=25000);break
    except TimeoutError:r['last']=page.evaluate('window.__holmanRecorder.status()');save(r)
   current=page.evaluate('window.__holmanRecorder.status()');assert not current['refusal'] and current['queued'],current
   w=page.evaluate('window.__holmanRecorder.take()');assert w['n']==i
   for item in w['seen'].values():
    # The JS bridge serializes optional undefined fields as None instead of omitting the key.
    # Only a genuinely inactive roadSeatDelta is optional for this stock profile.
    absent=[k for k,v in item['atts'].items() if v is None]
    assert not absent or (item['which']=='road' and absent==['roadSeatDelta']),absent
    item['inactiveNativeAttributes']=absent
    item['atts']={k:v for k,v in item['atts'].items() if v is not None}
    for k,v in item['atts'].items():
     buf=base64.b64decode(v.pop('bytes'),validate=True);assert len(buf)==v['size'];v.update(blob(buf,'.typed'))
    for v in item['shaders']:v.update(blob(v.pop('text').encode(),'.glsl'))
   pic=w.pop('image');assert pic.startswith('data:image/png;base64,');w['image']=blob(base64.b64decode(pic.split(',',1)[1]),'.png')
   r['windows'].append(w);save(r);print('captured native stock',i,w['travel'],flush=True)
  page.keyboard.press('Escape')
  page.wait_for_function("window.islandAirDiagnostics?.mode==='paused'",polling=180,timeout=18000)
  assert not r['outside'] and not r['errors']
  r['status']='PASS native stock two owner P arrays and shader/link/state captured. Visibility and subscriber correctness not inferred.'
 except Exception as e:
  r['status']='HOLD '+repr(e)
  try:r['last']=page.evaluate('window.__holmanRecorder?.status()')
  except Exception:pass
  raise
 finally:save(r);browser.close()
