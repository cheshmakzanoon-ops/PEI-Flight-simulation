import argparse,base64,hashlib,json,os,re,struct,subprocess,sys,time,urllib.request
from pathlib import Path
import numpy as np
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('work',type=Path);ap.add_argument('--port',type=int,default=4782);a=ap.parse_args();d=a.work
s=subprocess.Popen([sys.executable,str(d/'qa/serve.py'),'--port',str(a.port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
origin=f'http://127.0.0.1:{a.port}'; out=d/'native';out.mkdir(exist_ok=True)
receipt={'scope':'Two ordinary Standard flights frames from private Cape Bear route only; stock lighthouse marker; no proposed art or grade.', 'errors':[],'external':[],'captures':[]}
sha=lambda b: hashlib.sha256(b).hexdigest()
def save(): (out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
def read(data,name):
  b=base64.b64decode(data.split(',',1)[1]);(out/name).write_bytes(b)
  a=np.asarray(Image.open(BytesIO(b)).convert('RGBA'))
  return a,{'file':name,'png':sha(b),'rgba':sha(a.tobytes())}
try:
 for i in range(120):
  try:urllib.request.urlopen(origin+'/').read(1);break
  except OSError:time.sleep(.15)
 with sync_playwright()as pw:
  b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block')
  page.on('pageerror',lambda e:(receipt['errors'].append(str(e)),save()))
  page.on('console',lambda e:(receipt['errors'].append(e.text),save())if e.type=='error'else None)
  page.route(re.compile(r'^(?!'+re.escape(origin)+r'/)https?://'),lambda r:(receipt['external'].append(r.request.url),r.abort()))
  page.add_init_script('window.__capeBearSurveyQA=true')
  page.goto(origin+'/?departure=cape-bear-museum-low&diagnostics',wait_until='domcontentloaded')
  page.wait_for_function("window.__capeBearStatus?.().mode==='dispatch'&&window.__capeBearStatus?.().site==='cape-bear-museum-low'&&window.__capeBearStatus?.().ready",timeout=150000)
  page.get_by_role('button',name='Begin flight',exact=True).click()
  page.wait_for_function("window.__capeBearStatus?.().mode==='flight'&&window.__capeBearStatus?.().t>=.83&&window.__capeBearStatus?.().view==='Chase'",timeout=140000)
  first=None
  for i in range(2):
   if first is not None:page.wait_for_function("([a,b])=>{const f=window.__capeBearStatus();return Math.hypot(f.x-a,f.z-b)>=36.3;}",arg=first,timeout=110000)
   x=page.evaluate("window.__capeBearNext()")
   f=x['pose'];first=[f['x'],f['z']] if first is None else first
   real,meta=read(x.pop('frame'),f'{i}-ordinary.png');colors={}
   x['ordinary']=meta
   for k,o in x['frames'].items(): colors[k],record=read(o.pop('png'),f'{i}-{k}.png');o.update(record)
   placed=x['frozen'].pop('words');actual=sha(struct.pack('<'+'f'*len(placed),*placed))
   x['frozen']['actualBodyPositionSHA256']=actual
   x['frozen']['matchesExactStockOwner']=actual==x['frozen']['expected']
   assert x['frozen']['matchesExactStockOwner'],'Unexpected actual old owner coordinates'
   mask=np.any(colors['pink']!=colors['green'],axis=2)
   y,xs=np.where(mask);x['nativeExactRestore']=np.array_equal(real,colors['restore'])
   x['chosenVisibleStockPixels']=int(mask.sum());x['bbox']=[int(xs.min()),int(y.min()),int(xs.max()),int(y.max())]if len(y)else None
   x['nativeAlpha']=all(np.array_equal(real[:,:,3],r[:,:,3]) for r in colors.values())
   x['sameTriangleAndCallCounts']=len({(v['calls'],v['triangles'])for v in x['frames'].values()})==1
   receipt['captures'].append(x);save();print({k:x[k]for k in ('pose','nativeExactRestore','chosenVisibleStockPixels','bbox','nativeAlpha','sameTriangleAndCallCounts')},flush=True)
  b.close()
 assert not receipt['errors'] and not receipt['external']
 assert all(v['chosenVisibleStockPixels']>=250 and v['nativeExactRestore'] and v['nativeAlpha'] and v['sameTriangleAndCallCounts'] for v in receipt['captures'])
finally:
 save();s.terminate()
