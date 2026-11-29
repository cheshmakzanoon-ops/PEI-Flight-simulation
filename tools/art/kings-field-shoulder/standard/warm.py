from playwright.sync_api import sync_playwright
from pathlib import Path
from hashlib import sha256
from PIL import Image
from io import BytesIO
import numpy as np,sys,os,base64,json,re,shutil,time
url,kind=sys.argv[1:3];root=Path(sys.argv[3]);root.mkdir(exist_ok=True);j={'case':kind,'states':[],'errors':[],'packResponses':[]};pfn=root/'receipt.json'
def keep():pfn.write_text(json.dumps(j,indent=1)+'\n')
def fail(s):j['errors'].append(str(s));keep();print('ERROR',s,flush=True)
with sync_playwright()as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium') or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 p=br.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block');p.set_default_timeout(135000)
 p.on('pageerror',fail);p.on('console',lambda m:fail(m.text)if m.type=='error'else None)
 p.on('response',lambda q:j['packResponses'].append([q.url.split('/')[-1],q.status])if 'farm-v2.bin-' in q.url else None)
 p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda q:(fail('unexpected '+q.request.url),q.abort()))
 def state():return p.evaluate('window.__kc.state()')
 def snap():x=state();j['states'].append(x);keep();print('STATE',x,flush=True);return x
 try:
  p.goto(url+'/?departure=kings-fields',wait_until='domcontentloaded');p.wait_for_function('!!window.__kc?.state&&window.__kc.state().mode==="dispatch"')
  snap();p.wait_for_function('window.__kc.state().grant||window.__kc.state().phase==="stock"');a=snap();assert a['phase']=='ready' and not a['measured'] and not a['cohort'] and a['grant'] and 'contact' in a['label'].lower()
  p.evaluate('t=>window.__kc.watch(true,t)',6.95 if kind=='high' else 3.95);p.get_by_role('button',name='Begin flight',exact=True).click();p.wait_for_function('window.__kc.errors.length||window.__kc.records.length||window.__kc.state().time>window.__kc.target+.85')
  errors=p.evaluate('window.__kc.errors');assert not errors,errors;record=p.evaluate('window.__kc.records[0]');assert record is not None
  original={}
  def decode(name,s):
   data=base64.b64decode(s.split(',')[1]);(root/(name+'.png')).write_bytes(data);x=np.asarray(Image.open(BytesIO(data)).convert('RGBA'));original[name]=x;return {'png':sha256(data).hexdigest(),'rgba':sha256(x.tobytes()).hexdigest()}
  record['actual']=decode('actual',record['actual'])
  for name in ['oldImg','newImg']:
   row=record[name];row['image']=decode(name,row.pop('png'));row['queueSHA']=sha256(json.dumps(row.pop('entries'),separators=(',',':')).encode()).hexdigest()
  d=np.abs(original['oldImg'].astype(int)-original['actual'].astype(int));record['pixelDelta']=int((d[:,:,:3].max(2)>0).sum());record['strong']=int((d[:,:,:3].max(2)>2).sum());assert not np.any(d[:,:,3]) and record['strong']>=500 and np.array_equal(original['actual'],original['newImg']);j['actual']=record;keep();snap()
  if kind in ['pre-low','post-low','high']:
   p.evaluate('window.__kc.freeze(true)');beforeDraw=state()['drawCount']
   def canvasShot(name):
    b=p.locator('#world').screenshot(style='#ui { visibility:hidden !important }',animations='allow');(root/(name+'.png')).write_bytes(b);v=np.asarray(Image.open(BytesIO(b)).convert('RGBA'));assert v.shape==(640,1080,4);return sha256(v.tobytes()).hexdigest()
   beforeRGBA=canvasShot('before-loss') if kind!='high' else None
   assert state()['drawCount']==beforeDraw
   initial=p.evaluate('kind=>window.__kc.fault(kind)',kind);j['faultBefore']=initial;keep()
   if kind!='high':p.wait_for_function('window.__kc.state().mode==="crash"');end=p.evaluate('window.__kc.faultRead()');assert end['before']==end['flight'] and end['mode']=='crash' and end['state']['held'] and not end['state']['measured'],end
   else:p.wait_for_function('!window.__kc.state().measured&&window.__kc.state().time>window.__kc.faultBefore.flight.time+.15');end=p.evaluate('window.__kc.faultRead()');assert end['state']['status']=='flying' and not end['state']['cohort'] and not end['state']['held'],end
   if kind=='post-low':assert end['post'] is not None and end['post']['time']>initial['flight']['time'] and end['post']['notice']=='Terrain contact',end
   if kind!='high':
    afterRGBA=canvasShot('held-canvas');j['heldCanvas']={'before':beforeRGBA,'after':afterRGBA,'size':[1080,640],'drawsBefore':beforeDraw,'drawsAfter':end['state']['drawCount'],'modal':end['uiMessage']};keep()
    assert beforeRGBA==afterRGBA and beforeDraw==end['state']['drawCount'] and 'Dispatch' in end['uiMessage'],j['heldCanvas']
   if kind=='high':
    p.evaluate('window.__kc.repair()');p.wait_for_function('window.__kc.state().time>window.__kc.faultBefore.flight.time+.65')
    settled=state();assert not settled['held'] and not settled['measured'] and not settled['cohort'] and settled['status']=='flying';j['stockAfterExactSourceReappeared']=settled
   j['faultEnd']=end;keep()
  assert not j['errors'];j['passed']=True;keep();print('PASS',record['pixelDelta'],record['strong'],kind,flush=True)
 except BaseException as e:
  fail(e)
  try:snap();print('internal',p.evaluate('window.__kc?.errors'),flush=True)
  except:pass
  raise
 finally:br.close()
