"""One original Wellington vehicle sightline. No candidate, marker, or pose assignment."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,base64,functools,hashlib,http.server,json,threading,struct,numpy as np

p=argparse.ArgumentParser()
for s in ('dist','case','owner','chromium','out'):p.add_argument('--'+s,type=Path,required=True)
a=p.parse_args();d=a.out;d.mkdir(parents=True,exist_ok=False)
case=json.loads(a.case.read_bytes());owner=json.loads(a.owner.read_bytes())
assert case['windows']==[[243,251],[279,287]]
R={'scope':'Detached genuinely advancing stock Wellington context only. Native optical/shape eligibility absent.', 'errors':[],'cuts':{},'transport':{}}
def save():(d/'receipt.json').write_text(json.dumps(R,indent=2)+'\n')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
H=lambda b:hashlib.sha256(b).hexdigest()
keys={**{n:v['digest']for n,v in owner['attributes'].items()},**owner['shaders']}
def verify(q):
 assert q['native']=={'viewport':[1080,700],'css':[1080,700],'dpr':1,'samples':4,'depth':24}
 assert q['expectedSource']==owner['atlas'] and q['oldProgramSource']=={'ok':True,'hashes':keys}
 assert q['ownerMesh']['id']=='q02321' and q['ownerMesh']['vertices']==24897 and q['ownerMesh']['index']is None
 assert np.array_equal(np.array(q['ownerMesh']['matrix'],dtype='<f4'),np.array(owner['M'],dtype='<f4'))
 ds=q['draws'];assert ds==[{'mode':4,'first':0,'n':24897,'linked':True,'depth':True,'programOwner':True}],ds
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as server,sync_playwright()as p:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 flags=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
 with p.chromium.launch(executable_path=str(a.chromium),args=flags)as b:
  q=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);responses=[]
  q.on('response',lambda v:responses.append(v)if '/world/buildings/' in v.url else None)
  q.on('pageerror',lambda e:R['errors'].append(str(e)))
  q.on('console',lambda e:R['errors'].append(e.text)if e.type=='error'else None)
  try:
   q.goto(f'http://127.0.0.1:{server.server_port}/?departure=wellington-roof-scout&diagnostics',wait_until='domcontentloaded')
   q.wait_for_function("""()=>{const d=window.islandAirDiagnostics,w=window.__wellReady;
     return d?.site==='wellington-roof-scout'&&d.mode==='dispatch'&&d.camera==='Chase'&&d.buildingTiles?.ready>0&&
      !d.buildingTiles.loading&&!d.buildingTiles.pending&&w?.time===0&&w.oldProgramSource?.ok&&w.draws?.length===1;}""",timeout=135000)
   R['dispatch']=q.evaluate('()=>window.__wellReady');save()
   verify(R['dispatch'])
   assert R['dispatch']['time']==0 and R['dispatch']['d']<1e-9 and R['dispatch']['vy']==0 and not R['dispatch']['ground']; assert abs(R['dispatch']['agl']-case['site']['height'])<1e-7
   for name,key in [('index.json','index'),('tiles.pack','atlas')]:
    req=next(x for x in responses if x.url.endswith('/'+name));raw=req.body()
    assert req.status==200 and H(raw)==owner[key]
    R['transport'][name]={'size':len(raw),'sha256':H(raw)}
    if key=='atlas':
     k,n=owner['wireOffset'],owner['wireLength']
     assert H(raw[k:k+n])==owner['wire'];R['transport']['q02321']=owner['wire']
   save();q.get_by_role('button',name='Begin flight',exact=True).click()
   for i,j in case['windows']:
    q.wait_for_function("(i)=>!!window.__wellCuts?.[i]||!!window.__wellRefusal",arg=i,timeout=155000)
    assert q.evaluate("()=>window.__wellRefusal??null")is None
    s=q.evaluate("(i)=>window.__wellCuts[i]",i);verify(s)
    assert s['sim']=='flying' and s['view']==0 and s['agl']>=40 and i<=s['d']<j and s['prior']['d']<i and s['prior']['t']<s['time']
    data=base64.b64decode(s.pop('img').split(',',1)[1],validate=True);assert data[:16]==b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR' and struct.unpack('>II',data[16:24])==(1080,700);name=f'{i}-stock.png';(d/name).write_bytes(data)
    s.update(image=name,sha256=H(data));R['cuts'][str(i)]=s;save()
    print(i,s['d'],s['agl'],flush=True)
   assert not R['errors']
  finally:save()
