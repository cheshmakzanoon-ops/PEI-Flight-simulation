"""Place a controlled low aircraft only after normal on-route submissions; change the source before physics."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
from hashlib import sha256
import sys,os,re,json,shutil
url,out=sys.argv[1:3];out=Path(out);out.mkdir(exist_ok=True);r={'errors':[],'passed':False};dest=out/'receipt.json'
def save():dest.write_text(json.dumps(r,indent=1)+'\n')
with sync_playwright()as w:
 b=w.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 p=b.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block');p.set_default_timeout(75000)
 p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda q:(r['errors'].append('external source'),q.abort()));p.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  p.goto(url+'/?departure=kings-fields',wait_until='domcontentloaded');p.wait_for_function('window.__kc?.state().grant');r['dispatch']=p.evaluate('window.__kc.state()');p.locator('#start').click()
  p.wait_for_function('window.__kc.participating>=3&&window.__kc.state().time>.20');r['nativeMeasured']=p.evaluate('window.__kc.lastNative')
  before=p.evaluate('window.__kc.freeze(true)');r['drawsBefore']=before
  def image(n):
   v=p.locator('#world').screenshot(animations='allow',style='#ui{visibility:hidden!important}');(out/(n+'.png')).write_bytes(v);im=Image.open(BytesIO(v)).convert('RGBA');assert im.size==(1080,640);return {'png':sha256(v).hexdigest(),'rgba':sha256(im.tobytes()).hexdigest()}
  r['previousCanvas']=image('prior');r['faultBefore']=p.evaluate("window.__kc.fault('pre-low')");p.wait_for_function('window.__kc.state().mode==="crash"');r['end']=p.evaluate('window.__kc.faultRead()');r['heldCanvas']=image('held')
  f=r['end'];assert f['flight']==f['before']==r['faultBefore']['flight'] and f['state']['held'] and not f['state']['measured'] and not f['state']['cohort'] and f['state']['drawCount']==before and 'Dispatch' in f['uiMessage']
  assert r['previousCanvas']==r['heldCanvas'] and r['nativeMeasured']['active'] and not r['errors'];r['passed']=True;save();print('PASS pre-solver low source loss, canvas/plane unchanged',before,flush=True)
 except BaseException as e:r['errors'].append(str(e));save();raise
 finally:b.close()
