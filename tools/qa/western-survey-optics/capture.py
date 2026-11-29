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
report={'scope':'Detached matched-pose readback from unmodified live admission on the fixed Western Prince route. The selected owner alone temporarily displays its live retained base in a QA comparison; no physics or release changes.','routes':{}}
def save():(a.out/'receipt.json').write_text(json.dumps(report,indent=2)+'\n')
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as server,sync_playwright()as w:
 thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
 with w.chromium.launch(executable_path=a.chromium,args=F)as b:
  for route in a.routes.split(','):
   q=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);err=[];served=[];relief=[]
   q.on('response',lambda r:served.append(r)if '/world/buildings/' in r.url else None)
   q.on('response',lambda r:relief.append(r)if '/world/terrain-adaptive/' in r.url else None)
   q.on('pageerror',lambda e:err.append(str(e)));q.on('console',lambda e:err.append(e.text)if e.type=='error'else None)
   entry=report['routes'][route]={'errors':err,'frames':{}}
   q.goto(f'http://127.0.0.1:{server.server_port}/?departure={route}&diagnostics&surveyRelief',wait_until='domcontentloaded')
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
   for i in (300,650):
    q.wait_for_function("(i)=>!!window.__westReliefPair?.frames[i]||!!window.__westReliefPair?.error",arg=i,timeout=470000)
    s=q.evaluate("""async(i)=>{
      const d=window.__westReliefPair;if(d.error)return {error:d.error};const x=d.frames[i];
      return {...x,...Object.fromEntries(await Promise.all(['ordinary','stock','repeat','restored'].map(async n=>[n,{...x[n],hash:await x[n].hash}])))};}""",i)
    if s.get('error'):entry['hold']=s['error'];save();raise ValueError(s['error'])
    assert not err and i<=s['d']<i+8
    assert s['diag']['active']==['7-8','7-9'] and s['diag']['refined']==91
    for arm in ('ordinary','stock','repeat','restored'):
     x=s[arm];file=a.out/f'{i}-{arm}.png';raw=base64.b64decode(x.pop('data').split(',',1)[1]);file.write_bytes(raw)
     aa=np.asarray(Image.open(file).convert('RGBA'));assert aa.shape==(700,1080,4) and hashlib.sha256(aa[::-1].tobytes()).hexdigest()==x['hash']
     x['asset']=file.name;x['pngSHA256']=hashlib.sha256(raw).hexdigest()
    for arm,lane in s['geometry'].items():
     for k,suffix in (('p','f32'),('uv','f32'),('i','u16')):
      raw=base64.b64decode(lane[k],validate=True);path=a.out/f'{i}-{arm}-{k}.{suffix}';path.write_bytes(raw)
      lane[k]=dict(file=path.name,bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest())
    entry['frames'][str(i)]=s;save()
    print(i,s['d'],s['ordinary']['stats'],s['stock']['stats'],flush=True)
   entry['reliefTransport']=[]
   for r in relief:
    if r.status not in (200,206):continue
    b=r.body()
    entry['reliefTransport'].append([r.url.split('/world/terrain-adaptive/')[-1],r.status,len(b),hashlib.sha256(b).hexdigest()])
   assert sorted((path,status,l,h) for path,status,l,h in entry['reliefTransport'])==[
    ('v1/index.json',200,48378,'b459c10444b85a4b7fa33a7a0ccfbf6fa63162e5db4a6344dd08b9b72831dbf0'),
    ('v1/relief-03.pack',200,535813,'b4acdaffe61cc1d0bd60af225535d1209921cb57797d3e6631c12ac36cf2c87d')]
   save()
   q.close()
