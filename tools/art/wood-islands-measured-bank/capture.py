from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
from hashlib import sha256
from base64 import b64decode
import json,sys,re,numpy as np
r=Path(sys.argv[1]);out=r/'captured';out.mkdir()
origin='http://127.0.0.1:4714'
errors=[];outside=[];w=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:(errors.append(m.text) if m.type=='error' else None))
 page.route(re.compile(r'^(?!'+re.escape(origin)+r'/)https?://'),lambda rr:(outside.append(rr.request.url),rr.abort()))
 page.goto(origin+'/',wait_until='domcontentloaded')
 page.wait_for_function('typeof window.shoreDraw==="function"',timeout=50000)
 for view in ('literal','oblique'):
  entries={}
  for mode in ('old','dated','old'):
   a=page.evaluate('([m,v])=>window.shoreDraw(m,v)',[mode,view]);data=b64decode(a.pop('data').split(',')[1]);name=mode+'-'+view+'.png'
   if mode in entries:assert sha256(data).hexdigest()==entries[mode]['sha256']
   (out/name).write_bytes(data);entries[mode]=dict(a,path=name,sha256=sha256(data).hexdigest())
  imgs=[Image.open(out/entries[k]['path']).convert('RGB') for k in ('old','dated')]
  p0,p1=map(np.asarray,imgs);mask=(p0!=p1).any(2);ys,xs=np.where(mask)
  assert len(xs)>3000 and imgs[0].size==(1200,760)
  x0,x1,y0,y1=max(0,int(xs.min())-20),min(1200,int(xs.max())+21),max(0,int(ys.min())-20),min(760,int(ys.max())+21)
  crop=[im.crop((x0,y0,x1,y1)) for im in imgs];n,m=crop[0].size
  panel=Image.new('RGB',(2*n+10,m+32),'#202a30');label=ImageDraw.Draw(panel)
  label.text((9,8),'Old captured mesh, neutral material',fill='white');label.text((n+19,8),'Dated 1 m terrain, simulated flat sea',fill='white')
  panel.paste(crop[0],(0,32));panel.paste(crop[1],(n+10,32));panel.save(out/f'{view}-1x.png')
  w.append(dict(view=view,crop=[x0,y0,x1,y1],registeredOldRestoration=True,images=entries,colorDelta=len(xs)))
 b.close()
(out/'receipt.json').write_text(json.dumps({'scope':'Detached Three.js geometry comparison, not a live or present-day coastline replacement. The original recorded camera is reused with a neutral material and only a small crop, not the original scene shader or optics.','fixtureManifest':sha256((r/'BUILD.sha256').read_bytes()).hexdigest(),'errors':errors,'external':outside,'windows':w},indent=2)+'\n')
assert not errors and not outside
