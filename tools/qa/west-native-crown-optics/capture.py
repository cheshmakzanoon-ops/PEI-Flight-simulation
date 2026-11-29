"""Root-controlled exact original-app ground visuals; no edits to pose/material/clock."""
import argparse,base64,functools,http.server,json,threading,hashlib
from pathlib import Path
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
for k in ('dist','out'):p.add_argument('--'+k,required=True,type=Path)
p.add_argument('--chromium',required=True)
p.add_argument('--routes',default='west-signed-rise-audit')
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=False)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
F=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
report={'scope':'Color-only opposed original crown roles from fixed native stock flight. No candidate, physics, lighting, geometry, renderer profile or camera change.','routes':{}}
def save():(a.out/'receipt.json').write_text(json.dumps(report,indent=2)+'\n')
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as server,sync_playwright()as w:
 thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
 with w.chromium.launch(executable_path=a.chromium,args=F)as b:
  for route in a.routes.split(','):
   q=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);err=[];served=[]
   q.on('response',lambda r:served.append(r)if '/world/buildings/' in r.url or r.url.endswith('/art/canopy.webp') else None)
   q.on('pageerror',lambda e:err.append(str(e)));q.on('console',lambda e:err.append(e.text)if e.type=='error'else None)
   entry=report['routes'][route]={'errors':err,'frames':{}}
   q.goto(f'http://127.0.0.1:{server.server_port}/?departure={route}&diagnostics',wait_until='domcontentloaded')
   q.wait_for_function("(s)=>window.islandAirDiagnostics?.site===s&&window.islandAirDiagnostics.mode==='dispatch'&&window.islandAirDiagnostics.buildingTiles?.loading===0&&window.islandAirDiagnostics.buildingTiles?.pending===0",arg=route,timeout=140000)
   entry['start']=q.evaluate("()=>[window.islandAirDiagnostics.x,window.islandAirDiagnostics.z,window.islandAirDiagnostics.camera]")
   pins={'index.json':'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0','tiles.pack':'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557','canopy.webp':'bd199a74d29527714e0b214cb66cc95a544992380abc9df1645300ba2680403a'}
   entry['transport']=[]
   for key,pin in pins.items():
    found=[r for r in served if r.url.endswith('/'+key)]
    assert found
    for r in found:
     assert r.status==200 and hashlib.sha256(r.body()).hexdigest()==pin
     entry['transport'].append([key,r.status,pin])
   q.get_by_role('button',name='Begin flight',exact=True).click();save()
   for i in (300,650):
    q.wait_for_function("(i)=>!!window.__westStockOptical?.frames[i]||!!window.__westStockOptical?.errors.length",arg=i,timeout=225000)
    s=q.evaluate("""async(i)=>{
       const a=window.__westStockOptical;if(a.errors.length)return {errors:a.errors};
       const r=a.frames[i],x=r.ordinary;
       const [owner,hash,lut,source,arms]=await Promise.all([x.owner,x.rawHash,r.exactLocalOwnerLutSHA256,
        Promise.all(r.pairedSource),Promise.all(Object.entries(r.arms).map(async ([n,f])=>[n,{...f,hash:await f.hash}]))]);
       const {ordinary, ...other}=r;
       return {...other,exactLocalOwnerLutSHA256:lut,pairedSource:source,
        old:{d:x.d,stats:x.stats,owner,hash,data:x.png,P:x.projection,V:x.view,eye:x.eye,queue:x.sorted},arms:Object.fromEntries(arms)};
      }""",i)
    if s.get('errors'):entry['hold']=s['errors'];save();raise ValueError(s['errors'])
    assert i<=s['old']['d']<i+8 and not err
    for k,v in [('old',s['old']),*s['arms'].items()]:
     f=a.out/f'{i}-{k}.png';b=base64.b64decode(v.pop('data').split(',',1)[1],validate=True);f.write_bytes(b)
     p=np.asarray(Image.open(f).convert('RGBA'));assert p.shape==(700,1080,4) and hashlib.sha256(p[::-1].tobytes()).hexdigest()==v['hash']
     v['asset']=f.name;v['pngSHA256']=hashlib.sha256(b).hexdigest()
    entry['frames'][str(i)]=s;save()
    print(i,s['old']['d'],len(s['physical']),s['old']['stats'],flush=True)
   q.close()
