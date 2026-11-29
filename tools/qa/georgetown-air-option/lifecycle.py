"""Browser controls of the actual option. No production flags other than its public URL and diagnostics; no scene/pose manipulation."""
from pathlib import Path
import hashlib,json,os,re,sys,time
from playwright.sync_api import sync_playwright
port=int(sys.argv[1]);O=Path(sys.argv[2]);O.mkdir()
base=f'http://127.0.0.1:{port}';route=base+'/?departure=georgetown-low&diagnostics';url=route+'&georgetownWoodlandAir=1'
receipt={'scope':'Actual uninstrumented product. The cold case delays only the separate same-origin verification fetch after it gets a native Response. The original IMG and uploaded atlas stay untouched. No weather/physics mutation.','cases':{},'errors':[],'pass':False}
def save():(O/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
def put(n,x):receipt['cases'][n]=x;save();print(n,str(x)[:290],flush=True)
def wait(b,js,ms=70000):b.wait_for_function(js,timeout=ms)
def state(b):return b.evaluate("({mode:document.querySelector('#ui')?.dataset.mode,state:window.islandAirGeorgetownWoodland??null,note:document.querySelector('#local-scenery')?.textContent,readyShown:!!document.querySelector('#local-scenery')?.getClientRects().length,flight:document.querySelector('#kt')?.textContent,option:location.search})")
def ready(b):wait(b,"window.islandAirGeorgetownWoodland?.phase==='ready' && document.querySelector('#ui')?.dataset.mode==='dispatch' && document.querySelector('#local-scenery')?.textContent?.includes('preview ready.')")
def rearm(b):
 b.keyboard.press('p');wait(b,"document.querySelector('#ui')?.dataset.mode==='paused'");b.locator('#site-list').click();ready(b)
def trusted(b):
 b.locator('#start').click();wait(b,"window.islandAirGeorgetownWoodland?.admitted===true && window.islandAirGeorgetownWoodland?.draws>=3 && document.querySelector('#ui')?.dataset.mode==='flight'")
def notLate(b):
 wait(b,"document.querySelector('#ui')?.dataset.mode==='flight' && window.islandAirGeorgetownWoodland?.admitted===false");
 b.evaluate("new Promise(resolve=>{let n=0;function f(){if(++n>6)resolve(true);else requestAnimationFrame(f)}requestAnimationFrame(f)})")
 s=state(b);assert not s['state']['admitted']and s['state']['draws']==0;return s
with sync_playwright()as p:
 br=p.chromium.launch(executable_path=os.getenv('PEI_CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 try:
  def tab():
   b=br.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block');b.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda rr:rr.abort());b.on('pageerror',lambda e:receipt['errors'].append(str(e)))
   b.add_init_script("window.__qaClick=[];document.addEventListener('click',e=>{let b=e.target?.closest?.('button');if(b?.id==='start'||b?.id==='landmark-preview-switch')__qaClick.push([b.id,e.isTrusted])},true)")
   return b
  b=tab();b.goto(route,wait_until='domcontentloaded');b.wait_for_function("document.querySelector('#landmark-preview-switch')?.getAttribute('aria-label')==='Preview Georgetown distant woodland'")
  assert state(b)['state']is None; b.locator('#landmark-preview-switch').click();ready(b);on=state(b);assert b.locator('#landmark-preview-switch').get_attribute('aria-label')=='Turn off Georgetown distant woodland'
  put('cardOpenedRealOption',on)
  b.locator('#landmark-preview-switch').click();b.wait_for_function("document.querySelector('#landmark-preview-switch')?.getAttribute('aria-label')==='Preview Georgetown distant woodland' && !location.search.includes('georgetownWoodlandAir')")
  assert state(b)['state']is None;put('cardClosedRestoredPlainURL',state(b))
  b.locator('#landmark-preview-switch').click();ready(b)
  b.evaluate("document.getElementById('start').click()");s=notLate(b);assert b.evaluate('window.__qaClick').count(['start',False])==1;put('syntheticBeginUsesStock',s)
  rearm(b);trusted(b);put('sameDepartureAfterFreshReady',state(b))
  b.keyboard.press('m');wait(b,"document.querySelector('#ui')?.dataset.mode==='map' && !window.islandAirGeorgetownWoodland?.admitted")
  put('actualFlightAtlasClosesLease',state(b));b.locator('#close').click();put('closingAtlasCannotLateArm',notLate(b))
  rearm(b);trusted(b);b.keyboard.press('h');wait(b,"document.querySelector('#ui')?.dataset.mode==='help' && !window.islandAirGeorgetownWoodland?.admitted")
  b.locator('#close').click();put('helpCloseNoLateArm',notLate(b));rearm(b);trusted(b)
  b.set_viewport_size({'width':960,'height':720});put('resizeRetiresRealFlight',notLate(b));b.set_viewport_size({'width':1200,'height':760});put('restoreViewportCannotArmCurrentFlight',notLate(b))
  b.keyboard.press('p');wait(b,"document.querySelector('#ui')?.dataset.mode==='paused'");b.set_viewport_size({'width':960,'height':720});b.locator('#site-list').click()
  wait(b,"window.islandAirGeorgetownWoodland?.phase==='stock' && document.querySelector('#local-scenery')?.textContent?.includes('original appearance')")
  put('unsupportedDispatchExplicitStock',state(b));b.close()
  b=tab();seen=[]
  b.on('response',lambda r:seen.append({'resource':r.request.resource_type,'http':r.status})if r.url.endswith('/art/canopy.webp')else None)
  b.add_init_script("""window.__heldForest={state:'waiting'};const prev=window.fetch;
  window.fetch=async (...args)=>{let input=args[0],url=typeof input==='string'?input:input?.url??input?.href; if(url&&new URL(url,location.href).pathname.endsWith('/art/canopy.webp')){
   const native=await prev.apply(window,args);
   if(window.__heldForest.state==='waiting'){window.__heldForest.state='nativeResponse';return new Promise(resolve=>{__heldForest.release=()=>{__heldForest.state='released';resolve(native)}})}return native;
  }return prev.apply(window,args)};""")
  b.goto(url,wait_until='domcontentloaded');wait(b,"window.__heldForest?.state==='nativeResponse' && window.islandAirGeorgetownWoodland?.phase==='waiting'")
  put('coldActualWaiting',state(b));b.locator('#start').click();wait(b,"document.querySelector('#ui')?.dataset.mode==='flight'");b.evaluate('window.__heldForest.release()')
  s=notLate(b);assert b.evaluate('window.__heldForest.state')=='released'and b.evaluate('window.__qaClick').count(['start',True])==1
  assert {'resource':'image','http':200}in seen and {'resource':'fetch','http':200}in seen;put('lateProperResponseAfterTrustedColdBegin',dict(s,canopyRequests=seen));b.close()
  assert not receipt['errors'];receipt['pass']=True
 except BaseException as e:receipt['failure']=str(e);raise
 finally:save();br.close()
