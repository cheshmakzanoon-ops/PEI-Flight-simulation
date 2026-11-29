import argparse,base64,hashlib,json,os,re,subprocess,sys,time,urllib.request
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description='Replay the protected Cape render without changing contact.')
ap.add_argument('work',type=Path);ap.add_argument('port',type=int)
ap.add_argument('--base-look',action='store_true',help='Use the separate optional Scenery camera for lower-course visibility.')
ap.add_argument('--all-frames',action='store_true',help='Save all signed marker PNGs as well as the ordinary comparisons.')
a=ap.parse_args();d=a.work;port=a.port;u=f'http://127.0.0.1:{port}'
out=d/('evidence-base' if a.base_look else 'evidence');out.mkdir(exist_ok=True)
site='cape-bear-private-base-look' if a.base_look else 'cape-bear-museum-low'
view='Scenery' if a.base_look else 'Chase'
server=subprocess.Popen([sys.executable,str(d/'qa/serve.py'),'--port',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
result={'scope':'Detached visual validation only. Stock flight, controls and terrain contact remain unchanged; not gameplay scenery.','camera':view,'errors':[],'outsideRequests':[],'captures':[]}
def save():(out/'receipt.json').write_text(json.dumps(result,indent=2)+'\n')
sha=lambda x:hashlib.sha256(x).hexdigest()
def read(s,name):
 b=base64.b64decode(s.split(',',1)[1]);im=np.asarray(Image.open(BytesIO(b)).convert('RGBA'))
 if a.all_frames or any(name.endswith('-'+key+'.png')for key in ('ordinary','compound','sealed','bearingPrior','without','restore','yardCombined','yardShadeOnly','yardTurf','yardTurfColorA','yardTurfColorB','yardTurfWetA','yardTurfWetB','yardTurfNatural','yardNaturalWetA','yardNaturalWetB')):(out/name).write_bytes(b)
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
  tab.add_init_script('window.__capeCohortQA=true')
  tab.goto(u+'/?departure='+site+'&diagnostics'+('&sceneryObserver' if a.base_look else ''),wait_until='domcontentloaded')
  tab.wait_for_function("s=>{const x=window.__capeCohortState?.();return x?.mode==='dispatch'&&x.site===s&&x.ready}",arg=site,timeout=150000)
  tab.get_by_role('button',name='Begin flight',exact=True).click()
  if a.base_look:
   tab.wait_for_function("window.__capeCohortState?.().mode==='flight'",timeout=12000)
   for _ in range(3):tab.keyboard.press('v')
  first=None
  for idx,target in enumerate([.28] if a.base_look else [.94,1.94]):
   tab.wait_for_function("([v,t])=>{const x=window.__capeCohortState?.();return x?.mode==='flight'&&x.view===v&&x.t>=t}",arg=[view,target],timeout=100000)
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
   rootsupport=rgb(I['oldCrownA'],I['oldCrownB'])|rgb(I['newCrownA'],I['newCrownB'])
   shadesupport=rgb(I['oldShadeA'],I['oldShadeB'])|rgb(I['newShadeA'],I['newShadeB'])
   water=lambda a,b:(np.min(np.abs(a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')),axis=2)==255)
   sameWater=water(I['wetOldA'],I['wetOldB'])&water(I['wetNewA'],I['wetNewB'])
   compoundDifference=rgb(old,I['sealed'])
   bearing=rgb(I['bearingPrior'],I['sealed'])
   bearingScope=rgb(I['bearingPriorA'],I['bearingPriorB'])|rgb(I['bearingNowA'],I['bearingNowB'])
   assert np.sum(bearing&~bearingScope)==0 and np.sum(bearing)>=20
   ys=rgb(I['sealed'],I['yardShadeOnly']);yc=rgb(I['yardShadeOnly'],I['yardCombined']);yr=rgb(I['sealed'],I['yardCombined'])
   shadeYard=rgb(I['yardShadeA'],I['yardShadeB']);crownYard=rgb(I['yardCrownA'],I['yardCrownB'])
   yardWater=water(I['wetNewA'],I['wetNewB'])&water(I['yardWetA'],I['yardWetB'])
   turfRgb=rgb(I['yardCombined'],I['yardTurf'])
   turfOther=rgb(I['yardTurfColorA'],I['yardTurfColorB'])
   turfWater=water(I['yardWetA'],I['yardWetB'])&water(I['yardTurfWetA'],I['yardTurfWetB'])
   naturalRgb=rgb(I['yardCombined'],I['yardTurfNatural'])
   natStrongRGB=(np.max(np.abs(I['yardTurfNatural'][:,:,:3].astype('i2')-I['yardCombined'][:,:,:3].astype('i2')),axis=2)>2)
   naturalWater=water(I['yardWetA'],I['yardWetB'])&water(I['yardNaturalWetA'],I['yardNaturalWetB'])
   def box(m):
    y,x=np.where(m);return [int(x.min()),int(y.min()),int(x.max()),int(y.max())]if len(x)else None
   f['score']={'gradePixels':int(grades.sum()),'shadowPixels':int(shade.sum()),'rootPixels':int(roots.sum()),
    'alwaysFullyWaterOrCurtainPixels':int(sameWater.sum()),'changedKnownFullWaterRGB':int((compoundDifference&sameWater).sum()),
    'visibleRootSupportPixels':int(rootsupport.sum()),'visibleShadeSupportPixels':int(shadesupport.sum()),
    'crownExteriorRGB':int((roots&~rootsupport).sum()),'shadeExteriorRGB':int((shade&~shadesupport).sum()),
    'oldTowerPixels':int(oldMask.sum()),'newTowerPixels':int(newMask.sum()),'towerPixels':int(towerMask.sum()),'towerExtent':box(newMask),
    'towerOutsideOldNew':int((towerMask&~(oldMask|newMask)).sum()),
    'sealedTowerPixels':int(rgb(I['sealed'],I['without']).sum()),'towerPixelsRGBOver5':int(towerStrong.sum()),'sealOnlyPixels':int(rgb(I['compound'],I['sealed']).sum()),
    'naturalRGB':int(naturalRgb.sum()),'naturalOver2':int(natStrongRGB.sum()),
    'naturalExteriorRGB':int((naturalRgb&~turfOther).sum()),'naturalWetPixels':int(naturalWater.sum()),
    'naturalChangedWet':int((naturalRgb&naturalWater).sum()),
    'naturalSameDraws':all(f['records']['yardTurfNatural'][k]==f['records']['yardCombined'][k] for k in ['order','calls','triangles']),
    'turfRGB':int(turfRgb.sum()),'turfStrongRGB':int((np.max(np.abs(I['yardTurf'][:,:,:3].astype('i2')-I['yardCombined'][:,:,:3].astype('i2')),axis=2)>2).sum()),
    'turfExteriorRGB':int((turfRgb&~turfOther).sum()),'turfWaterScope':int(turfWater.sum()),'turfWetRGB':int((turfRgb&turfWater).sum()),
    'turfSameDraws':all(f['records']['yardTurf'][k]==f['records']['yardCombined'][k] for k in ['order','calls','triangles']),
    'yardShadeRGB':int(ys.sum()),'yardCrownRGB':int(yc.sum()),'yardTotalRGB':int(yr.sum()),
    'yardShadeOutsideRGB':int((ys&~shadeYard).sum()),'yardCrownOutsideRGB':int((yc&~crownYard).sum()),
    'yardFullyWetCount':int(yardWater.sum()),'yardFullyWetChangedRGB':int((yr&yardWater).sum()),
    'yardSameDraws':f['records']['sealed']['calls']==f['records']['yardCombined']['calls'] and f['records']['sealed']['order']==f['records']['yardCombined']['order'],
    'yardShadeTriDelta':f['records']['sealed']['triangles']-f['records']['yardCombined']['triangles'],
    'bearingRGB':int(bearing.sum()),'bearingExteriorRGB':int((bearing&~bearingScope).sum()),'bearingExtent':box(bearing),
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
  assert f['pinExact'] and len(f['pins'])==28 and f['glError']==0 and f['pose']['alive']=='flying',f['pins']
  assert f['packedVertices']==9136 and f['candidateTriangles']==12503 and f['seated']==82 and f['live']==113, f
  assert all(k[n] for n in ['exactRestore','alphaIdentical','sameOtherDraws','sameTowerDraws']),k
  assert k['towerPixelsRGBOver5']>=250 and k['towerOutsideOldNew']==0 and k['oldTowerPixels']>0,k
  assert k['crownExteriorRGB']==0 and k['shadeExteriorRGB']==0 and k['visibleRootSupportPixels']>0 and k['visibleShadeSupportPixels']>0,k
  assert k['changedKnownFullWaterRGB']==0,k
  assert k['yardTotalRGB']>=150 and k['yardShadeRGB']>0 and k['yardCrownRGB']>0,k
  assert all(k[x]==0 for x in ('yardShadeOutsideRGB','yardCrownOutsideRGB','yardFullyWetChangedRGB')),k
  assert k['yardFullyWetCount']>100 and k['yardSameDraws'] and k['yardShadeTriDelta']==374,k
  assert k['turfStrongRGB']>=500 and k['turfExteriorRGB']==0 and k['turfWetRGB']==0 and k['turfWaterScope']>100 and k['turfSameDraws'],k
  assert k['naturalOver2']>=500 and k['naturalExteriorRGB']==0 and k['naturalChangedWet']==0 and k['naturalWetPixels']>100 and k['naturalSameDraws'],k
  if a.base_look:assert k['sealOnlyPixels']>0,k
  else:assert k['alwaysFullyWaterOrCurtainPixels']>120,k
  assert k['drawDelta']==9 and k['triDelta']==18851 and k['sealTriangleDelta']==36 and k['extraShadeTris']==12503,k
 assert not result['errors'] and not result['outsideRequests']
finally:
 save();server.terminate()
