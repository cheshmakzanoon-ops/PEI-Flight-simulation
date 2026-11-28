from pathlib import Path
from base64 import b64decode
from hashlib import sha256
from playwright.sync_api import sync_playwright
from PIL import Image
import io,json,re,sys,numpy as np
path=Path(sys.argv[1]);origin='http://127.0.0.1:4714';D=path/'matrix';D.mkdir()
roles={};errors=[];outside=[];legend=np.array([227,34,107])-np.array([23,177,237])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 x=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1)
 x.on('pageerror',lambda e:errors.append(str(e)))
 x.on('console',lambda m:(errors.append(m.text) if m.type=='error' else None))
 x.route(re.compile(r'^(?!'+re.escape(origin)+r'/)https?://'),lambda r:(outside.append(r.request.url),r.abort()))
 x.goto(origin+'/',wait_until='domcontentloaded');x.wait_for_function('typeof window.shoreDraw==="function"',timeout=50000)
 raster=x.evaluate("""()=>{const c=document.getElementById('shore'),g=c.getContext('webgl2');
 return {samples:g.getParameter(g.SAMPLES),alpha:g.getParameter(g.ALPHA_BITS),depth:g.getParameter(g.DEPTH_BITS),
  width:g.drawingBufferWidth,height:g.drawingBufferHeight,dpr:window.devicePixelRatio};}""")
 assert raster==dict(samples=4,alpha=8,depth=24,width=1200,height=760,dpr=1),raster
 def draw(mesh,view,mask,w=0,b=0):
  r=x.evaluate("args=>window.shoreDraw(...args)",[mesh,view,mask,w,b]);d=b64decode(r['data'].split(',',1)[1])
  return d,np.asarray(Image.open(io.BytesIO(d)).convert('RGBA'),dtype=np.int32)
 def count(A,B):
  q=np.abs(4*(A[:,:,:3]-B[:,:,:3])[...,None,:]-(np.arange(5)[:,None]*legend)).max(3)<=4
  assert np.all(q.sum(2)==1)
  return np.argmax(q,axis=2).astype(np.uint8)
 for view in ('literal','oblique'):
  states=[]
  for mesh,mask in [('old','stock'),('dated','stock'),('old','physical'),('dated','physical')]:
   dat,im=draw(mesh,view,mask)
   _,wa=draw(mesh,view,mask,1,0);_,wb=draw(mesh,view,mask,2,0)
   _,ba=draw(mesh,view,mask,0,1);_,bb=draw(mesh,view,mask,0,2)
   W=count(wa,wb);K=count(ba,bb);assert (W.astype(int)+K<=4).all()
   f=D/(view+'-'+mesh+'-'+mask+'.png');f.write_bytes(dat)
   states.append((mesh,mask,sha256(dat).hexdigest(),W,K,im))
  dat,_=draw('old',view,'stock');assert sha256(dat).hexdigest()==states[0][2]
  names=['old-stock','joined-stock','old-depth','joined-depth']
  roles[view]={'arms':{name:{'imageSHA':s[2],'waterSamples':int(s[3].sum()),'wallSamples':int(s[4].sum())}for name,s in zip(names,states)},'deltas':{}}
  for i,j in [(0,1),(2,3),(0,2),(1,3)]:
   a,b1=states[i],states[j]
   roles[view]['deltas'][names[i]+' to '+names[j]]={'pixelsWithNewSea':int((b1[3]>a[3]).sum()),'pixelsWithLostSea':int((b1[3]<a[3]).sum()),'oldWallSampleDelta':int(b1[4].sum())-int(a[4].sum()),'anyRGBChanges':int((b1[5][:,:,:3]!=a[5][:,:,:3]).any(2).sum())}
 b.close()
 data={'scope':'Detached matrix, original old wall is retained in all four arms. Shape old vs joined, old atlas discard vs experimental flat-sea visibility. Neither sea mask is a survey, no gameplay claims.','nativeRaster':raster,'results':roles,'errors':errors,'outside':outside}
 (D/'receipt.json').write_text(json.dumps(data,indent=2)+'\n')
 assert not errors and not outside
