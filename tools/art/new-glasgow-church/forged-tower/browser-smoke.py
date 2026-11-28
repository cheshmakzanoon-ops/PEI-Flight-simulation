"""Actual browser UI-only smoke; original studio geometry / shader proof is separate."""
from pathlib import Path
import hashlib,json,sys,time
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import numpy as np
D=Path(sys.argv[1]);origin='http://127.0.0.1:'+sys.argv[3];q={'status':'incomplete','errors':[],'external':[],'views':{}}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block');page.on('pageerror',lambda e:q['errors'].append(str(e)));page.on('request',lambda r:q['external'].append(r.url) if r.url.startswith(('http:','https:')) and not r.url.startswith(origin+'/') else None)
 page.goto(origin+'/tools/art/new-glasgow-church/forged-tower/',wait_until='networkidle');page.wait_for_function('document.querySelector("#status").textContent.startsWith("Forged detail")');cb=page.locator('canvas')
 def shot(key):
  im=np.array(Image.open(BytesIO(cb.screenshot(animations='disabled'))).convert('RGB'));assert np.std(im)>15 and len(np.unique(im.reshape(-1,3)[::61],axis=0))>10;q['views'][key]={'pixels':list(im.shape),'rgbSHA256':hashlib.sha256(im.tobytes()).hexdigest()};return im
 new=shot('frontNew');page.get_by_role('button',name='Block-in').click();page.wait_for_function('document.querySelector("#status").textContent.startsWith("Original block-in")');old=shot('frontOld');assert np.any(new!=old,axis=2).sum()>500
 page.get_by_role('button',name='Forged detail').click();after=shot('frontRestored');assert np.array_equal(new,after)
 page.get_by_role('button',name='Three-quarter').click();quarter=shot('quarter');assert not np.array_equal(new,quarter)
 page.get_by_role('button',name='Full church').click();whole=shot('whole');assert not np.array_equal(whole,new)
 page.get_by_role('button',name='Ornament front').click();reset=shot('frontReset');assert np.array_equal(new,reset)
 bounds=cb.bounding_box();cx=bounds['x']+bounds['width']*.5;cy=bounds['y']+bounds['height']*.47;page.mouse.move(cx,cy);page.mouse.down();page.mouse.move(cx+75,cy+13,steps=6);page.mouse.up();dragged=shot('drag');assert not np.array_equal(new,dragged)
 page.get_by_role('button',name='Ornament front').click();assert np.array_equal(new,shot('dragReset'))
 href=page.locator('a[data-still]').get_attribute('href');res=page.request.get(href);assert res.status==200 and res.headers['content-type'].startswith('image/webp');q['stillSHA256']=hashlib.sha256(res.body()).hexdigest();assert not q['errors'] and not q['external'];q['status']='PASS browser inspector, original/new toggles, literal reset, two lenses, drag and still link';q['changedFrontBrowserPixels']=int(np.any(new!=old,2).sum());b.close();(D/'browser-receipt.json').write_text(json.dumps(q,indent=2)+'\n');print(q['status'],q['changedFrontBrowserPixels'])
