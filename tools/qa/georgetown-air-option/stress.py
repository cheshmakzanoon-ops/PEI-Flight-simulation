from pathlib import Path
import json,os,re,statistics,sys,hashlib,base64
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
good,bad=map(int,sys.argv[1:3]);D=Path(sys.argv[3]);D.mkdir()
R={'scope':'Separate controlled geometry and lifecycle replay. Only original route for trusted Begin; 2,049m boundary uses a temporary camera offset, not a flown path. Times are asynchronous software draw-query observations, not consumer GPU/flight FPS.','pass':False,'cases':{},'errors':[]}
def save():(D/'receipt.json').write_text(json.dumps(R,indent=2)+'\n')
def put(k,v):R['cases'][k]=v;save();print(k,str(v)[:150],flush=True)
def wait(b,s,n=70000):b.wait_for_function(s,timeout=n)
def op(b,k):
 seq=b.evaluate('k=>window.__forestStress(k)',k);b.wait_for_function('i=>window.__forestStressResult().last?.seq===i',arg=seq,timeout=120000)
 v=b.evaluate('window.__forestStressResult().last');assert not v.get('error'),v;assert v['seq']==seq and v['cmd']==k
 if 'stock'in v or 'selected'in v:
  imgs=[]
  for key in ('stock','selected'):
   h=base64.b64decode(v.pop(key).split(',',1)[1]);f=Image.open(BytesIO(h)).convert('RGBA');assert f.size==(1200,760);imgs.append(h);v[key]={'png':hashlib.sha256(h).hexdigest(),'RGBA':hashlib.sha256(f.tobytes()).hexdigest()};p=D/(k+'-'+key+'.png')
   if key=='stock':p.write_bytes(h)
   else:assert imgs[0]==imgs[1];os.link(D/(k+'-stock.png'),p)
  assert v['stock']==v['selected']
 return v
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('PEI_CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 try:
  def tab(port):
   b=browser.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block');base='http://127.0.0.1:'+str(port);b.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda r:r.abort());b.on('pageerror',lambda e:R['errors'].append(str(e)));return b,base+'/?departure=georgetown-low&georgetownWoodlandAir=1&diagnostics'
  def warm(port=good):
   b,url=tab(port);b.goto(url,wait_until='domcontentloaded');wait(b,"window.islandAirGeorgetownWoodland?.phase==='ready'");b.locator('#start').click();wait(b,"window.islandAirGeorgetownWoodland?.draws>=5");return b
  b=warm();r=b.evaluate("""()=>{const gl=document.getElementById('world').getContext('webgl2');const e=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unavailable',version:gl.getParameter(gl.VERSION),samples:gl.getParameter(gl.SAMPLES),size:[gl.drawingBufferWidth,gl.drawingBufferHeight]}}""");put('nativeProfile',r)
  t=op(b,'timing');b.wait_for_function('s=>window.__forestStressResult().asyncOut?.seq===s',arg=t['seq'],timeout=55000);q=b.evaluate('window.__forestStressResult().asyncOut');assert not q.get('error'),q
  if 'timings'in q:
   assert not q['gpuDisjoint']and len(q['timings'])==16 and all(d['ns']>0 for d in q['timings']);q['medianMillis']={k:statistics.median([x['ns']for x in q['timings']if x['k']==k])/1e6 for k in ['actual','original']}
  put('samePoseAsyncCrownDrawSamples',dict(t,gpu=q));put('controlled2049mWholeViewportStock',op(b,'beyond'));put('unchangedBytesStaleUploadEpochStaysStock',op(b,'stale'));b.close()
  b=warm();v=op(b,'context');wait(b,'window.__forestStressResult().events.some(e=>e.kind==="lost")');wait(b,'window.__forestStressResult().events.some(e=>e.kind==="restored")')
  es=b.evaluate('window.__forestStressResult().events');assert [e['kind']for e in es]==['lost','restored']and all(not e['state']['admitted'] and e['state']['draws']==0 for e in es)and es[0]['isLost']and not es[1]['isLost']
  put('actualWebGLContextLossAndRestoreNoRearm',dict(v,events=es));b.close()
  b,url=tab(bad);responses=[]
  b.on('response',lambda r:responses.append({'resource':r.request.resource_type,'http':r.status,'headers':{k:v for k,v in r.headers.items() if k in ('content-length','transfer-encoding')}})if r.url.endswith('/art/canopy.webp')else None)
  b.goto(url,wait_until='domcontentloaded');wait(b,"window.islandAirGeorgetownWoodland?.phase==='stock' && document.querySelector('#local-scenery')?.textContent?.includes('original appearance')")
  assert any(q['resource']=='fetch'and q['http']==200 and q['headers'].get('transfer-encoding')=='chunked' and 'content-length'not in q['headers']for q in responses),responses
  assert any(q['resource']=='image'and q['http']==200 and q['headers'].get('content-length')=='142788'for q in responses),responses
  note=b.locator('#local-scenery').inner_text();b.locator('#start').click();wait(b,"document.querySelector('#ui')?.dataset.mode==='flight' && !window.islandAirGeorgetownWoodland?.admitted")
  b.evaluate("new Promise(resolve=>{let n=0;function f(){if(++n>7)resolve(true);else requestAnimationFrame(f)}requestAnimationFrame(f)})");z=b.evaluate('window.islandAirGeorgetownWoodland');assert not z['admitted']and z['draws']==0;put('unboundedLengthOversizeActualResponseRefuses',{'note':note,'responses':responses,'state':z});b.close()
  assert not R['errors'],R['errors'];R['pass']=True
 except BaseException as e:R['failure']=str(e);raise
 finally:save();browser.close()
