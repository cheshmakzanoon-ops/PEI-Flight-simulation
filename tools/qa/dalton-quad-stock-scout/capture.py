"""One stock context only: no material substitutions, time overrides, or candidate."""
from pathlib import Path
import argparse,base64,functools,hashlib,http.server,json,threading
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chromium',required=True)
a=p.parse_args();d=a.out;d.mkdir(parents=True,exist_ok=False)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
r={'scope':'Fresh southwest old unmarked native context only; no optical eligibility/terrain or art update.','errors':[],'cuts':{},'wire':[]}
def save():(d/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as server,sync_playwright()as p:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 flags=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
 with p.chromium.launch(executable_path=a.chromium,args=flags)as b:
  q=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);served=[]
  q.on('response',lambda v:served.append(v)if '/world/buildings/' in v.url else None)
  q.on('pageerror',lambda e:r['errors'].append(str(e)));q.on('console',lambda e:r['errors'].append(e.text)if e.type=='error'else None)
  try:
   q.goto(f'http://127.0.0.1:{server.server_port}/?departure=dalton-heritage-quad-scout&diagnostics',wait_until='domcontentloaded')
   q.wait_for_function("""()=>{const d=window.islandAirDiagnostics,w=window.__quadSouthReady;
    return d?.site==='dalton-heritage-quad-scout'&&d.mode==='dispatch'&&d.camera==='Chase'&&d.buildingTiles?.ready>0&&
    d.buildingTiles.loading===0&&d.buildingTiles.pending===0&&w?.actualOldDrawCalls>0&&w.time===0&&w.patches.every(p=>p.queued&&p.lod===112&&p.subdiv===112&&p.elements===75264);}
   """,timeout=125000)
   r['dispatch']=q.evaluate("()=>window.__quadSouthReady")
   assert r['dispatch']['native']=={'viewport':[1080,700],'samples':4,'css':[1080,700],'dpr':1}
   for key,expected in {'index.json':'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0','tiles.pack':'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'}.items():
    t=next(r for r in served if r.url.endswith('/'+key));actual=hashlib.sha256(t.body()).hexdigest()
    assert t.status==200 and actual==expected;r['wire'].append([key,actual])
   save();q.get_by_role('button',name='Begin flight',exact=True).click()
   for i in (334,382):
    q.wait_for_function("(i)=>!!window.__quadSouthStock?.[i]||!!window.__quadSouthRefusal",arg=i,timeout=155000)
    assert q.evaluate("()=>window.__quadSouthRefusal??null") is None
    s=q.evaluate("(i)=>window.__quadSouthStock[i]",i)
    assert s['native']==r['dispatch']['native'] and s['sim']=='flying' and s['view']==0 and s['y']-s['ground']>=37
    assert i<=s['d']<i+8 and s['prior']['d']<i and s['prior']['time']<s['time']
    assert all(p['queued'] and p['lod']==p['subdiv']==112 and p['elements']==75264 for p in s['patches'])
    data=base64.b64decode(s.pop('img').split(',',1)[1],validate=True);name=f'{i}-stock.png';(d/name).write_bytes(data)
    s.update(asset=name,sha256=hashlib.sha256(data).hexdigest());r['cuts'][str(i)]=s;save();print(i,s['d'],s['y']-s['ground'],flush=True)
   assert not r['errors']
  finally:save()
