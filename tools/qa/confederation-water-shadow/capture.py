"""Native r187 same-tick next ordinary camera, full renderer composition, matched old/new visuals."""
import argparse,atexit,base64,gzip,hashlib,json,os,re,shutil,subprocess,sys,time,urllib.request
from pathlib import Path
from io import BytesIO
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('work',type=Path);ap.add_argument('--port',type=int,default=4771);ap.add_argument('--dpr',type=float,default=1);ap.add_argument('--kind',choices=('flight','oblique','first-flight'),default='flight');ap.add_argument('--timing',action='store_true');a=ap.parse_args();d=a.work;o=d/'native';o.mkdir(exist_ok=True);receipt={'errors':[],'captures':[]};save=lambda:(o/'receipt.json').write_text(json.dumps(receipt,indent=1)+'\n')
server=subprocess.Popen([sys.executable,str(d/'qa/serve.py'),'--port',str(a.port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
atexit.register(lambda:server.terminate()if server.poll()is None else None);url=f'http://127.0.0.1:{a.port}';sha=lambda b:hashlib.sha256(b).hexdigest()
for _ in range(80):
 try:urllib.request.urlopen(url,timeout=1).read(1);break
 except OSError:time.sleep(.1)
def extract(url):
 b=base64.b64decode(url.split(',',1)[1]);return b,np.array(Image.open(BytesIO(b)).convert('RGBA'))
with sync_playwright()as pw:
 bro=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=bro.new_page(viewport={'width':1080,'height':640},device_scale_factor=a.dpr,service_workers='block')
 def error(x):receipt['errors'].append(str(x));save();print('ERROR',str(x)[:700],flush=True)
 page.on('pageerror',error);page.on('console',lambda m:error(m.text)if m.type=='error'else None);page.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda r:(error('foreign request '+r.request.url),r.abort()))
 page.add_init_script('window.__qaBridgeSunFlight=true;window.__qaShadeBench='+str(a.timing).lower()+';')
 page.goto(url+'/?departure=bridge&diagnostics',wait_until='domcontentloaded')
 page.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site==='bridge'",timeout=120000)
 page.get_by_role('button',name='Begin flight',exact=True).click()
 page.wait_for_function("window.__shadowStatus?.().mode==='flight'&&window.__shadowStatus?.().view==='Chase'&&window.__shadowStatus?.().mainland&&window.__shadowStatus?.().ready",timeout=150000)
 position=[]
 scenes={'flight':['flight','flight'],'oblique':['oblique'],'first-flight':['flight']}[a.kind]
 for i,kind in enumerate(scenes):
  if i==1:page.wait_for_function("([x,z])=>{const s=window.__shadowStatus();return Math.hypot(x-s.x,z-s.z)>65;}",arg=position[0],timeout=180000)
  r=page.evaluate("v=>window.__shadowNext(v)",kind);p=r['pose'];position.append([p['x'],p['z']]);raw,ordinary=extract(r.pop('sameNativeTick'));(o/f'{i}-ordinary.png').write_bytes(raw) if a.dpr==1 else None;r['actualLiveTick']={'png':sha(raw),'rgba':sha(ordinary.tobytes())};pix={};meta={}
  for k, f in r.pop('frames').items():
   b,m=extract(f.pop('png'));pix[k]=m;order=f.pop('queue')
   if a.dpr==1 and k in ('native','stock','pink','green','occluded','occludedStock','forcePink','forceGreen'): (o/f'{i}-{k}.png').write_bytes(b)
   filtered=[x for x in order if not x.startswith('SHADOW:')]
   ix=[q for q,x in enumerate(order)if x.startswith('SHADOW:')]
   valid=len(ix)==1 and ix[0]>0 and order[ix[0]-1].startswith('OCEAN:')
   meta[k]={**f,'png':sha(b),'rgba':sha(m.tobytes()),'queue':sha(json.dumps(order,separators=(',',':')).encode()),'originalQueue':sha(json.dumps(filtered,separators=(',',':')).encode()),'lowLevelAfterWater':valid,'nativeRoles':[x.split(':',1)[0] for x in order if x.startswith(('OCEAN:','SHADOW:','OCCLUDER:'))]}
  r['originalSea']={'body':sha(r.pop('oceanBody').encode()),'vertex':sha(r.pop('oceanVertex').encode()),'defines':r.pop('originalDefines')}
  r['frames']=meta;N,O=pix['native'],pix['stock']
  diff=np.max(np.abs(N[:,:,:3].astype('int16')-O[:,:,:3].astype('int16')),axis=2);changed=diff>0
  m=np.any(pix['pink']!=pix['green'],axis=2);water=np.any(pix['waterPink']!=pix['waterGreen'],axis=2)
  def seal_mask(name,value):
   raw=np.packbits(value,bitorder='little').tobytes(); photo=f'{i}-{name}.mask.gz'
   if a.dpr==1:(o/photo).write_bytes(gzip.compress(raw,mtime=0))
   return {'asset':photo if a.dpr==1 else None,'shape':list(value.shape),'bitOrder':'little','bytesSHA256':sha(raw)}
  r['support']={'originalOcean':seal_mask('original-ocean',water),'shadow':seal_mask('shadow',m)}
  basic=('native','stock','pink','green','waterPink','waterGreen','restore')
  countDelta=meta['native']['calls']-meta['stock']['calls']
  triangleDelta=meta['native']['triangles']-meta['stock']['triangles']
  r['score']={'shadowSupport':int(m.sum()),'originalOceanMask':int(water.sum()),'rgbChanged':int(changed.sum()),'outsideShadow':int((changed&~m).sum()),'outsideOriginalOcean':int((changed&~water).sum()),'over3':int((diff>3).sum()),'alphaIdentical':all(np.array_equal(N[:,:,3],p[:,:,3])for p in pix.values()),'sameOriginalQueue':len({meta[k]['originalQueue']for k in basic})==1,'afterOriginalWater':all(meta[k]['lowLevelAfterWater']for k in basic),'extraDraw':countDelta,'extraTriangles':triangleDelta,'exactRestore':np.array_equal(N,pix['restore']),'actualOrdinarySamePixels':np.array_equal(ordinary,N)if kind=='flight'else None}
  if 'occluded'in pix:
   cover=np.any(pix['forcePink']!=pix['forceGreen'],axis=2)
   r['support']['coplanar']=seal_mask('coplanar',cover)
   b=np.any(pix['occluded']!=pix['occludedStock'],axis=2)
   r['score'].update({'coplanarPixels':int(cover.sum()),'coplanarVisibleOverlap':int((cover&changed).sum()),'coplanarChanged':int((cover&b).sum()),'outsideCoplanarDifferenceFromExpected':int(((changed!=b)&~cover).sum()),'sameOriginalQueueWithCoplanar':len({meta[k]['originalQueue']for k in ('occluded','occludedStock','forcePink','forceGreen')})==1})
  if 'translucent' in pix:
   late=np.max(np.abs(pix['translucent'][:,:,:3].astype('int16')-pix['translucentStock'][:,:,:3].astype('int16')),axis=2)
   early=np.any(pix['early']!=pix['earlyStock'],axis=2)
   r['score'].update({'earlyOpaqueVisibleShadow':int(early.sum()),'earlyOpaqueOutsideWater':int((early&~water).sum()),
    'translucentOutsideOriginalWater':int(((late>0)&~water).sum()),'translucentPositiveOverlap':int(((late>0)&cover).sum()),
    'translucentAttenuatedOverlap':int(((late>0)&(late<diff)&cover).sum()),'translucentUnexpectedAmplification':int(((late>diff+1)&cover).sum())})
  r['score']['cropExact']=np.array_equal(N,pix['uncropped'])
  if 'faultNative' in pix:r['score']['faultExactRecovery']=np.array_equal(O,pix['faultNative'])

  receipt['captures'].append(r);save();print(i,kind,r['score'],flush=True)
 bro.close()
 assert not receipt['errors'] and len(receipt['captures'])==len(scenes)
