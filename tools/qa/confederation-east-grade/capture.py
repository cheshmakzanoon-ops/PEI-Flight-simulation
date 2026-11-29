"""Native r187 same-tick next ordinary camera, full renderer composition, matched old/new visuals."""
import argparse,atexit,base64,hashlib,json,os,re,shutil,subprocess,sys,time,urllib.request
from pathlib import Path
from io import BytesIO
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('work',type=Path);ap.add_argument('--port',type=int,default=4771);a=ap.parse_args();d=a.work;o=d/'native';o.mkdir(exist_ok=True);receipt={'errors':[],'captures':[]};save=lambda:(o/'receipt.json').write_text(json.dumps(receipt,indent=1)+'\n')
server=subprocess.Popen([sys.executable,str(d/'qa/serve.py'),'--port',str(a.port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
atexit.register(lambda:server.terminate()if server.poll()is None else None);url=f'http://127.0.0.1:{a.port}';sha=lambda b:hashlib.sha256(b).hexdigest()
for _ in range(80):
 try:urllib.request.urlopen(url,timeout=1).read(1);break
 except OSError:time.sleep(.1)
def extract(url):
 b=base64.b64decode(url.split(',',1)[1]);return b,np.array(Image.open(BytesIO(b)).convert('RGBA'))
with sync_playwright()as pw:
 bro=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=bro.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block')
 def error(x):receipt['errors'].append(str(x));save();print('ERROR',str(x)[:700],flush=True)
 page.on('pageerror',error);page.on('console',lambda m:error(m.text)if m.type=='error'else None);page.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda r:(error('foreign request '+r.request.url),r.abort()))
 page.goto(url+'/?departure=bridge&diagnostics',wait_until='domcontentloaded')
 page.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site==='bridge'",timeout=120000)
 page.get_by_role('button',name='Begin flight',exact=True).click()
 page.wait_for_function("window.__eastGradeStatus?.().mode==='flight'&&window.__eastGradeStatus?.().view==='Chase'&&window.__eastGradeStatus?.().mainland",timeout=150000)
 position=[]
 for i,kind in enumerate(['flight','flight','oblique']):
  if i==1:page.wait_for_function("([x,z])=>{const s=window.__eastGradeStatus();return Math.hypot(x-s.x,z-s.z)>65;}",arg=position[0],timeout=180000)
  r=page.evaluate("v=>window.__eastGradeNext(v)",kind);p=r['pose'];position.append([p['x'],p['z']]);raw,ordinary=extract(r.pop('sameNativeTick'));(o/f'{i}-ordinary.png').write_bytes(raw);r['actualLiveTick']={'png':sha(raw),'rgba':sha(ordinary.tobytes())};pix={};meta={}
  for k, f in r.pop('frames').items():
   b,m=extract(f.pop('png'));(o/f'{i}-{k}.png').write_bytes(b);pix[k]=m;order=f.pop('queue');meta[k]={**f,'png':sha(b),'rgba':sha(m.tobytes()),'queue':sha(json.dumps(order,separators=(',',':')).encode())}
  r['frames']=meta;N,O=pix['native'],pix['stock'];changed=np.any(N!=O,axis=2);old=np.any(pix['oldPink']!=pix['oldGreen'],axis=2);new=np.any(pix['newPink']!=pix['newGreen'],axis=2);union=old|new;D=np.max(abs(N[:,:,:3].astype('int16')-O[:,:,:3].astype('int16')),axis=2);yy,xx=np.where(changed)
  r['score']={'changed':int(changed.sum()),'above2':int(np.sum(D>2)),'oldOnlySupport':int(np.sum(old&~new)),'newOnlySupport':int(np.sum(new&~old)),'bothSupport':int(np.sum(old&new)),'outsideChangedFacesAndShafts':int(np.sum(changed&~union)),'alphaIdentical':all(np.array_equal(N[:,:,3],v[:,:,3])for v in pix.values()),'sameSortedOwnerMaterialQueue':len({f['queue']for f in meta.values()})==1,'sameSubmission':len({(f['calls'],f['triangles'])for f in meta.values()})==1,'exactRestore':np.array_equal(N,pix['restored']),'actualOrdinarySamePixels':np.array_equal(ordinary,N) if kind=='flight' else None,'bbox':[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())]if len(xx)else None}
  receipt['captures'].append(r);save();print(i,kind,r['score'],r['coast'],flush=True)
 bro.close()
