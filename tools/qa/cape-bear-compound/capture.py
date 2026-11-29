import base64,hashlib,json,os,re,subprocess,sys,time,urllib.request
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
d=Path(sys.argv[1]);port=int(sys.argv[2]);u=f'http://127.0.0.1:{port}';out=d/'evidence';out.mkdir(exist_ok=True)
server=subprocess.Popen([sys.executable,str(d/'qa/serve.py'),'--port',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
result={'scope':'Detached visual validation only. Stock flight, controls and terrain contact remain unchanged; not gameplay scenery.','errors':[],'outsideRequests':[],'captures':[]}
def save():(out/'receipt.json').write_text(json.dumps(result,indent=2)+'\n')
sha=lambda x:hashlib.sha256(x).hexdigest()
def read(s,name):
 b=base64.b64decode(s.split(',',1)[1]);(out/name).write_bytes(b);a=np.asarray(Image.open(BytesIO(b)).convert('RGBA'))
 return a,{'png':sha(b),'rgba':sha(a.tobytes())}
try:
 for i in range(100):
  try:urllib.request.urlopen(u+'/').close();break
  except OSError:time.sleep(.15)
 with sync_playwright()as api:
  b=api.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  tab=b.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block')
  tab.on('pageerror',lambda e:(result['errors'].append(str(e)),save()))
  tab.on('console',lambda e:(result['errors'].append(e.text),save())if e.type=='error'else None)
  tab.route(re.compile(r'^(?!'+re.escape(u)+r'/)https?://'),lambda r:(result['outsideRequests'].append(r.request.url),r.abort()))
  tab.add_init_script('window.__capeCohortQA=true')
  tab.goto(u+'/?departure=cape-bear-museum-low&diagnostics',wait_until='domcontentloaded')
  tab.wait_for_function("window.__capeCohortState?.().mode==='dispatch'&&window.__capeCohortState?.().site==='cape-bear-museum-low'&&window.__capeCohortState?.().ready",timeout=150000)
  tab.get_by_role('button',name='Begin flight',exact=True).click()
  first=None
  for idx,target in enumerate([.94,1.94]):
   tab.wait_for_function("t=>{const x=window.__capeCohortState?.();return x?.mode==='flight'&&x.view==='Chase'&&x.t>=t}",arg=target,timeout=100000)
   if first is not None:tab.wait_for_function("([x,z])=>{const k=window.__capeCohortState();return Math.hypot(k.x-x,k.z-z)>=36.3;}",arg=first,timeout=100000)
   f=tab.evaluate('window.__capeCohortNext()')
   if first is None:first=[f['pose']['x'],f['pose']['z']]
   old,f['ordinary']=read(f.pop('before'),f'{idx}-ordinary.png');I={}
   for k,v in f['records'].items():
    I[k],stamp=read(v.pop('png'),f'{idx}-{k}.png');v.update(stamp);v['order']=sha(json.dumps(v['order'],separators=(',',':')).encode())
   rgb=lambda a,b:np.any(a[:,:,:3]!=b[:,:,:3],axis=2)
   grades=rgb(old,I['gradeOld']);shade=rgb(I['gradeOld'],I['gradeNew']);roots=rgb(I['gradeNew'],I['roots'])
   oldMask=rgb(I['roots'],I['without']);newMask=rgb(I['compound'],I['without']);towerMask=rgb(I['roots'],I['compound'])
   towerStrong=np.max(np.abs(I['sealed'][:,:,:3].astype('i2')-I['without'][:,:,:3].astype('i2')),axis=2)>5
   def box(m):
    y,x=np.where(m);return [int(x.min()),int(y.min()),int(x.max()),int(y.max())]if len(x)else None
   f['score']={'gradePixels':int(grades.sum()),'shadowPixels':int(shade.sum()),'rootPixels':int(roots.sum()),
    'oldTowerPixels':int(oldMask.sum()),'newTowerPixels':int(newMask.sum()),'towerPixels':int(towerMask.sum()),'towerExtent':box(newMask),
    'towerOutsideOldNew':int((towerMask&~(oldMask|newMask)).sum()),
    'sealedTowerPixels':int(rgb(I['sealed'],I['without']).sum()),'towerPixelsRGBOver5':int(towerStrong.sum()),'sealOnlyPixels':int(rgb(I['compound'],I['sealed']).sum()),
    'sameTowerDraws':f['records']['sealed']['order']==f['records']['compound']['order'],
    'sealTriangleDelta':f['records']['sealed']['triangles']-f['records']['compound']['triangles'],'exactRestore':bool(np.array_equal(old,I['restore'])),
    'alphaIdentical':bool(all(np.array_equal(old[:,:,3],a[:,:,3])for a in I.values())),
    'sameOtherDraws':len({f['records'][k]['order']for k in ['restore','gradeOld','gradeNew','roots','without']})==1,
    'drawDelta':f['records']['compound']['calls']-f['records']['restore']['calls'],
    'triDelta':f['records']['compound']['triangles']-f['records']['restore']['triangles'],
    'extraShadeTris':f['records']['gradeNew']['triangles']-f['records']['gradeOld']['triangles']}
   result['captures'].append(f);save();print(f['pose'],f['score'],flush=True);print('PIN ERRORS:',[x for x in f['pins']if not x['exact']],flush=True)
  b.close()
 for f in result['captures']:
  k=f['score']
  assert f['pinExact'] and len(f['pins'])==25 and f['glError']==0 and f['pose']['alive']=='flying',f['pins']
  assert f['packedVertices']==9136 and f['candidateTriangles']==12503 and f['seated']==82 and f['live']==113, f
  assert all(k[n] for n in ['exactRestore','alphaIdentical','sameOtherDraws','sameTowerDraws']),k
  assert k['towerPixelsRGBOver5']>=250 and k['towerOutsideOldNew']==0 and k['oldTowerPixels']>0,k
  assert k['drawDelta']==9 and k['triDelta']==18851 and k['sealTriangleDelta']==36 and k['extraShadeTris']==12503,k
 assert not result['errors'] and not result['outsideRequests']
finally:
 save();server.terminate()
