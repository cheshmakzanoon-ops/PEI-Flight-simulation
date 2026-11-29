from pathlib import Path
import base64, functools, hashlib, http.server, io, json, mimetypes, os, re, sys, threading
from pathlib import PurePosixPath
from urllib.parse import unquote,urlsplit
import numpy as np
from scipy.ndimage import binary_dilation
from PIL import Image
from playwright.sync_api import sync_playwright
h=Path(__file__).parent
c=Path(sys.argv[1])
class LocalAssets(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args,dist,public,**kwargs):
        self.dist,self.public=dist,public
        super().__init__(*args,directory=str(dist),**kwargs)
    def log_message(self,*_):
        pass
    def translate_path(self,url):
        p=PurePosixPath(unquote(urlsplit(url).path));parts=p.parts[1:]
        if not p.is_absolute() or any(x in {'.','..'} or chr(92) in x for x in parts):
            return str(self.dist/'404')
        a,b=self.dist.joinpath(*parts),self.public.joinpath(*parts)
        return str(a if a.exists() or not b.is_file() else b)
    def do_GET(self):
        target=Path(self.translate_path(self.path)); span=self.headers.get('Range')
        if not span or not target.is_file():
            return super().do_GET()
        found=re.fullmatch(r'bytes=(\d+)-(\d+)',span)
        if not found:
            self.send_error(416);return
        lo,hi=map(int,found.groups()); total=target.stat().st_size
        if not 0<=lo<=hi<total:
            self.send_error(416);return
        with target.open('rb') as f:
            f.seek(lo); payload=f.read(hi-lo+1)
        if len(payload)!=hi-lo+1:
            self.send_error(503);return
        self.send_response(206);self.send_header('Content-Range',f'bytes {lo}-{hi}/{total}')
        self.send_header('Accept-Ranges','bytes');self.send_header('Content-Length',str(len(payload)))
        self.send_header('Content-Type',mimetypes.guess_type(target.name)[0] or 'application/octet-stream')
        self.end_headers();self.wfile.write(payload)
p=h/'native-strict';p.mkdir(exist_ok=True)
out={'summary':'Detached ordinary Standard Chase with neutral topology, candidate-only height and dual-palette native support. Current player is unchanged.',
     'pass':False,'shots':[],'outside':[],'errors':[],'fetchFailures':[]}
dump=lambda:(p/'receipt.json').write_text(json.dumps(out,indent=2)+'\n')
sha=lambda b:hashlib.sha256(b).hexdigest()
def image(data,label,key):
 raw=base64.b64decode(data.split(',',1)[1]); picture=Image.open(io.BytesIO(raw)).convert('RGBA'); im=np.asarray(picture)
 (p/f'{label}-{key}.png').write_bytes(raw)
 return im,{'sha256':sha(raw),'rgbaSHA256':sha(im.tobytes())}
colors=lambda x,y:np.max(np.abs(x[:,:,:3].astype('i2')-y[:,:,:3]),axis=2)
def score(i):
 support=(colors(i['oldA'],i['oldB'])>0)|(colors(i['fitA'],i['fitB'])>0)
 edge=binary_dilation(support,np.ones((3,3),bool),iterations=2)
 f=colors(i['zero'],i['fit']); from_old=colors(i['old'],i['fit']); neutral=colors(i['old'],i['zero'])
 return {'markerUnionPixels':int(support.sum()),'heightPixelsOver2':int((f>2).sum()),
 'zeroVsStockOver2':int((neutral>2).sum()),'fitVsStockOver2':int((from_old>2).sum()),
 'heightOutsideMarkerAnd2px':int(((f>2)&~edge).sum()),'fitOutsideMarkerAnd2px':int(((from_old>2)&~edge).sum()),
 'actualRestoreIdentical':bool(np.array_equal(i['old'],i['restore'])),
 'allAlphasIdentical':all(np.array_equal(im[:,:,3],i['old'][:,:,3]) for im in i.values()),
 'bounds':list(map(int,np.r_[np.argwhere(support).min(axis=0),np.argwhere(support).max(axis=0)])) if support.any() else None}
