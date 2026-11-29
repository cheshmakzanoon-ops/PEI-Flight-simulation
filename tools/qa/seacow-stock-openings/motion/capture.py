import sys,os,time,json,re,hashlib,base64,numpy as np
from pathlib import Path
from PIL import Image
from io import BytesIO
from playwright.sync_api import sync_playwright
out=Path(sys.argv[2]);out.mkdir()
r={'scope':'Actual close Stock Seacow Coast, original only, 16 fixed advancing ordinary frames, no geometry or source additions','frames':[],'errors':[],'pass':False}
def save():(out/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
sha=lambda x:hashlib.sha256(x).hexdigest()
def array(v):
 png=base64.b64decode(v.pop('png').split(',',1)[1]);a=np.array(Image.open(BytesIO(png)).convert('RGBA'))
 assert a.shape==(760,1200,4)
 v['PNG']=sha(png);v['RGBA']=sha(a.tobytes());return a,png
def receipt(i,d):
 assert d['seal'] and abs(d['pose']['bank'])<.05 and d['pose']['status']=='flying'
 keys=d['keys'];assert len(keys)==2 and all(x['trust'] for x in keys)
 assert keys[0]['down'] and not keys[1]['down'] and 2.0<=keys[0]['t']<=2.24 and 3.1<=keys[1]['t']<=3.37
 src,png=array(d['old']);(out/f'{i}-old.png').write_bytes(png)
 rgb={}; arms=d['arms']
 for key,v in {**arms,'rest':d['rest']}.items():
  a,png=array(v);rgb[key]=a
  if key=='on':(out/f'{i}-on.png').write_bytes(png)
  else:
   idx=np.flatnonzero(np.any(a!=src,axis=2)).astype('<u4')
   np.savez_compressed(out/f'{i}-{key}.npz',index=idx,replace=a.reshape(-1,4)[idx])
  assert np.array_equal(a[:,:,3],src[:,:,3])
  assert all(v[k]==d['old'][k] for k in ('queue','tris','calls'));v.pop('queue')
 assert np.array_equal(src,rgb['off']) and np.array_equal(src,rgb['rest'])
 d['old']['queueSha256']=sha(json.dumps(d['old'].pop('queue'),separators=(',',':')).encode())
 roleA,roleB=rgb['roleA'],rgb['roleB']
 ra=roleA[:,:,:3].astype('i2');rb=roleB[:,:,:3].astype('i2')
 pot=np.any(ra!=rb,axis=2)
 full=(ra[:,:,0]==255)&(rb[:,:,0]==0)&(ra[:,:,1]==rb[:,:,1])&(ra[:,:,2]==rb[:,:,2])
 ids,bands=ra[:,:,1],ra[:,:,2]
 keep=np.any(rgb['keptA'][:,:,:3]!=rgb['keptB'][:,:,:3],axis=2)
 fullkeep=np.all(rgb['keptA']==[255,255,0,255],axis=2)&np.all(rgb['keptB']==[255,0,255,255],axis=2)
 old=src[:,:,:3].astype('i2'); live=rgb['on'][:,:,:3].astype('i2')
 a=rgb['gainHalf'][:,:,:3].astype('i2');b=rgb['gainFull'][:,:,:3].astype('i2')
 delta=live-old; changed=np.any(delta!=0,axis=2); strong=np.max(np.abs(delta),axis=2)>2
 sections=[full&(bands<30),full&(bands>=30)&(bands<200),full&(bands>=200)]
 def count(mask):return int(mask.sum())
 def cells(mask):
  return {str(k):count(mask&(ids==k)) for k in np.unique(ids[mask])}
 # Encoding gives a sub-0.00036-wide aperture quantization step in transition.
 # Use independent 50%-gain anchor to compare per-channel response against
 # the smoothstep's ordered half, without assuming ACES/sRGB are linear.
 v=np.maximum(old,b); low=np.minimum(old,b); db=(bands-30)
 halfway=full&(bands>=30)&(bands<200)&((db<82)|(db>87))
 near=halfway&(db<82); far=halfway&(db>87)
 conc=np.array([.2126,.7152,.0722])
 lum=np.tensordot(delta,conc,axes=1)
 minbound=np.min(live-low,axis=2);maxbound=np.max(live-v,axis=2)
 d['scores']={
  'changed':count(changed),'strong':count(strong),'potential':count(pot),'full':count(full),
  'outside':count(changed&~pot),'mixedKeptChanged':count(changed&keep&~fullkeep),'fullKeptChanged':count(changed&fullkeep),
  'brightLuma':count(changed&(lum>0)),'darkLuma':count(full&(lum<-.5)),
  'nearEndNotAnchor':count(sections[0]&np.any(live!=b,axis=2)),
  'farEndNotStock':count(sections[2]&changed),
  'outOfAnchors':count(full&((minbound< -1)|(maxbound>1))),
  'unorderedAroundHalf':count((near&(np.tensordot(live-a,conc,axes=1)<-1))|(far&(np.tensordot(live-a,conc,axes=1)>1))),
  'bandNames':['full','easing','stock'],'bandPixels':[count(m) for m in sections],
  'pureCellsAtLeastTwoPixels':[{k:v for k,v in cells(m).items() if v>=2} for m in sections],
 }
 assert np.array_equal(rgb['repeat'],rgb['on'])
 r['frames'].append(d);save();print('MOTION',d['pose']['time'],d['scores'],flush=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 p=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
 base='http://127.0.0.1:'+sys.argv[1];p.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda request:request.abort())
 p.on('pageerror',lambda e:r['errors'].append(str(e)))
 p.on('console',lambda e:r['errors'].append(e.text) if e.type=='error' else None)
 try:
  p.goto(base+'/?departure=seacow-head-coast',wait_until='domcontentloaded')
  p.wait_for_function('window.__stockOpeningState?.()?.exists===true',polling=300,timeout=120000)
  r['start']=p.evaluate('__stockOpeningState()');assert r['start']['mode']=='dispatch';save()
  p.get_by_role('button',name='Begin flight',exact=True).click()
  p.wait_for_function('__stockOpeningState().t>=2.04',polling=25,timeout=120000);p.keyboard.down('ArrowRight')
  p.wait_for_function('__stockOpeningState().t>=3.14',polling=25,timeout=120000);p.keyboard.up('ArrowRight')
  p.wait_for_function('__stockOpeningState().keys.length===2',polling=40,timeout=20000)
  ks=p.evaluate('__stockOpeningState().keys');r['input']=ks;save()
  assert ks[0]['down'] and not ks[1]['down'] and all(x['trust'] for x in ks) and 2.0<=ks[0]['t']<=2.24 and 3.1<=ks[1]['t']<=3.37,ks
  for i in range(16):
   while True:
    s=p.evaluate('__stockOpeningState()');print('GAME',s['t'],s['frames'],s['tower'],flush=True)
    assert not s['error'] and not r['errors'],s
    if s['frames']>i:break
    time.sleep(6)
   receipt(i,p.evaluate('async i=>{const q=__stockOpeningFrames[i];return {...q,seal:await q.seal};}',i))
  a,z=r['frames'][0]['pose'],r['frames'][-1]['pose']
  r['travelM']=float(np.hypot(a['x']-z['x'],a['z']-z['z']))
  limits=('outside','mixedKeptChanged','fullKeptChanged','darkLuma','nearEndNotAnchor','farEndNotStock',
          'outOfAnchors','unorderedAroundHalf')
  from collections import Counter
  same=[Counter() for _ in range(3)]
  for f in r['frames']:
   for c,x in zip(same,f['scores']['pureCellsAtLeastTwoPixels']):c.update(x.keys())
  r['chartCellPositiveCohorts']={key:[band[key] for band in same] for key in sorted(set().union(*same))}
  r['stableThreeBandCellIDs']=[key for key,ns in r['chartCellPositiveCohorts'].items() if min(ns)>=3]
  r['motionFailures']={k:sum(f['scores'][k] for f in r['frames']) for k in limits}
  r['pass']=bool(r['stableThreeBandCellIDs']) and not any(r['motionFailures'].values())
 except BaseException as e:r['errors'].append(str(e));raise
 finally:save();b.close()
