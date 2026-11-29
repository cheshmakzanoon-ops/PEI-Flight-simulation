"""Independent use of retained actual native raws and detached real World contact receipts."""
from pathlib import Path
from hashlib import sha256
from collections import Counter
import json,sys
import numpy as np
from PIL import Image
A=Path(sys.argv[1]);raw=(A/'receipt.json').read_bytes();J=json.loads(raw);h=lambda s:sha256(s).hexdigest()
assert not J['errors'] and J['passed']
F,*rows,Z=J['results'];assert F['kind']=='one-frame' and Z['kind']=='lifetime' and len(rows)>=12
actual={}
for k in ('a','b','z','ordinary'):
 p=A/(k+'.png');b=p.read_bytes();v=np.asarray(Image.open(p).convert('RGBA'))
 assert F['frameHashes'][k]=={'rgba':h(v.tobytes()),'png':h(b)}
 actual[k]=v
assert np.array_equal(actual['a'],actual['z']) and np.array_equal(actual['a'],actual['ordinary'])
m=np.max(np.abs(actual['a'][:,:,:3].astype(np.int16)-actual['b'][:,:,:3]),2)
assert np.array_equal(actual['a'][:,:,3],actual['b'][:,:,3])
assert np.count_nonzero(m)==F['realColourPixels'] and np.count_nonzero(m>2)==F['realColourOverTwo']>=500
assert F['a']['own']==F['z']['own']==['stock'] and F['b']['own']==['measured']
assert len({(F[k]['draws'],F[k]['queueSHA256']) for k in ['a','b','z']})==1 and F['a']['tris']==F['z']['tris'] and F['b']['tris']-F['a']['tris']==5542
assert F['state']['site']=='kings-fields' and F['state']['mode']=='flight' and F['state']['view']=='Chase' and F['state']['status']=='flying' and abs(F['state']['t']-4)<=.2
assert F['prev']==F['back'] and F['st']==F['returned']
count=Counter();maximum={'coreY':0.,'transitionY':0.,'rayVsWorldVisual':0.}
for s,v in zip(F['prev'],F['v']):
 k=v['kind'];count[k]+=1;assert s['kind']==k
 assert s['scene']==s['sample'] and v['scene']==v['sample']
 assert s['sample']['land']==v['sample']['land'] and s['sample']['runway']==v['sample']['runway']
 if k in ['collar','nearExterior','water','runway','dispatchLocator']:
  assert s['sample']==v['sample'] and s['visualY']==v['visualY']
 if k=='water':assert v['sample']['land'] is False and v['sample']['runway'] is False
 if k=='dispatchLocator':assert v['sample']['runway'] is False
 if k=='runway':assert v['sample']['land'] is True and v['sample']['runway'] is True
 if k not in ['core','transition']:continue
 d=abs(v['rayY']-v['visualY']);maximum['rayVsWorldVisual']=max(maximum['rayVsWorldVisual'],d)
 # Core and transition advertised formula is independently recomputed for each real submitted triangle ray.
 assert v['rayY'] is not None and d<.00004
 w=v['signedWeight'];x=v['sample']['height'];old=s['sample']['height']
 if k=='core':assert w>=1.-1e-7;maximum['coreY']=max(maximum['coreY'],abs(x-v['rayY']))
 else:
  assert 0<w<1
  h0=v['stockParentY']
  maximum['transitionY']=max(maximum['transitionY'],abs(x-(v['rayY']+(1-w)*(old-h0))))
assert count=={'collar':7,'core':7,'transition':7,'nearExterior':2,'water':1,'runway':1,'dispatchLocator':1}
assert maximum['coreY']<1e-8 and maximum['transitionY']<1e-8
physical=[]
for s,v,reverted in zip(F['st'],F['hi'],F['returned']):
 assert all(s[a]==v[a] for a in ('start','x','z')) and s==reverted and s['status']=='flying' and v['status']=='stopped' and v['notice']=='Terrain contact'
 assert v['ground']['land'] and not v['ground']['runway']
 assert abs(v['altitude']-(v['ray']+1.4))<1e-8 and abs(v['clearance'])<1e-8 and s['clearance']>.35
 physical.append({'exactRerunEndpointXZ':[v['x'],v['z']],'stockRemainingClearanceM':s['clearance'],'measuredYPlusGear':v['altitude'],'gearErrorM':abs(v['altitude']-(v['ray']+1.4)),'statusStock':s['status'],'statusMeasured':v['status']})
assert len(physical)==3
for q in rows:
 assert q['kind']=='live' and q['state']['mode']=='flight' and q['state']['status']=='flying' and q['nativeSubmissions']==['measured'] and abs(q['physical']-q['nativeFace'])<1e-8 and abs(q['visual']-q['nativeFace'])<1e-8
times=[q['state']['t']for q in rows]
assert np.all(np.diff(times)>=0)
assert Z['distant']['subdivision']==56 and Z['back']['subdivision']==112 and Z['back']['geometry']==12769
assert Z['oldDisposedNotReinstalled'] and not Z['remainingCandidateGround'] and Z['down']==Z['groundBack'] and 'natural-stream-lod-56' in Z['retireReasons']
print(json.dumps({'scope':'Independent controlled live-app contact audit with actual rendering/step/LOD selection in detached copy. The three low aircraft are controlled copies; the target LOD reset is a forced far camera World.update, not ordinary flight traversal. Native first frames independently decoded; no second scope-mask QA claimed.',
 'typedNativeReceiptSHA256':h(raw),'allFourActualPngsExact':True,'draws':F['a']['draws'],'geometryDeltaTris':5542,
 'localizedTerrainDifferencePriorSeparateOpticsProof':True,'actualRGBAChanged':int(np.count_nonzero(m)),'RGBOverTwo':int(np.count_nonzero(m>2)),
 'unchangedStockAndReturn':'exact full framebuffer, world/scene sample and controlled flight results','physicalKinds':dict(count),'actualMaximumErrorsM':maximum,'gearCases':physical,
 'movingNativeFrames':len(rows),'distinctMovingTimes':len(set(times)),'controlledLOD':{'levels':[112,56,112],'observedPlaneAdvanceM':Z['lastTravel'],'noColdOldLeaseResurrection':True},
 'stillHeld':['low-clearance natural owner loss requires safe pre-solver gate','not public or selected start','no new current land survey, no performance benchmark']},indent=2))
