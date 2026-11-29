from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFilter
import importlib.util,sys,threading,http.server,re,base64,numpy as np,json,hashlib
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();build=root/'ordinary-src/dist';public=(Path(sys.argv[3])).resolve()
spec=importlib.util.spec_from_file_location('local_stock',Path(__file__).resolve().parent.parent/'tignish-neighbour-roof/serve.py')
srv=importlib.util.module_from_spec(spec);spec.loader.exec_module(srv)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),srv.Handler);server.daemon_threads=True
server.build=build;server.public=public
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'; receipt={'frames':[],'errors':[],'external':[]}
f=root/'ordinary-propeller.json'
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  try:
   g=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1)
   g.route(re.compile(r'^(?!'+re.escape(origin)+r'/)https?://'),lambda z:(receipt['external'].append(z.request.url),z.abort()))
   g.on('pageerror',lambda e:receipt['errors'].append(str(e)))
   g.on('console',lambda m:receipt['errors'].append(m.text) if m.type=='error' else None)
   g.goto(origin+'/?departure=wood-islands-harbour&diagnostics',wait_until='domcontentloaded')
   g.get_by_role('button',name='Begin flight',exact=True).click(timeout=90000)
   g.wait_for_function("window.islandAirDiagnostics?.mode==='flight'",timeout=90000)
   g.keyboard.press('v')
   for idx,view in enumerate([1,1,2]):
    if idx==1:g.wait_for_timeout(1400)
    if idx==2:g.keyboard.press('v')
    g.evaluate("()=>{window.qaPropResult=undefined;window.qaPropCapture=true;}")
    g.wait_for_function("v=>window.qaPropResult?.view===v",arg=view,timeout=90000)
    z=g.evaluate('window.qaPropResult'); hull=Image.new('1',(1200,760))
    ImageDraw.Draw(hull).polygon([tuple(v) for v in z.pop('polygon')],fill=1)
    mask=np.asarray(hull.convert('L').filter(ImageFilter.MaxFilter(7)))>0
    im={}
    for nm in ('current','absent','restore'):
     d=base64.b64decode(z[nm].pop('png').split(',',1)[1])
     z[nm]['sha256']=hashlib.sha256(d).hexdigest(); path=root/f'ordinary-{idx}-{nm}.png';path.write_bytes(d)
     im[nm]=np.asarray(Image.open(path).convert('RGBA')).astype(np.int16)
    assert z['current']==z['restore'],z
    delta=np.max(np.abs(im['current'][:,:,:3]-im['absent'][:,:,:3]),axis=2)
    active=delta>0
    z['difference']={'pixels':int(active.sum()),'outside':int((active&~mask).sum()),'maxRGB':int(delta.max()),
       'alpha':int((im['current'][:,:,3]!=im['absent'][:,:,3]).sum())}
    receipt['frames'].append(z);print(json.dumps(z,separators=(',',':')),flush=True)
    assert z['difference']['outside']==z['difference']['alpha']==0
    if view==1:assert z['difference']['pixels']>100 and z['current']['calls']==2+z['absent']['calls'] and z['current']['triangles']==192+z['absent']['triangles']
   assert not receipt['errors'] and not receipt['external'],receipt
   receipt['status']='PASS'
  finally:b.close()
except BaseException as e:
 receipt['status']='HOLD '+repr(e);raise
finally:
 f.write_text(json.dumps(receipt,indent=2)+'\n');server.shutdown();server.server_close()
