"""Strict ordinary-flight same-frame renderer comparator. A local browser is needed."""
import hashlib,base64,json,os,shutil,sys,time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
import numpy as np
u=sys.argv[1].rstrip('/');out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True);R={'url':u+'/?departure=cyyg10-crosswind-roll&diagnostics','captures':[],'errors':[]};save=lambda:(out/'native.json').write_text(json.dumps(R,indent=1)+'\n')
def check(raw):
 i=len(R['captures']);pose=raw['pose'];frames=raw.pop('frames');png={};a={};sha=lambda b:hashlib.sha256(b).hexdigest();frec={}
 for k in list(frames)+['ordinary']:
  v=frames[k] if k!='ordinary'else {'png':raw.pop('ordinary')};buf=base64.b64decode(v.pop('png').split(',')[1]);f=out/f'{i}-{k}.png';f.write_bytes(buf);a[k]=np.array(Image.open(f).convert('RGBA'));frec[k]={'png':sha(buf),'rgba':sha(a[k].tobytes())}
  if k!='ordinary':
   q=v.pop('queue');frec[k].update(v);frec[k]['queueSha256']=sha(json.dumps(q,separators=(',',':')).encode());assert len(q)>0
 orig,new=a['old'],a['source'];delta=np.abs(orig[:,:,:3].astype('i2')-new[:,:,:3]);diff=np.max(delta,axis=2);x=diff>0;gt=diff>2;mark=(a['markA'][:,:,:3]!=a['markB'][:,:,:3]).any(2);height,width=mark.shape;ext=np.zeros_like(mark);proj=raw['projected']
 for row in proj:
  p=np.array(row);assert np.all((-1<p[:,2])&(p[:,2]<1)),p
  l,t=np.floor(p[:,:2].min(0)-2).astype(int);r,b=np.ceil(p[:,:2].max(0)+2).astype(int)+1;ext[max(0,t):min(height,b),max(0,l):min(width,r)]=True
 score={'changed':int(x.sum()),'gt2':int(gt.sum()),'indicator':int(mark.sum()),'outsideIndicator':int((x&~mark).sum()),'outsideWorld':int((x&~ext).sum()),'indicatorOutsideWorld':int((mark&~ext).sum()),'alpha':bool(all(np.array_equal(im[:,:,3],orig[:,:,3])for im in a.values())),'ordinary':bool(np.array_equal(new,a['ordinary'])),'restored':bool(np.array_equal(new,a['restored'])),'unchangedDraws':len({(z['calls'],z['triangles'],z['terrainCalls'],z['queueSha256'])for k,z in frec.items()if k!='ordinary'})==1}
 R['captures'].append({'pose':pose,'eye':raw['eye'],'projected':proj,'files':frec,'score':score});save();print('POSE',i,pose,'SCORE',score,flush=True)
 assert pose['status']=='rolling' and pose['mode']=='flight' and pose['view']=='Chase' and pose['use'] and score['changed']>=15 and score['gt2']>=5 and score['indicator']>=score['changed']
 assert (score['outsideIndicator'],score['outsideWorld'],score['indicatorOutsideWorld'])==(0,0,0) and score['alpha'] and score['ordinary'] and score['restored'] and score['unchangedDraws'] and frec['old']['terrainCalls']>0
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disk-cache-size=4194304']);p=browser.new_page(viewport={'width':1080,'height':640},device_scale_factor=1);p.set_default_timeout(110000)
 def err(x):R['errors'].append(str(x)[:600]);print('PAGE ERROR',str(x)[:550],flush=True);save()
 p.on('pageerror',err);p.on('console',lambda m:err(m.text)if m.type=='error'else None)
 import re
 p.route(re.compile(r'^(?!'+re.escape(u)+r'/)https?://'),lambda r:(err('foreign '+r.request.url),r.abort()))
 p.goto(R['url'],wait_until='domcontentloaded',timeout=90000);p.wait_for_function('window.__paintState?.().mode==="dispatch"&&window.__paintState().site==="cyyg10-crosswind-roll"')
 print('BOOT',p.evaluate('window.__paintState()'),flush=True);R['atlas']=p.evaluate('window.__paintPrep()');print('CANVAS',R['atlas'],flush=True);save();assert R['atlas'] and R['atlas']['changed']==0 and R['atlas']['old']==R['atlas']['modern'] and R['atlas']['signedCopies']>0
 p.get_by_role('button',name='Begin flight',exact=True).click();p.wait_for_function('window.__paintState().mode==="flight"&&window.__paintState().view==="Chase"');p.keyboard.down('=')
 try:
  for station in [134,201]:
   t0=time.monotonic()
   while p.evaluate('window.__paintState().s')<station:
    p.wait_for_timeout(700);v=p.evaluate('window.__paintState()')
    if int(time.monotonic()-t0)%24==0:print('rolling',round(v['s'],1),round(v['speed'],1),flush=True)
    if time.monotonic()-t0>280:raise RuntimeError('rolling timeout '+str(v))
   check(p.evaluate('window.__paintShot()'))
 finally:p.keyboard.up('=')
 original=json.loads((Path(__file__).parent/'old-camera.json').read_text());fixed=p.evaluate('c=>window.__paintFixed(c)',original);assert fixed['baseline'] and fixed['tenChanged']==0 and fixed['outsideRegistered']==0
 R['failedPrototypeCamera']=fixed;print('original-camera exact ten',fixed,flush=True)
 R['reciprocal28']=p.evaluate('window.__paintReciprocal()');assert R['reciprocal28']['changed']==0 and R['reciprocal28']['alpha'] and R['reciprocal28']['terrainCalls']>0
 R['travel']=float(np.linalg.norm(np.array([R['captures'][1]['pose'][k]-R['captures'][0]['pose'][k]for k in ('x','z')])));save();assert R['travel']>48 and not R['errors'];browser.close();print('PASS',R['travel'],flush=True)
