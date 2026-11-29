import argparse,base64,hashlib,json,os,re,subprocess,sys,time,urllib.request
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('work',type=Path);p.add_argument('port',type=int)
p.add_argument('--close',action='store_true');a=p.parse_args()
D=a.work;port=a.port;u=f'http://127.0.0.1:{port}'
out=D/('yard-close' if a.close else 'yard-chase');out.mkdir(exist_ok=True)
site='cape-bear-private-base-look' if a.close else 'cape-bear-museum-low';view='Scenery' if a.close else 'Chase'
server=subprocess.Popen([sys.executable,str(D/'qa/serve.py'),'--port',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
result={'scope':'Detached historical vegetation scope. Four registered synthetic modeled roots and their original shadow draw instances are contested; flight and ground are stock.','location':site,'errors':[],'outside':[],'frames':[]}
name=out/'receipt.json'
def save():name.write_text(json.dumps(result,indent=2)+'\n')
def rgba(x):return np.asarray(Image.open(BytesIO(x)).convert('RGBA'))
def sha(x):return hashlib.sha256(x).hexdigest()
try:
 for i in range(100):
  try:urllib.request.urlopen(u+'/').close();break
  except OSError:time.sleep(.15)
 with sync_playwright()as api:
  b=api.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  tab=b.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block')
  tab.on('pageerror',lambda e:(result['errors'].append(str(e)),save()))
  tab.on('console',lambda e:(result['errors'].append(e.text),save())if e.type=='error'else None)
  tab.route(re.compile(r'^(?!'+re.escape(u)+r'/)https?://'),lambda r:(result['outside'].append(r.request.url),r.abort()))
  tab.add_init_script('window.__capeYardQA=true')
  tab.goto(u+'/?departure='+site+'&diagnostics'+('&sceneryObserver' if a.close else ''),wait_until='domcontentloaded')
  tab.wait_for_function("s=>{const q=window.__capeYardState?.();return q?.mode==='dispatch'&&q.site===s&&q.ready}",arg=site,timeout=150000)
  tab.get_by_role('button',name='Begin flight',exact=True).click()
  if a.close:
   tab.wait_for_function("window.__capeYardState?.().mode==='flight'",timeout=12000)
   for _ in range(3):tab.keyboard.press('v')
  first=None
  for index,t in enumerate([.28] if a.close else [.94,1.94]):
   tab.wait_for_function("([v,t])=>{const x=window.__capeYardState?.();return x?.mode==='flight'&&x.view===v&&x.t>=t}",arg=[view,t],timeout=100000)
   if first is not None:tab.wait_for_function("([x,z])=>{const k=window.__capeYardState();return Math.hypot(k.x-x,k.z-z)>35;}",arg=first,timeout=100000)
   f=tab.evaluate('window.__capeYardCapture()');ims={}
   if first is None:first=[f['pose']['x'],f['pose']['z']]
   for x in f['results']:
    raw=base64.b64decode(x.pop('rgba').split(',',1)[1]);img=rgba(raw)
    (out/f"{index}-{x['state']}.png").write_bytes(raw)
    x.update({'pngHash':sha(raw),'rgbaHash':sha(img.tobytes())});ims[x['state']]=img
   a0,hide,r=[ims[x]for x in ('ordinary','remove','restore')]
   scope=np.any(ims['pinA'][:,:,:3]!=ims['pinB'][:,:,:3],axis=2)
   m=np.max(np.abs(a0[:,:,:3].astype('i2')-hide[:,:,:3].astype('i2')),axis=2)
   f['score']={'visibleSignedMask':int(scope.sum()),'changedRGB':int((m>0).sum()),'rgbOver2':int((m>2).sum()),
    'outsideRGB':int(((m>0)&~scope).sum()),'alphaExact':all(np.array_equal(q[:,:,3],a0[:,:,3]) for q in ims.values()),
    'exactStockReturn':bool(np.array_equal(a0,r)),'sameCalls':len({q['calls']for q in f['results']})==1,
    'sameSubmittedTriangles':len({q['triangles']for q in f['results']})==1}
   result['frames'].append(f);save();print(f['pose'],f['score'],flush=True)
  b.close()
 assert not result['errors']and not result['outside']
 for f in result['frames']:
  s=f['score'];assert f['pose']['alive']=='flying' and f['gl']==0 and len(f['pins'])==4
  assert s['outsideRGB']==0 and s['alphaExact']and s['exactStockReturn']and s['sameCalls']and s['sameSubmittedTriangles'],s
  assert s['rgbOver2']>=150,s
finally:
 save();server.terminate()
