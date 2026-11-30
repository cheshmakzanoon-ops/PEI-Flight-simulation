"""Capture exactly one unmodified Route 245 contextual flight; keep candidate absent."""
import argparse,base64,functools,gzip,hashlib,http.server,json,struct,threading
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
for s in ('dist','spec','chromium','out'):p.add_argument('--'+s,required=True,type=Path)
a=p.parse_args();A=a.out;A.mkdir(parents=True,exist_ok=False)
S=json.loads(a.spec.read_bytes());W=S['windows'];assert W==[[638,646],[718,726],[820,828]]
R={'scope':S['scope'],'frozenSpec':hashlib.sha256(a.spec.read_bytes()).hexdigest(),'errors':[],'transport':{},'cuts':{}}
H=lambda b:hashlib.sha256(b).hexdigest()
def save():(A/'receipt.json').write_text(json.dumps(R,indent=2)+'\n')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def unpack(info,label,key):
 f=info.pop('data');b=base64.b64decode(f,validate=True)
 assert len(b)==info['bytes'];info['sha256']=H(b)
 fname=f'{label}-{key}.raw';(A/fname).write_bytes(b);info['file']=fname
 return bytes(b)
def frame(q,name):
 native=q['canvas'];assert tuple(native[k]for k in ('w','h','dpr','samples','depth'))==tuple(S['readout'])
 assert len(q['P'])==len(q['V'])==16 and q['flight']['view']==0 and q['flight']['clean']
 for mesh,candidates,sizes in [('ground',['position','uv','normal'],[3,2,3]),('road',['position','normal','color','roadSurface'],[3,3,3,2])]:
  m=q[mesh];assert m['groups']==m['range']==0 and m['defaultCount'] and m['visible'] and m['sceneLayers']==1
  assert set(m['attrs'])==set(candidates),list(m['attrs'])
  n=m['attrs']['position']['n']
  for k,s in zip(candidates,sizes):
   t=m['attrs'][k];assert t['size']==s and t['n']==n and isinstance(t['version'],int) and t['version']>=0
   assert (t['type'],t['normalized'])==(('Int8Array',True)if k=='roadSurface'else('Float32Array',False)),(mesh,k,t)
   raw=unpack(t,name,mesh+'-'+k)
   if mesh=='road':
    lo,hi=S['offline']['roadSpan']; stride=s*(1 if k=='roadSurface' else 4)
    assert H(raw[lo*stride:hi*stride])==S['offline']['roadSelected'][k],('selected old road bytes',k)
    assert H(raw)==S['offline']['roadWhole'][k],('whole old road bytes',k)
  if mesh=='ground':
   assert m['index']['n']==112*112*6 and n==113*113 and m['index']['size']==1 and m['index']['type']=='Uint16Array' and not m['index']['normalized']
   g=unpack(m['index'],name,'ground-index')
   assert H(g)==S['offline']['groundIndex']
   for row in S['offline']['floorFacets']:
    assert list(struct.unpack_from('<3H',g,row['primitive']*6))==row['index']
  else:assert m['index']is None and n==S['offline']['roadN'] and m['matrix'][12:15]==S['offline']['roadOrigin']
  hit=next(x for x in q['hits']if x['which']==mesh);assert hit['count']==(m['index']['n']if m['index']else n)and hit['indexed']==(mesh=='ground')
  assert hit['mode']==4 and hit['offset']==0 and all(hit[k]for k in ('program','vao','d24','depthWrite','defaultDraw'))and not hit['group']
  if mesh=='road':assert hit['classKey']=='pei-road-surface-v3-pavement|mapped-aggregate-b1',hit
 return q
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as server,sync_playwright()as p:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 flags=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
 with p.chromium.launch(executable_path=str(a.chromium),args=flags)as b:
  q=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1)
  responses={}
  q.on('response',lambda v:responses.setdefault(v.url.split('?',1)[0].split('/',3)[-1],v)if '/world/' in v.url else None)
  q.on('pageerror',lambda e:R['errors'].append(str(e)))
  q.on('console',lambda e:R['errors'].append(e.text)if e.type=='error'else None)
  try:
   q.goto(f'http://127.0.0.1:{server.server_port}/?departure=queens-meadow-low&diagnostics',wait_until='domcontentloaded')
   q.wait_for_function("""()=>{const d=window.islandAirDiagnostics,w=window.__route245Board;
    return d?.site==='queens-meadow-low'&&d.mode==='dispatch'&&d.camera==='Chase'&&d.buildingTiles?.ready>0&&
    !d.buildingTiles.loading&&!d.buildingTiles.pending&&w?.time===0&&w.kind==='dispatch';}""",timeout=150000)
   for url,h in S['stockAssets'].items():
    v=responses[url];assert v.status==200,(url,v.status)
    body=v.body();assert H(body)==h,url
    R['transport'][url]={'bytes':len(body),'sha256':h}
    if url.endswith('roads.bin.gz'):
     road=gzip.decompress(body);o=S['owner']['packedOffset'];n=S['owner']['packedBytes']
     assert H(road)==S['roadWorldSHA']and H(road[o:o+n])==S['owner']['packedSHA256'];R['transport']['nrn-row']=S['owner']['packedSHA256']
    for file,n in [('height.bin.gz','terrainRawSHA'),('cover.bin.gz','coverRawSHA')]:
     if url.endswith('/'+file):assert H(gzip.decompress(body))==S['offline'][n]
   s=q.evaluate('()=>window.__route245Board')
   R['dispatch']=frame(s,'dispatch');save()
   assert s['distance']==0 and s['flight']['time']==0 and s['flight']['vertical']==0 and s['flight']['status']=='flying'
   assert abs(s['flight']['agl']-55)<1e-7
   q.get_by_role('button',name='Begin flight',exact=True).click()
   for i,j in W:
    q.wait_for_function("i=>!!window.__route245Flight?.[i]||!!window.__route245Hold",arg=i,timeout=180000)
    assert q.evaluate("()=>window.__route245Hold??null")is None
    s=q.evaluate("i=>window.__route245Flight[i]",i);img=s.pop('image')
    assert s['kind']=='flight' and s['flight']['status']=='flying' and s['flight']['sim']=='flight'and s['flight']['authentic']and s['flight']['begins']==1
    assert s['flight']['agl']>=S['minVirtualClearanceM']and s['prior']['distance']<i<=s['distance']<j and s['prior']['time']<s['time']
    R['cuts'][str(i)]=frame(s,str(i))
    for mesh in ('road','ground'):
     d=R['dispatch'][mesh];m=s[mesh]
     # Reacting to migration is follow-on work; never silently accept a foreign footprint.
     assert d['matrix']==m['matrix']and all(d['attrs'][k]['sha256']==m['attrs'][k]['sha256'] and d['attrs'][k]['version']==m['attrs'][k]['version']for k in m['attrs'])
     if m['index']:assert d['index']['sha256']==m['index']['sha256']
    assert img.startswith('data:image/png;base64,')
    data=base64.b64decode(img.split(',',1)[1],validate=True);assert data[:16]==b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR' and struct.unpack('>II',data[16:24])==(1080,700)
    name=f'{i}-stock.png';(A/name).write_bytes(data);s['image']={'name':name,'sha256':H(data)}
    save();print(i,s['distance'],s['flight']['agl'],flush=True)
   assert not R['errors']
  finally:save()
