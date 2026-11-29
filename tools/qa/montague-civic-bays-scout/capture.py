"""Capture actual back buffer read-only from the frozen local flight scout."""
import argparse,base64,functools,http.server,json,threading,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
for k in ('dist','out'):p.add_argument('--'+k,required=True,type=Path)
p.add_argument('--chromium',required=True)
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=False)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
flags=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
report={'scope':'Private north-facing Montague fire hall scout; unchanged stock flight and original stock view only.','cuts':{},'errors':[],'requests':[]}
def save():(a.out/'receipt.json').write_text(json.dumps(report,indent=2)+'\n')
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as server,sync_playwright()as w:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 with w.chromium.launch(executable_path=a.chromium,args=flags)as b:
  route='montague-civic-bays-scout'
  q=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);served=[]
  q.on('response',lambda r:served.append(r)if '/world/buildings/' in r.url else None)
  q.on('pageerror',lambda e:report['errors'].append(str(e)));q.on('console',lambda e:report['errors'].append(e.text)if e.type=='error'else None)
  try:
   q.goto(f'http://127.0.0.1:{server.server_port}/?departure={route}&diagnostics',wait_until='domcontentloaded')
   q.wait_for_function("(s)=>window.islandAirDiagnostics?.site===s&&window.islandAirDiagnostics.mode==='dispatch'&&window.islandAirDiagnostics.buildingTiles?.loading===0&&window.islandAirDiagnostics.buildingTiles?.pending===0",arg=route,timeout=140000)
   report['dispatch']=q.evaluate("()=>{const d=window.islandAirDiagnostics;return [d.site,d.x,d.altitude,d.z,d.groundY,d.camera,d.buildingTiles,d.montagueFoundation]}")
   for name,expected in {'index.json':'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0','tiles.pack':'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'}.items():
    r=next(r for r in served if r.url.endswith('/'+name));actual=hashlib.sha256(r.body()).hexdigest()
    assert actual==expected and r.status==200;report['requests'].append([name,r.status,actual])
   save()
   q.get_by_role('button',name='Begin flight',exact=True).click()
   for i in (319, 376):
    q.wait_for_function("(i)=>!!window.__peiMontagueScout?.[i]",arg=i,timeout=180000)
    s=q.evaluate("(i)=>window.__peiMontagueScout[i]",i)
    assert i<=s['d']<i+8 and s['submittedTileFrame']==s['frame'] and s['viewport']==[0,0,1080,700] and s['status']=='flying'
    assert s['roles']==[{'role':47,'vertices':1935},{'role':48,'vertices':3657}] and len(s['cameraP'])==len(s['cameraV'])==16
    image=base64.b64decode(s.pop('png').split(',',1)[1],validate=True)
    name=f'{i}-original.png';(a.out/name).write_bytes(image);s.update(asset=name,pngSHA256=hashlib.sha256(image).hexdigest())
    report['cuts'][str(i)]=s;save()
    print(i,s['d'],s['position'][1]-s['ground'],s['roles'],s['submittedTileFrame']==s['frame'],flush=True)
   assert not report['errors']
  finally:save()
