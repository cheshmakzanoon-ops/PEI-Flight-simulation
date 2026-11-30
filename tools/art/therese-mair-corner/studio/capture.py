"""Capture an original detached exterior in a plainly labeled studio, not the PEI player."""
from pathlib import Path
from functools import partial
import hashlib,http.server,json,os,re,threading
from playwright.sync_api import sync_playwright
from PIL import Image
root=Path(__file__).resolve().parent; dist=root/'dist'
out=root/'native';out.mkdir(mode=0o700)
h=lambda b:hashlib.sha256(b).hexdigest()
def save(p):(out/'receipt.json').write_text(json.dumps(p,indent=2)+'\n')
rec={'scope':'Detached interpretive studio, no world placement, not as-built/no photos',
     'authorSource':h((root.parent/'mair.ts').read_bytes()),'dist':{},'views':[],'errors':[]}
for f in dist.rglob('*'):
 if f.is_file():rec['dist'][f.relative_to(dist).as_posix()]=h(f.read_bytes())
assert len(rec['dist'])>=2
save(rec)
handler=partial(http.server.SimpleHTTPRequestHandler,directory=str(dist))
with http.server.ThreadingHTTPServer(('127.0.0.1',0),handler) as host,sync_playwright()as pw:
 worker=threading.Thread(target=host.serve_forever,daemon=True);worker.start()
 base=f'http://127.0.0.1:{host.server_port}/';
 with pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']) as browser:
  page=browser.new_page(viewport={'width':1600,'height':1000},device_scale_factor=1,service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  page.on('pageerror',lambda e:rec['errors'].append(str(e)))
  page.on('console',lambda m:rec['errors'].append(m.text)if m.type=='error' and 'favicon' not in m.text else None)
  try:
   for view in ['corner','shop','dwelling','eaves']:
    page.goto(base+'?view='+view,wait_until='domcontentloaded',timeout=55000)
    page.wait_for_function('()=>typeof window.__mairStudioReceipt==="function"',timeout=45000)
    meta=page.evaluate('window.__mairStudioReceipt()')
    assert meta['view']==view and meta['triangles']>5000 and meta['calls']>=14 and meta['samples']==4 and meta['error']==meta['shaderErrors']==0
    f=out/(view+'.png')
    page.locator('#frame').screenshot(path=f,animations='allow',timeout=30000)
    with Image.open(f)as im:
     assert im.size==(1600,1000) and im.mode in ('RGBA','RGB') and len(set(im.getdata()))>500
    rec['views'].append(meta|{'file':f.name,'sha256':h(f.read_bytes())});save(rec)
   assert not rec['errors'],rec['errors']
  except Exception as e:rec['errors'].append(repr(e));save(rec);raise
  finally:host.shutdown();worker.join()
print(json.dumps(rec))