try:
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(LocalAssets,dist=h/'app/dist',public=c/'public')) as s, sync_playwright() as pw:
  threading.Thread(target=s.serve_forever,daemon=True).start()
  url=f'http://127.0.0.1:{s.server_port}'
  with pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']) as b:
   pg=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
   pg.add_init_script('window.__hunterValidation=true')
   def request(r):
    if r.request.url.startswith(url+'/'):r.continue_()
    else:out['outside'].append(r.request.url);r.abort()
   pg.route('**/*',request)
   pg.on('pageerror',lambda e:out['errors'].append(str(e)))
   pg.on('response',lambda r:out['fetchFailures'].append([r.status,r.url.partition(url)[2]]) if r.status>=400 else None)
   pg.on('console',lambda e:out['errors'].append(e.text) if e.type=='error' else None)
   pg.goto(url+'/?departure=hunter-river-trail',wait_until='domcontentloaded')
   try:
    pg.wait_for_function("()=>{const a=window.hunterState;return a?.mode==='dispatch'&&a.detail&&a.road&&a.building&&a.scope;}",timeout=35000)
   except Exception:
    out['latestDispatch']=pg.evaluate('''() => ({local:window.hunterState,body:document.body.innerText.slice(0,1000),canvas:document.querySelector('#world')?.width})''')
    raise
   out['dispatch']=pg.evaluate('window.hunterState');dump()
   pg.get_by_role('button',name='Begin flight',exact=True).click()
   validation=[]
   for d in (269,322.7):
    # One synchronous setter queues on the very frame reaching the true distance.
    raw=pg.evaluate("""d=>new Promise((resolve,reject)=>{
      const start=performance.now();
      function check(){
        if(performance.now()-start>160000){reject(new Error('Hunter travel target expired'));return;}
        if(window.hunterState?.mode==='flight' && window.hunterState.view===0 && window.hunterState.travel>=d)
          window.hunterNext().then(resolve,reject);
        else setTimeout(check,15);
      }check();
    })""",d)
    ims={}; row={'minimumTravel':d,'frozen':raw.pop('state'),'geometry':raw.pop('pins'),'bounds':raw.pop('bounds'),'gl':raw.pop('error'),
                'material':raw.pop('materialName'),'sceneOverride':raw.pop('sceneOverride'),'originDoubleError':raw.pop('originDiff'),'fullArchiveMatch':raw.pop('fullArchiveMatch'),'sourceShaders':raw.pop('textHashes'),'viewProjection':raw.pop('matrixFrozen'),'draws':{}}
    for key,item in raw['out'].items():
     ims[key],digest=image(item.pop('png'),str(d),key)
     row['draws'][key]={**item,**digest}
    primary,row['immediatePrimary']=image(raw.pop('immediate'),str(d),'primary');
    row['sameOrdinaryPrimary']=bool(np.array_equal(primary,ims['old']));
    row['score']=score(ims);out['shots'].append(row);dump();print(row['frozen'],row['score'],flush=True)
    assert row['frozen']['flight']=='flying' and row['frozen']['scope'] and row['frozen']['detail'] and row['frozen']['travel']<d+20
    assert row['gl']==0 and not row['sceneOverride'] and row['material']=='ShaderMaterial'
    draws=list(row['draws'].values());assert all(x['target']==1 for x in draws) and len({x['calls'] for x in draws})==1
    assert row['draws']['fit']['triangles']==row['draws']['zero']['triangles']==row['draws']['old']['triangles']+836
    v=row['score']
    assert v['actualRestoreIdentical'] and v['allAlphasIdentical'] and v['zeroVsStockOver2']<=10
    assert row['sameOrdinaryPrimary'] and len({tuple(x['queue']) for x in draws})==1
    assert all(set(x['attributes'])=={'position','uv'} for x in draws)
    validation.append(v['heightPixelsOver2']>=100 and v['heightOutsideMarkerAnd2px']==v['fitOutsideMarkerAnd2px']==0)
 assert not out['errors'] and not out['outside'] and not out['fetchFailures']
 assert len({tuple(s['sourceShaders']) for s in out['shots']})==1
 out['pass']=all(validation)
 out['heldAtOriginalVisibilityGate']=not out['pass']
except Exception as e:out['exception']=repr(e);raise
finally:dump()
