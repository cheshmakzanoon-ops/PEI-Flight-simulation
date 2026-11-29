"""Actual trusted route-native preview, 2 moving paired receipts with locked bounds."""
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
from pathlib import Path
import numpy as np, base64, hashlib, json, re, sys, os, time
from statistics import median
D=Path('live');D.mkdir(exist_ok=True); R={'check':'public candidate opt-in only; detached fixture, normal motion, no retake','frames':[],'errors':[],'pass':False}
save=lambda: (D/'receipt.json').write_text(json.dumps(R,indent=2)+'\n')
def sha(raw): return hashlib.sha256(raw).hexdigest()
def score(i,q):
 arms={}
 for name in ('original','sample','A','B','restore'):
  v=q[name]; raw=base64.b64decode(v.pop('png').split(',',1)[1])
  v['pngSha256']=sha(raw)
  a=np.array(Image.open(BytesIO(raw)).convert('RGBA')); arms[name]=a
  v['rgbaSHA256']=sha(a.tobytes()); v['queueSHA256']=sha(v.pop('queue').encode())
  if name in ('original','sample'):
   (D/f'{i}-{name}.png').write_bytes(raw)
  else:
   flat=arms['original'].reshape(-1,4);other=a.reshape(-1,4)
   ii=np.flatnonzero(np.any(flat!=other,axis=1)).astype('<u4')
   np.savez_compressed(D/f'{i}-{name}.npz',index=ii,replace=other[ii])
 o=arms['original'];f=arms['sample'];a,b=arms['A'],arms['B']
 delta=np.abs(f[:,:,:3].astype('i2')-o[:,:,:3]).max(axis=2)
 mask=np.any(a[:,:,:3]!=b[:,:,:3],axis=2)
 alpha=sum(int(np.count_nonzero(v[:,:,3]!=o[:,:,3])) for v in arms.values())
 luma=(o[:,:,:3].astype('i2')-f[:,:,:3].astype('i2'))@np.array([.2126,.7152,.0722])
 selected=(delta>2)&mask
 q['result']={'rgbAny':int(np.count_nonzero(delta)), 'rgbOver2':int(np.count_nonzero(delta>2)), 'rgbOver6':int(np.count_nonzero(delta>6)),'maskPixels':int(mask.sum()),'spill':int(np.count_nonzero((delta>0)&~mask)),
  'medianSignedLumaLoss':float(np.median(luma[selected])) if selected.any() else None,
  'medianOfStrongOnlyForDiagnostic':float(np.median(luma[delta>6])) if (delta>6).any() else None,'alphaChange':alpha,
  'exactRestore':bool(np.array_equal(o,arms['restore'])),
  'exactStockQueueAndCalls':len({(q[n]['queueSHA256'],q[n]['calls'],q[n]['triangles']) for n in arms})==1,
  'exactHookRestore':all(q[n]['restore'] for n in arms)}
 R['frames'].append(q); save(); print('FRAME',i,q['pose'],q['result'],flush=True)
 k=q['result']; assert q['samples']==4 and not q['error'] and k['maskPixels']>=1200 and k['rgbOver6']>=175
 assert not k['alphaChange'] and not k['spill'] and k['exactRestore'] and k['exactStockQueueAndCalls'] and k['exactHookRestore']
 assert k['medianSignedLumaLoss'] is not None
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox','--disk-cache-size=4194304'])
 pg=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
 base='http://127.0.0.1:'+sys.argv[1]
 pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda x:x.abort())
 pg.on('pageerror',lambda e:R['errors'].append(str(e)))
 pg.on('console',lambda e:R['errors'].append(e.text) if e.type=='error' else None)
 pg.set_default_timeout(120000)
 try:
  pg.goto(base+'/?departure=seacow-head-coast&seacowClayPreview=1&diagnostics',wait_until='domcontentloaded')
  pg.wait_for_function('window.islandAirSeacowClay?.phase==="ready"',polling=300)
  R['dispatch']=pg.evaluate('window.islandAirSeacowClay'); save();print('READY',R['dispatch'],flush=True)
  pg.get_by_role('button',name='Begin flight',exact=True).click()
  for i in range(2):
   while True:
    st=pg.evaluate('({mode:document.querySelector("#ui").dataset.mode,s:window.islandAirSeacowClay,n:window.__scLiveQA.length})')
    print('OBS',i,st,flush=True); assert not R['errors'] and st['mode']=='flight'
    if st['n']>i:break
    time.sleep(2)
   score(i,pg.evaluate('i=>window.__scLiveQA[i]',i))
  s,t=[q['pose'] for q in R['frames']]; R['movingDistanceM']=float(np.hypot(s['x']-t['x'],s['z']-t['z']))
  assert R['movingDistanceM']>=60 and all(q['pose']['status']=='flying' for q in R['frames'])
  times=[row for q in R['frames'] for row in q['pair']]
  delta=[b-a for a,b in times];R['cpuSubmitMs']={'pairCount':len(times),'stockMedian':median(row[0] for row in times),
   'candidateMedian':median(row[1] for row in times),'pairedDeltaMedian':median(delta),'pairedDeltaP90':float(np.quantile(delta,.90)),
   'mode':'performance.now; asynchronous CPU submit, no gl.finish/readback in samples; not GPU timing'}
  R['pass']=len(times)>=24 and R['cpuSubmitMs']['pairedDeltaMedian']<=.75 and all(f['result']['medianSignedLumaLoss']<=14 for f in R['frames'])
  save();print('FINAL',R['cpuSubmitMs'],flush=True)
 except BaseException as e:R['errors'].append(str(e));save();raise
 finally:b.close()
