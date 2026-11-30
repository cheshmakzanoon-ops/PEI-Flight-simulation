"""Exact detached road elevation replacement, both arms with unchanged modeled building and context."""
from pathlib import Path
from hashlib import sha256
import argparse,base64,http.server,functools,json,re,threading,io
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--dry',action='store_true');p.add_argument('--chromium',type=Path);a=p.parse_args()
root=Path(__file__).resolve().parent
def h(b):return sha256(b).hexdigest()
def check(fn):
 b=(root/fn).read_bytes();keys=[]
 for line in b.decode().splitlines():
  s,k=line.split('  ',1);r=root/k
  assert k not in keys and r.resolve().is_relative_to(root) and r.is_file() and not r.is_symlink() and h(r.read_bytes())==s
  keys.append(k)
 return h(b),keys
source,src=check('SOURCE.sha256');build,dst=check('BUILD.sha256')
assert {'index.html','road-seat-preview.ts','DETACHED-CONTEXT.json','ROAD-SEAT.json','capture-road-seat.py','seat-local-road.py'}<=set(src)
assert set(dst)=={str(k.relative_to(root)) for k in (root/'dist').rglob('*') if k.is_file()}
cdata=(root/'DETACHED-CONTEXT.json').read_bytes();cg=json.loads(cdata)
assert h(cdata)=='d78f83a38babcf6c6f934fff695075b2221947faffd8ef5bbb3cb3b1a961c5c3'
assert cg['ground']['emittedTriangles']==18 and cg['road']['emittedTriangles']==10 and 12196 in cg['ground']['sourceTriangleIds']
shape=(root/'ROAD-SEAT.json').read_bytes();road=json.loads(shape)
assert h(shape)=='3efcca0c1f23b4551e0b0fef5f6e0be01dee718a7d89fd398a0e61f97fc9373d' and road['newTriangles']==54
one='464af9f68b2cdce5e14c3839acd0a287954d1281446f1767f3f3c9e3bc44eca3'
assert h((root/'dist/models/broadway-236-corner.glb').read_bytes())==one
ev=root/'results'; assert not ev.exists()
scope='three fixed Kensington detached road seats, identical PBR and same full model, no player'
if a.dry:
 assert a.chromium is None
 print(json.dumps({'dry':True,'source':source,'build':build,'detached':True}));raise SystemExit
grant=json.loads((root/'ROOT-KENSINGTON-ROAD-SEAT-ONCE.json').read_bytes())
assert a.chromium.is_file()and grant=={'source':source,'build':build,'scope':scope}
ev.mkdir();(ev/'CONSUMED.json').write_text(json.dumps(grant)+'\n')
r={'scope':scope,'source':source,'build':build,'geometrySHA256':h(cdata),'roadSeatSHA256':h(shape),'complete':False,'frames':[]}
def save():
 f=ev/'receipt.next';f.write_text(json.dumps(r,indent=2,allow_nan=False)+'\n');f.replace(ev/'receipt.json')
save()
class Local(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
from playwright.sync_api import sync_playwright
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Local,directory=str(root/'dist')))as server,sync_playwright()as p:
 threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
 with p.chromium.launch(executable_path=str(a.chromium),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as boot:
  ctx=boot.new_context(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
  ctx.route('**/*',lambda q:q.continue_() if q.request.url.startswith(url) else q.abort())
  for lens in ('street','edge','overview'):
   pair=[]
   for mode in ('old','seated'):
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text)if e.type=='error'else None)
    assert page.goto(url+f'?mode={mode}&lens={lens}',wait_until='domcontentloaded').status==200
    page.wait_for_function('window.roadSeatReady',timeout=100000)
    x=page.evaluate('window.roadSeatReady')
    assert not errors and isinstance(x,dict)and x['modelSHA256']==one and x['mode']==mode and x['lens']==lens and x['triangles']==5236,errors
    assert x['noSurvey']and not x['playerMounted']and x['glSamples']==4 and x['illustratedGroundMaterial']and x['logDistance'] and not x['roadCastShadow']
    assert x['originalTerrainTriangles']==18 and x['roadTriangles']==(10 if mode=='old' else 54)and x['oldRoadSurfaceStillOldXZAndRGB']
    assert x['exactNominalSeatM']==(None if mode=='old' else .037)
    data=page.evaluate("()=>document.querySelector('canvas').toDataURL('image/png')")
    png=base64.b64decode(data.split(',',1)[1],validate=True);file=f'{lens}-{mode}.png'
    im=Image.open(io.BytesIO(png)).convert('RGBA');assert im.size==(1200,760)and im.getchannel('A').getextrema()==(255,255)
    (ev/file).write_bytes(png);pair.append({**x,'file':file,'sha256':h(png)});page.close()
   assert pair[0]['p']==pair[1]['p'] and pair[0]['v']==pair[1]['v'] and pair[0]['sha256']!=pair[1]['sha256']
   r['frames'].extend(pair);save()
r['complete']=True;save()
print(json.dumps({'complete':True,'sha256':h((ev/'receipt.json').read_bytes())}))
