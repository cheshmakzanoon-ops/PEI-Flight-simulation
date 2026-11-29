"""Root-controlled exact original-app ground visuals; no edits to pose/material/clock."""
import argparse,base64,functools,http.server,json,threading,hashlib
from pathlib import Path
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
for k in ('dist','out'):p.add_argument('--'+k,required=True,type=Path)
p.add_argument('--chromium',required=True)
p.add_argument('--routes',default='souris-waterfront-pass')
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=False)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
F=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
report={'scope':'Only native original registered Main Street wall role, through two unchanged actual Chase exposures. No candidate or altered viewer.','routes':{}}
def save():(a.out/'receipt.json').write_text(json.dumps(report,indent=2)+'\n')
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as server,sync_playwright()as w:
 thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
 with w.chromium.launch(executable_path=a.chromium,args=F)as b:
  for route in a.routes.split(','):
   q=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);err=[];served=[]
   q.on('response',lambda r:served.append(r)if '/world/buildings/' in r.url else None)
   q.on('pageerror',lambda e:err.append(str(e)));q.on('console',lambda e:err.append(e.text)if e.type=='error'else None)
   entry=report['routes'][route]={'errors':err,'frames':{}}
   q.goto(f'http://127.0.0.1:{server.server_port}/?departure={route}&diagnostics',wait_until='domcontentloaded')
   q.wait_for_function("(s)=>window.islandAirDiagnostics?.site===s&&window.islandAirDiagnostics.mode==='dispatch'&&window.islandAirDiagnostics.buildingTiles?.loading===0&&window.islandAirDiagnostics.buildingTiles?.pending===0",arg=route,timeout=140000)
   entry['start']=q.evaluate("()=>[window.islandAirDiagnostics.x,window.islandAirDiagnostics.z,window.islandAirDiagnostics.camera]")
   pins={'index.json':'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0','tiles.pack':'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'}
   entry['transport']=[]
   for key,pin in pins.items():
    found=[r for r in served if r.url.endswith('/'+key)]
    assert found
    for r in found:
     assert r.status==200 and hashlib.sha256(r.body()).hexdigest()==pin
     entry['transport'].append([key,r.status,pin])
   q.get_by_role('button',name='Begin flight',exact=True).click();save()
   for i in (536,561):
    q.wait_for_function("(i)=>!!window.__sourisFrontOptical?.frames[i]||!!window.__sourisFrontOptical?.errors.length",arg=i,timeout=260000)
    s=q.evaluate("""async(i)=>{
      const w=window.__sourisFrontOptical;if(w.errors.length)return {errors:w.errors};
      const f=w.frames[i],x=f.old;
      const [own,h,raw]=await Promise.all([x.native,x.originalFrameHash,
       Promise.all(Object.entries(f.arms).map(async ([k,b])=>[k,{...b,sha:await b.sha}]))]);
      return {...f,old:{...x,native:own,originalFrameHash:h},arms:Object.fromEntries(raw)};
     }""",i)
    if s.get('errors'):entry['hold']=s['errors'];save();raise ValueError(s['errors'])
    old=s['old'];assert i<=old['d']<i+8 and not err
    old['png']=old.pop('originalPNG');old['sha']=old.pop('originalFrameHash')
    for k,v in [('old',old),*s['arms'].items()]:
     path=a.out/f'{i}-{k}.png';b=base64.b64decode(v.pop('png').split(',',1)[1],validate=True);path.write_bytes(b)
     z=np.asarray(Image.open(path).convert('RGBA'));assert z.shape==(700,1080,4) and hashlib.sha256(z[::-1].tobytes()).hexdigest()==v['sha']
     v['asset']=path.name;v['pngSHA256']=hashlib.sha256(b).hexdigest()
    entry['frames'][str(i)]=s;save()
    print(i,old['d'],s['ranges'],s['arms']['frontA']['actual'],flush=True)
   q.close()
