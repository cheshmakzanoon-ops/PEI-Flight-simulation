#!/usr/bin/env python3
import base64,hashlib,json,os,pathlib,re,subprocess,sys,time,shutil,atexit
from io import BytesIO
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright
D=pathlib.Path(__file__).resolve().parents[1];O=D/'native';O.mkdir(exist_ok=True);port=int(os.environ.get('PEI_PORT','4778'));U=f'http://127.0.0.1:{port}';sha=lambda a:hashlib.sha256(a).hexdigest();server=subprocess.Popen([sys.executable,str(D/'qa/serve.py'),'--port',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);atexit.register(lambda:server.terminate()if server.poll()is None else None)
import urllib.request
for _ in range(80):
 try:urllib.request.urlopen(U,timeout=.25).close();break
 except OSError:time.sleep(.12)
R={'captures':[],'errors':[]};save=lambda:(O/'receipt.json').write_text(json.dumps(R,indent=1)+'\n')
def decode(v):
 b=base64.b64decode(v.split(',',1)[1]);return b,np.array(Image.open(BytesIO(b)).convert('RGBA'))
def compute(f,k):
 d,r=f.pop('frames'),{};im={};q=[];direct={};sums={};ref=None
 for n,v in d.items():
  b,a=decode(v.pop('png'));im[n]=a;stamp={'png':sha(b),'rgba':sha(a.tobytes())};q.append(v.pop('queues'));direct[n]=v.pop('direct');v.update(queue=sha(json.dumps(q[-1],separators=(',',':')).encode()),direct=sha(json.dumps(direct[n],separators=(',',':')).encode()),**stamp);r[n]=v
  if n=='candidate':ref=b
  if n!='restore'or b!=ref:(O/f'{k}-{n}.png').write_bytes(b)
 b,a=decode(f.pop('ordinary'));f['ordinary']={'png':sha(b),'rgba':sha(a.tobytes())};
 if b!=ref:(O/f'{k}-ordinary.png').write_bytes(b)
 assert np.array_equal(a,im['candidate'])and np.array_equal(a,im['restore'])and all(i==q[0]for i in q)
 assert all(np.array_equal(v[:,:,3],a[:,:,3])for v in im.values())
 uid=f['ids']['upper']+':';old=[s for s in direct['candidate']if not s.startswith(uid)];assert len(direct['candidate'])==len(old)+1
 for n,v in r.items():
  legacy=n=='stock'or n.startswith('old');assert direct[n]==(old if legacy else direct['candidate']);assert v['hits'].count('body')==v['hits'].count('upper')==1;assert v['calls']==r['candidate']['calls']-int(legacy)and v['tri']==r['candidate']['tri']-72*int(legacy)
 delta=abs(a[:,:,:3].astype('i2')-im['stock'][:,:,:3].astype('i2')).max(2);changed=delta>0;role=lambda x,y:np.any(im[x]!=im[y],2);og=role('oldA','oldB');ng=role('newA','newB');ol=role('oldLowA','oldLowB');nl=role('newLowA','newLowB');both=og|ng;low=ol&nl
 full=lambda x,y:(im[x][:,:,:3]==[255,0,255]).all(2)&(im[y][:,:,:3]==[0,255,0]).all(2);lf=full('oldLowA','oldLowB')&full('newLowA','newLowB');dY=np.abs((im['oldLowA'][:,:,:3].astype('i2')-im['oldLowB'][:,:,:3].astype('i2'))-(im['newLowA'][:,:,:3].astype('i2')-im['newLowB'][:,:,:3].astype('i2'))).max(2)
 pt=np.array(f.pop('projected'));assert np.all((pt[:,2]>-1)&(pt[:,2]<1));l,t=np.floor(pt[:,:2].min(0)-2).astype(int);rr,bb=np.ceil(pt[:,:2].max(0)+2).astype(int)+1;bound=np.zeros_like(changed);bound[max(0,t):min(a.shape[0],bb),max(0,l):min(a.shape[1],rr)]=True
 score={'changed':int(changed.sum()),'gt2':int((delta>2).sum()),'oldOwner':int(og.sum()),'newOwner':int(ng.sum()),'outsideOwners':int((changed&~both).sum()),'outsideBox':int((changed&~bound).sum()),'markersOutsideBox':int((both&~bound).sum()),'mutualOpaqueLower':int(lf.sum()),'mutualOpaqueLowerChanged':int((changed&lf).sum()),'mutualOpaqueLowerGt2':int(((delta>2)&lf).sum()),'mutualOpaqueLowerMax':int(delta[lf].max())if lf.any()else 0,'mutualLowerPartial':int((low&~lf).sum()),'mutualLowerPartialSignedMax':int(dY[low&~lf].max())if (low&~lf).any()else 0,'box':list(map(int,[l,t,rr,bb])),'alphaMatches':True,'restoreMatches':True,'extraDraws':1,'extraTriangles':72};f.update(frames=r,score=score);R['captures'].append(f);save();print('FRAME',k,f['kind'],f['pose']['t'],score,flush=True)
 assert score['changed']>0 and score['outsideOwners']==score['outsideBox']==score['markersOutsideBox']==0
with sync_playwright()as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disk-cache-size=4194304']);p=br.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block');p.set_default_timeout(170000)
 def err(e):R['errors'].append(str(e));print('ERROR',str(e)[:900],flush=True);save()
 p.on('pageerror',err);p.on('console',lambda m:err(m.text) if m.type=='error'else None);p.route(re.compile(r'^(?!'+re.escape(U)+r'/)https?://'),lambda r:(err('foreign '+r.request.url),r.abort()));held=[];p.route('**/shingle-coat-*.webp',lambda route:held.append(route));p.goto(U+'/?departure=elmira-station-low',wait_until='domcontentloaded');print('Loading ordinary Standard',flush=True)
 try:p.wait_for_function('window.__elmState?.().site==="elmira-station-low"&&window.__elmState?.().mode==="dispatch"&&window.__elmState?.().base===16416',timeout=110000)
 except Exception:print('ATLAS',p.evaluate('window.__elmState?.()'),p.locator('body').inner_text()[:290],flush=True);raise
 R['stockTuples']=p.evaluate('window.__elmRaw()');save();print('actual stock tuple',R['stockTuples'],flush=True)
 for _ in range(200):
  if held:break
  p.wait_for_timeout(40)
 print('texture held',len(held),p.evaluate('({state:window.__elmState(),originalFinishRequests:performance.getEntriesByType("resource").map(q=>q.name).filter(x=>/shell-|shingle-(coat|nr)/.test(x))})'),flush=True);assert len(held)==1
 R['delayedStock']=p.evaluate('window.__elmDelayed()');assert R['delayedStock']['calls']==1 and R['delayedStock']['vertices']==16416 and not R['delayedStock']['meta']['promoted'];held[0].continue_();save()
 try:p.wait_for_function('window.__elmState().promoted',timeout=60000)
 except Exception:print('PROMOTION HOLD',p.evaluate('window.__elmState()'),flush=True);raise
 assert p.evaluate('window.__elmPrep()');p.get_by_role('button',name='Begin flight',exact=True).click();p.wait_for_function('window.__elmState().mode==="flight"&&window.__elmState().view==="Chase"');print('normal flight',p.evaluate('window.__elmState()'),flush=True)
 p.wait_for_function('window.__elmState().t>=.18');compute(p.evaluate('window.__elmNext()'),0)
 a=R['captures'][0]['pose'];p.wait_for_function('([x,z])=>{const a=window.__elmState();return Math.hypot(a.x-x,a.z-z)>58}',arg=[a['x'],a['z']]);compute(p.evaluate('window.__elmNext()'),1);compute(p.evaluate('window.__elmNext(true)'),2);br.close();assert not R['errors'];print('completed',flush=True)
