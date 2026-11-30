"""Inspect the detached exact generic service-wall Three.js study, not a flight."""
import argparse,base64,functools,hashlib,http.server,json,threading
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser(description=__doc__)
for k in ('dist','chromium','out'):p.add_argument('--'+k,type=Path,required=True)
p.add_argument('--views',default='joinery,low')
a=p.parse_args();a.out.mkdir(exist_ok=False,parents=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
r={'scope':'Actual detached Three.js chamber under the same two/three controlled cameras. No game, source map, or player frame-rate claim.','errors':[],'views':{}}
H=lambda b:hashlib.sha256(b).hexdigest()
def save():(a.out/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as srv,sync_playwright()as p:
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 flags=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
 with p.chromium.launch(executable_path=str(a.chromium),args=flags)as b:
  q=b.new_page(viewport={'width':960,'height':600},device_scale_factor=1)
  q.on('pageerror',lambda e:r['errors'].append(str(e)));q.on('console',lambda m:r['errors'].append(m.text)if m.type=='error'else None)
  try:
   q.goto(f'http://127.0.0.1:{srv.server_port}/',wait_until='networkidle')
   q.wait_for_function('typeof window.serviceSidingStudy?.render==="function"',timeout=30000)
   for view in a.views.split(','):
    arms={}
    for n,m in [('old','old'),('neutral','neutral'),('service','service'),('serviceRepeat','service'),('restore','old')]:
      value=q.evaluate("""([view,mode])=>{window.serviceSidingStudy.render(view,mode);const report=window.serviceSidingStudy.receipt();const c=document.querySelector('canvas#studio');
        if(!c)throw new Error('No genuine studio canvas');return {report,renderer:{w:c.width,h:c.height,dpr:devicePixelRatio},
          data:c.toDataURL('image/png')};}""",[view,m])
      url=value.pop('data');png=base64.b64decode(url.split(',',1)[1],validate=True)
      name=a.out/(f'{view}-{n}.png');name.write_bytes(png)
      image=Image.open(name).convert('RGBA')
      assert image.size==(960,600) and value['renderer']=={'w':960,'h':600,'dpr':1}
      value['png']={'name':name.name,'sha256':H(png)}
      arms[n]=(value,np.array(image))
    old=arms['old'][1];live=arms['service'][1]
    eq=lambda k:np.array_equal(arms[k][1],old)
    assert eq('neutral') and eq('restore') and np.array_equal(live,arms['serviceRepeat'][1])
    keys=('width','height','samples','calls','triangles','projection','viewMatrix','model','geometry','source')
    exact=lambda arm:{key:arms[arm][0]['report'][key] for key in keys}
    assert all(exact(arm)==exact('old') for arm in arms)
    ref=exact('old');assert ref['samples']==4 and ref['triangles']==16 and ref['calls']==2
    assert np.array_equal(old[...,3],live[...,3])
    delta=np.abs(live[...,:3].astype(np.int16)-old[...,:3].astype(np.int16)).max(-1)
    ys,xs=np.nonzero(delta>1)
    assert len(xs)>=70
    r['views'][view]={'actualArms':{k:v[0] for k,v in arms.items()},'exactNeutralOld':True,'exactRestoreOld':True,
       'alphaExact':True,'changedRGBOverOne':int(len(xs)),'changedRGBMax':int(delta.max()),
       'affectedBox':[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1]}
    save()
   assert not r['errors']
  finally:save()
