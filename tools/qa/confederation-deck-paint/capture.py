import argparse,atexit,base64,hashlib,json,math,os,re,shutil,subprocess,sys,time,urllib.request
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser();parser.add_argument('work',type=Path);parser.add_argument('--port',type=int,default=4760);arg=parser.parse_args()
d=arg.work;o=d/'native';o.mkdir(exist_ok=True);receipt={'errors':[],'captures':[]};save=lambda:(o/'receipt.json').write_text(json.dumps(receipt,indent=1)+'\n')
server=subprocess.Popen([sys.executable,str(d/'qa/serve.py'),'--port',str(arg.port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
atexit.register(lambda:server.terminate()if server.poll()is None else None);url=f'http://127.0.0.1:{arg.port}';sha=lambda b:hashlib.sha256(b).hexdigest()
for _ in range(60):
 try:urllib.request.urlopen(url,timeout=1).read(1);break
 except OSError:time.sleep(.1)
with sync_playwright()as pw:
 bro=pw.chromium.launch(executable_path=os.getenv('PEI_CHROME')or shutil.which('chromium')or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=bro.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block')
 def error(x):receipt['errors'].append(str(x));save();print('ERROR',str(x)[:900],flush=True)
 page.on('pageerror',error);page.on('console',lambda m:error(m.text)if m.type=='error'else None);page.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda r:(error('foreign request '+r.request.url),r.abort()))
 page.goto(url+'/?departure=bridge&diagnostics',wait_until='domcontentloaded')
 page.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site==='bridge'",timeout=120000)
 page.get_by_role('button',name='Begin flight',exact=True).click()
 page.wait_for_function("window.__bridgePaintReady?.().mode==='flight'&&window.__bridgePaintReady?.().view==='Chase'&&window.__bridgePaintReady?.().mainland",timeout=150000)
 positions=[]
 for i,category in enumerate(['flight','flight','close','shift']):
  if i==1:page.wait_for_function("([x,z])=>{const s=window.__bridgePaintReady();return Math.hypot(x-s.x,z-s.z)>65;}",arg=positions[0],timeout=180000)
  r=page.evaluate("v=>window.__bridgePaintFrame(v)",category);pose=r['pose'];positions.append([pose['x'],pose['z']]);pixels={};meta={};seg={}
  for k,f in r.pop('frames').items():
   b=base64.b64decode(f.pop('png').split(',',1)[1]);im=np.array(Image.open(BytesIO(b)).convert('RGBA'));pixels[k]=im;(o/f'{i}-{k}.png').write_bytes(b)
   q=f.pop('order');protected=[p for p in q if not p.startswith('dash:')];meta[k]=dict(**f,queue=sha(json.dumps(q,separators=(',',':')).encode()),protected=sha(json.dumps(protected,separators=(',',':')).encode()),png=sha(b),rgba=sha(im.tobytes()))
  r['frames']=meta;receipt['captures'].append(r);save()
  O,S=pixels['new'],pixels['stock'];diff=(S!=O).any(2);om=(pixels['oldPink']!=pixels['oldGreen']).any(2);nm=(pixels['newPink']!=pixels['newGreen']).any(2);guard=om|nm
  red=pixels['newPink'][:,:,0].astype(int)-pixels['newGreen'][:,:,0].astype(int)
  r['score']={'nativePx':int(diff.sum()),'newPaint':int(nm.sum()),'newCentre':int((nm&(red>0)).sum()),'newEdges':int((nm&(red<0)).sum()),'priorDash':int(om.sum()),'outside':int((diff&~guard).sum()),'alphaIdentical':all(np.array_equal(a[:,:,3],S[:,:,3])for a in pixels.values()),'restore':np.array_equal(O,pixels['native'])and np.array_equal(O,pixels['restore']),'sameOtherOwners':len({a['protected']for a in meta.values()})==1}
  save();print(i,category,r['score'], 'actual old/new hits',meta['stock']['hit'],meta['native']['hit'],flush=True)
 bro.close()
