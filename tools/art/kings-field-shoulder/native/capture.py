"""Reserved ordinary two-pose comparison. Protect untouched scene/input/camera and report meaningful and null results."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import numpy as np,json,base64,os,hashlib,re,shutil,sys,time,traceback
U=sys.argv[1].rstrip('/');D=Path(sys.argv[2]);D.mkdir(exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest();R={'route':U+'/?departure=kings-fields','scopes':[],'errors':[]};save=lambda:(D/'receipt.json').write_text(json.dumps(R,indent=1)+'\n')
def decoded(s):
 b=base64.b64decode(s.split(',',1)[1]);return b,np.array(Image.open(BytesIO(b)).convert('RGBA'))
def frame(f,i,xz):
 imgs={};fr=f.pop('frames');ordinary=f.pop('ordinary');b0,oldactual=decoded(ordinary)
 (D/f'{i}-ordinary.png').write_bytes(b0);f['nativeOrdinary']={'png':sha(b0),'rgba':sha(oldactual.tobytes())};f['realTravel']=float(np.hypot(f['pose']['x']-xz[0],f['pose']['z']-xz[1]));f['frames']={}
 for name,t in fr.items():
  b,im=decoded(t.pop('png'));imgs[name]=im;q=t.pop('queue');t['nQueue']=len(q);t['orderedQueueSHA']=sha(json.dumps(q,separators=(',',':')).encode());f['frames'][name]={'pngSHA':sha(b),'rgbaSHA':sha(im.tobytes()),**t}
  dst=D/f'{i}-{name}.png';match=(D/f'{i}-ordinary.png' if name in ['old','oldRestore'] else D/f'{i}-new.png' if name=='newAgain' else None)
  if match is not None and match.is_file() and match.read_bytes()==b and not dst.exists():os.link(match,dst)
  else:dst.write_bytes(b)
 a=imgs['old'];n=imgs['new'];delta=abs(a.astype(int)-n.astype(int));d=delta[:,:,:3].max(2);marks=((imgs['oldMarkA'][:,:,:3]!=imgs['oldMarkB'][:,:,:3]).any(2))|((imgs['newMarkA'][:,:,:3]!=imgs['newMarkB'][:,:,:3]).any(2));f['score']={'rgbChanged':int(np.count_nonzero(d)),'rgbAboveTwo':int((d>2).sum()),'maxRGB':int(d.max()),'observedOldNewRegion':int(marks.sum()),'changedOutsideRegion':int(((d>0)&~marks).sum()),'alphaChanged':int(np.count_nonzero(delta[:,:,3])),'allAlphaSame':all(np.array_equal(a[:,:,3],v[:,:,3])for v in imgs.values()),'oldWasReal':np.array_equal(oldactual,a),'oldRestored':np.array_equal(a,imgs['oldRestore']),'newRepeated':np.array_equal(n,imgs['newAgain']),'allQueuesSame':len({q['orderedQueueSHA']for q in f['frames'].values()})==1,'allDrawsSame':len({q['draws']for q in f['frames'].values()})==1,'allSubmitOnce':all(q['submitted']==1 for q in f['frames'].values()),'triangleDeltaMatches':all(q['tri']==f['frames']['old']['tri']+(5542 if k.startswith('new') else 0)for k,q in f['frames'].items())}
 R['scopes'].append(f);save();print('POSE',i,'t',f['pose']['t'],'dz',f['realTravel'],'score',f['score'],flush=True)
 s=f['score'];assert f['error']==0 and f['samples']>=0 and s['alphaChanged']==s['changedOutsideRegion']==0 and all(s[k] for k in ['allAlphaSame','oldWasReal','oldRestored','newRepeated','allQueuesSame','allDrawsSame','allSubmitOnce','triangleDeltaMatches'])
with sync_playwright()as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304']);p=br.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block');p.set_default_timeout(140000)
 def err(m):R['errors'].append(str(m));print('ERROR',str(m)[:900],flush=True);save()
 p.on('pageerror',err);p.on('console',lambda m:err(m.text)if m.type=='error'else None);p.route(re.compile(r'^(?!'+re.escape(U)+r'/)https?://'),lambda q:(err('foreign '+q.request.url),q.abort()))
 try:
  p.goto(R['route'],wait_until='domcontentloaded');p.wait_for_function('window.__farmState?.().mode==="dispatch"&&window.__farmState().subdivision===112&&window.__farmState().geometry===12769')
  R['originalState']=p.evaluate('window.__farmState()');save();print('Original',R['originalState'],flush=True)
  R['admitted']=p.evaluate('window.__farmPrep()');save();print('Admission',R['admitted'],flush=True)
  p.get_by_role('button',name='Begin flight',exact=True).click()
  for i in range(2):
   p.wait_for_function('n=>window.__farmErrors.length>0||window.__farmFrames.length>n',arg=i);errs=p.evaluate('window.__farmErrors');assert not errs,errs
   frame(p.evaluate('n=>window.__farmFrames[n]',i),i,[R['originalState']['x'],R['originalState']['z']])
  R['bothMeasurable']=all(x['score']['rgbAboveTwo']>=500 for x in R['scopes']);save();assert not R['errors'] and R['bothMeasurable'];print('BOTH ABOVE 500',R['bothMeasurable'],flush=True)
 except BaseException as x:
  err(x)
  try:print('end state',p.evaluate('window.__farmState?.()'),p.evaluate('window.__farmErrors'),flush=True)
  except Exception:pass
  raise
 finally:br.close()
