"""Controlled contact inside the ordinary game; exact source, actual native owner and production step.
Deliberately no claim of an unmodified gameplay route for the forced streaming transition."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
from io import BytesIO
from hashlib import sha256
import numpy as np,sys,os,re,json,base64,shutil
root=sys.argv[1].rstrip('/');o=Path(sys.argv[2]);o.mkdir(exist_ok=True);report={'ordinaryRoute':root+'/?departure=kings-fields','errors':[],'results':[]}
def save(): (o/'receipt.json').write_text(json.dumps(report,indent=1)+'\n')
def err(s):report['errors'].append(str(s));print('ERROR',str(s)[:1100],flush=True);save()
with sync_playwright()as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304']);p=br.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block');p.set_default_timeout(175000)
 p.on('pageerror',err);p.on('console',lambda m:err(m.text)if m.type=='error'else None);p.route(re.compile(r'^(?!'+re.escape(root)+r'/)https?://'),lambda q:(err('foreign '+q.request.url),q.abort()))
 try:
  p.goto(report['ordinaryRoute'],wait_until='domcontentloaded');p.wait_for_function('window.__farmState?.().mode==="dispatch"&&window.__farmState().subdivision===112&&window.__farmState().geometry===12769')
  report['admission']=p.evaluate('window.__farmPhysicalPrep()');save();print('PREP',report['admission']['initial'],flush=True)
  p.get_by_role('button',name='Begin flight',exact=True).click();p.wait_for_function('window.__farmErrors.length||window.__farmActions.length>0')
  errors=p.evaluate('window.__farmErrors');assert not errors,errors
  first=p.evaluate('window.__farmActions[0]');assert first['kind']=='one-frame';frames={};hashes={};queue=None
  for k in ['ordinary','a','b','z']:
   s=first.pop(k)if k=='ordinary'else first[k].pop('png');raw=base64.b64decode(s.split(',',1)[1]);(o/(k+'.png')).write_bytes(raw);im=np.array(Image.open(BytesIO(raw)).convert('RGBA'));frames[k]=im;hashes[k]={'png':sha256(raw).hexdigest(),'rgba':sha256(im.tobytes()).hexdigest()}
   if k!='ordinary':
    qq=first[k].pop('queue');stamp=sha256(json.dumps(qq,separators=(',',':')).encode()).hexdigest();first[k]['queueSHA256']=stamp
    if queue is None:queue=stamp
    assert queue==stamp and first[k]['draws']==len(qq)
  delta=np.abs(frames['a'].astype(int)-frames['b'].astype(int));assert np.array_equal(frames['ordinary'],frames['a'])and np.array_equal(frames['a'],frames['z']) and not np.any(delta[:,:,3])
  first.update(frameHashes=hashes,realColourPixels=int((delta[:,:,:3].max(2)>0).sum()),realColourOverTwo=int((delta[:,:,:3].max(2)>2).sum()),uniqueAlphaChanged=0)
  assert first['realColourOverTwo']>=500 and first['b']['tris']-first['a']['tris']==5542 and first['error']==0
  report['results'].append(first);save();print('FIRST',first['realColourPixels'],first['realColourOverTwo'],[(v['status'],v['clearance']) for v in first['hi']],flush=True)
  p.wait_for_function("window.__farmErrors.length||window.__farmActions.at(-1)?.kind==='lifetime'")
  errors=p.evaluate('window.__farmErrors');assert not errors,errors
  rest=p.evaluate('window.__farmActions.slice(1)');assert len(rest)>=13 and rest[-1]['kind']=='lifetime'and rest[-1]['lastTravel']>=9 and all(s['kind']=='live' and s['status']=='flying' for s in [dict(u,status=u['state']['status']) for u in rest[:-1]])
  report['results'].extend(rest);report['passed']=not report['errors'];save();assert report['passed'];print('PASS',len(rest)-1,'moving frames',rest[-1],flush=True)
 except BaseException as x:
  err(x);print('NATIVE STATE',p.evaluate('window.__farmState?.()'),p.evaluate('window.__farmErrors'),flush=True);raise
 finally:br.close()
