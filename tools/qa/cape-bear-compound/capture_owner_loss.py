import argparse,base64,hashlib,json,math,os,re,subprocess,sys,time,urllib.request
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description='Private compiled Cape Bear actual owner revocation near gear and before display.')
ap.add_argument('work',type=Path);ap.add_argument('port',type=int)
ap.add_argument('--base-look',action='store_true',help='Use the separate optional Scenery camera for lower-course visibility.')
ap.add_argument('--all-frames',action='store_true',help='Save all signed marker PNGs as well as the ordinary comparisons.')
kind=ap.add_mutually_exclusive_group()
kind.add_argument('--expect-native-owner-change',action='store_true')
kind.add_argument('--attribute-native-retirement',action='store_true')
kind.add_argument('--typed-woodland-rebind',action='store_true')
a=ap.parse_args();d=a.work;port=a.port;u=f'http://127.0.0.1:{port}'
special=a.attribute_native_retirement or a.typed_woodland_rebind
if special and a.base_look:ap.error('The woodland generation check uses the ordinary Chase departure.')
key='evidence-owner-loss' if a.typed_woodland_rebind else 'evidence-attributed' if a.attribute_native_retirement else 'evidence-natural'
out=d/(key if a.expect_native_owner_change or special else 'evidence-base' if a.base_look else 'evidence');out.mkdir(exist_ok=True)
site='cape-bear-private-base-look' if a.base_look else 'cape-bear-museum-low'
view='Scenery' if a.base_look else 'Chase'
server=subprocess.Popen([sys.executable,str(d/'qa/serve.py'),'--port',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
result={'scope':'Detached visual validation only. Stock flight, controls and terrain contact remain unchanged; not gameplay scenery.','camera':view,'errors':[],'outsideRequests':[],'captures':[]}
if special:result['scope']='Private controlled near-gear real terrain pointer loss before solver or presentation. Not a player departure or a complete world freeze.'
def save():(out/'receipt.json').write_text(json.dumps(result,indent=2)+'\n')
sha=lambda x:hashlib.sha256(x).hexdigest()
def read(s,name):
 b=base64.b64decode(s.split(',',1)[1]);im=np.asarray(Image.open(BytesIO(b)).convert('RGBA'))
 if a.all_frames or any(name.endswith('-'+key+'.png')for key in ('ordinary','compound','sealed','without','restore')):(out/name).write_bytes(b)
 return im,{'png':sha(b),'rgba':sha(im.tobytes())}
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
  tab.add_init_script('window.__capeCohortQA=true; window.__capeFenceQA=true; window.__capeAtomicQA=true; window.__capeLifecycleQA=true; window.__capeLifecycleNaturalLoss='+('true' if a.expect_native_owner_change or special else 'false'))
  tab.goto(u+'/?departure='+site+'&diagnostics'+('&sceneryObserver' if a.base_look else ''),wait_until='domcontentloaded')
  tab.wait_for_function("s=>{const x=window.__capeCohortState?.();return x?.mode==='dispatch'&&x.site===s&&x.ready&&window.__capeAtomicReady?.()}",arg=site,timeout=150000)
  tab.get_by_role('button',name='Begin flight',exact=True).click()
  if a.base_look:
   tab.wait_for_function("window.__capeCohortState?.().mode==='flight'",timeout=12000)
   for _ in range(3):tab.keyboard.press('v')
  first=None
  for idx,target in enumerate([.94]):
   tab.wait_for_function("([v,t])=>{const x=window.__capeCohortState?.();return x?.mode==='flight'&&x.view===v&&x.t>=t}",arg=[view,target],timeout=100000)
   if first is not None:tab.wait_for_function("([x,z])=>{const k=window.__capeCohortState();return Math.hypot(k.x-x,k.z-z)>=36.3;}",arg=first,timeout=100000)
   tab.evaluate('()=>{window.__capeNativePending=window.__capeCohortNext();void window.__capeNativePending.catch(()=>{});}')
   tab.wait_for_function('typeof window.__qaCapeFenceWitness==="function"',timeout=90000)
   proofs=[]
   for phase in ('before','paint'):
    guard=tab.evaluate('window.__qaCapeFenceRead()')
    tab.evaluate("(p)=>{window.__capeProofPending=window.__qaCapeFenceWitness(p,true);void window.__capeProofPending.catch(()=>{});}",phase)
    tab.wait_for_function("([p,n])=>window.__qaCapeFenceRead()[p]>n",arg=[phase,guard[phase]],timeout=15000)
    canvas=tab.locator('canvas').first
    initial=canvas.screenshot(animations='disabled',caret='hide',timeout=10000)
    held=tab.evaluate('window.__qaCapeFenceRead()')
    tab.wait_for_function("n=>{const q=window.__qaCapeFenceRead();return q.before+q.paint>n}",arg=held['before']+held['paint'],timeout=9000)
    next_img=canvas.screenshot(animations='disabled',caret='hide',timeout=10000)
    tab.evaluate('window.__qaCapeFenceFinish()')
    report=tab.evaluate('window.__capeProofPending')
    same=Image.open(BytesIO(initial)).convert('RGBA').tobytes()==Image.open(BytesIO(next_img)).convert('RGBA').tobytes()
    report['presentedRGBAIdentical']=same
    report['compositorSHA256']=[sha(initial),sha(next_img)]
    (out/('held-'+phase+'-before.png')).write_bytes(initial)
    (out/('held-'+phase+'-repeat.png')).write_bytes(next_img)
    proofs.append(report)
   f=tab.evaluate('window.__capeNativePending')
   f['solverFence']=proofs
   if first is None:first=[f['pose']['x'],f['pose']['z']]
   old,f['ordinary']=read(f.pop('before'),f'{idx}-ordinary.png');I={}
   for k,v in f['records'].items():
    I[k],stamp=read(v.pop('png'),f'{idx}-{k}.png');v.update(stamp);v['order']=sha(json.dumps(v['order'],separators=(',',':')).encode())
   rgb=lambda a,b:np.any(a[:,:,:3]!=b[:,:,:3],axis=2)
   grades=rgb(old,I['gradeOld']);shade=rgb(I['gradeOld'],I['gradeNew']);roots=rgb(I['gradeNew'],I['roots'])
   oldMask=rgb(I['roots'],I['without']);newMask=rgb(I['compound'],I['without']);towerMask=rgb(I['roots'],I['compound'])
   towerStrong=np.max(np.abs(I['sealed'][:,:,:3].astype('i2')-I['without'][:,:,:3].astype('i2')),axis=2)>5
   rootsupport=rgb(I['oldCrownA'],I['oldCrownB'])|rgb(I['newCrownA'],I['newCrownB'])
   shadesupport=rgb(I['oldShadeA'],I['oldShadeB'])|rgb(I['newShadeA'],I['newShadeB'])
   water=lambda a,b:(np.min(np.abs(a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')),axis=2)==255)
   sameWater=water(I['wetOldA'],I['wetOldB'])&water(I['wetNewA'],I['wetNewB'])
   compoundDifference=rgb(old,I['sealed'])
   def box(m):
    y,x=np.where(m);return [int(x.min()),int(y.min()),int(x.max()),int(y.max())]if len(x)else None
   f['score']={'gradePixels':int(grades.sum()),'shadowPixels':int(shade.sum()),'rootPixels':int(roots.sum()),
    'alwaysFullyWaterOrCurtainPixels':int(sameWater.sum()),'changedKnownFullWaterRGB':int((compoundDifference&sameWater).sum()),
    'visibleRootSupportPixels':int(rootsupport.sum()),'visibleShadeSupportPixels':int(shadesupport.sum()),
    'crownExteriorRGB':int((roots&~rootsupport).sum()),'shadeExteriorRGB':int((shade&~shadesupport).sum()),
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
   f['atomic']['equalsPriorVisualModel']=bool(np.array_equal(I['atomicCombined'],I['sealed']))
   f['atomic']['faultImageRestored']=bool(np.array_equal(I['atomicFaultRestore'],old))
   f['atomic']['secondImageRestored']=bool(np.array_equal(I['atomicRollback'],old))
   f['atomic']['sameSubmissionsAsPriorVisualModel']=all(f['records']['atomicCombined'][k]==f['records']['sealed'][k] for k in ['calls','triangles'])
   life=f['lifetime'];points=life['rows']
   life['actualTravelM']=math.hypot(points[-1]['x']-points[0]['x'],points[-1]['z']-points[0]['z'])if points else 0
   result['captures'].append(f);save();print(f['pose'],f['score'],f['atomic'],life,flush=True);print('PIN ERRORS:',[x for x in f['pins']if not x['exact']],flush=True)
  b.close()
 for f in result['captures']:
  k=f['score']
  assert f['pinExact'] and len(f['pins'])==25 and f['glError']==0 and f['pose']['alive']=='flying',f['pins']
  assert f['packedVertices']==9136 and f['candidateTriangles']==12503 and f['seated']==82 and f['live']==113, f
  assert all(k[n] for n in ['exactRestore','alphaIdentical','sameOtherDraws','sameTowerDraws']),k
  assert k['towerPixelsRGBOver5']>=250 and k['towerOutsideOldNew']==0 and k['oldTowerPixels']>0,k
  assert k['crownExteriorRGB']==0 and k['shadeExteriorRGB']==0 and k['visibleRootSupportPixels']>0 and k['visibleShadeSupportPixels']>0,k
  assert k['changedKnownFullWaterRGB']==0,k
  if a.base_look:assert k['sealOnlyPixels']>0,k
  else:assert k['alwaysFullyWaterOrCurtainPixels']>120,k
  atomic=f['atomic']
  assert atomic['stablePilot'] and atomic['equalsPriorVisualModel'] and atomic['faultImageRestored'] and atomic['secondImageRestored'] and atomic['sameSubmissionsAsPriorVisualModel'],atomic
  assert atomic['faultReached']==1 and atomic['scopedShadeDraws']==1 and atomic['stockAgain']==atomic['old'] and atomic['applied']-atomic['old']>3.2,atomic
  life=f['lifetime'];rows=life['rows']
  reason=('verified live woodland rebinding' if a.typed_woodland_rebind else
   'native owner generation changed' if a.expect_native_owner_change or a.attribute_native_retirement else 'test requested unload')
  assert life['reason']==reason and len(rows)>=8,life
  if a.attribute_native_retirement:
   source=life['attribution']
   assert 'stock-wood-revision' in source['changed'],source
   assert all(x.startswith('stock-wood-') for x in source['changed']),source
   assert source['oldLocal']==source['newLocal']==245 and source['moved']>0,source
   assert not any(source[x] for x in ('missing','unknown','duplicate','changedRole')),source
  if a.typed_woodland_rebind:
   assert atomic['typedSurfaceNeverReplaced'] and atomic.get('relativeWindowBearing')==270,atomic
   rest=life['renewals']
   assert len(rest)>=1 and sum(x['refreshed'] for x in rows)==len(rest),rest
   assert all(x['local']==245 and x['roots']==82 and x['shadows']==113 and x['contact']==atomic['applied'] and x['to']['revision']>x['from']['revision'] for x in rest),rest
   assert life['restoreRealTime']-rest[-1]['t']>.55,rest
   assert rows[-1]['t']-rest[-1]['t']>=.5-1e-9 and sum(row['t']>=rest[-1]['t'] for row in rows)>=6,rest
  b,p=f['solverFence']
  assert b['phase']=='before' and p['phase']=='paint'
  assert b['first']['steps']==b['last']['steps'] and b['last']['before']>b['first']['before']
  assert p['last']['paint']>p['first']['paint'] and p['last']['steps']>p['first']['steps']
  for q in (b,p):
   x,y=q['first'],q['last']
   assert x['f']==y['f'] and y['canvasFrame']==x['canvasFrame'] and x['uiMode']==y['uiMode']=='flight'
   assert x['terrainRole'] and not y['terrainRole'] and q['presentedRGBAIdentical']
   assert y['acc']==0 and abs(y['time']-x['time'])<1e-9 and y['contact'] and y['height']==atomic['applied']
  assert life['stillStock'] and life['repeatedStockPixelsExact'] and life['naturalProgress'] and life['restoreContact']==atomic['old'],life
  assert rows[-1]['t']-rows[0]['t']>.32 and life['actualTravelM']>16,life
  assert all(x['phase']=='preview' and x['shadeSubmissions']==1 and x['contact']==atomic['applied'] for x in rows),life
  assert k['drawDelta']==9 and k['triDelta']==18851 and k['sealTriangleDelta']==36 and k['extraShadeTris']==12503,k
 assert not result['errors'] and not result['outsideRequests']
finally:
 save();server.terminate()
