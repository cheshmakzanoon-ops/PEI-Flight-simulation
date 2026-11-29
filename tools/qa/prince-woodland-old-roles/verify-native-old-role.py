#!/usr/bin/env python3
"""Independent exact optical readback for the old-only Prince role diagnostic. No product mount."""
import hashlib, importlib.util, json, math,struct,sys
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import label
B=Path(sys.argv[1]);D=B/'raw';R=D/'receipt.json';H=lambda b:hashlib.sha256(b.read_bytes() if isinstance(b,Path)else b).hexdigest()
S=Path(__file__).with_name('old-role-geometry.py');m=importlib.util.spec_from_file_location('exact_old_cards',S);A=importlib.util.module_from_spec(m);m.loader.exec_module(A)
a=B/'approved.json';assert H(a)=='efbfe0a9529e03e42f0d09878dbcd3f1d799bbdf0c2a38ba37976b1ffdafa0fd';master=json.loads(a.read_bytes())
for row in (B/'FROZEN-SHA256SUMS').read_text().splitlines():
 vd,name=row.split(None,1);assert H(B/name)==vd,name
log=json.loads(R.read_bytes());assert log['authoritySHA256']==H(a) and log['begin']=={'id':'start','trusted':True}
assert log['dispatch']['departure']=='prince-woodland-view' and log['dispatch']['mode']=='dispatch' and log['dispatch']['view']==0 and log['dispatch']['t']==0
scope=(120,240);frames=[];marks='old off unionA unionB id0A id0B id1A id1B nearA nearB farA farB aircraftA aircraftB restored'.split();view_nominated=master['eligibleActualNativeListedSignedRows']
occlusions=[]
for i,q in enumerate(log['frames']):
 assert scope[i]<=q['distanceM']<=scope[i]+5.5 and abs(q['distanceM']-math.hypot(q['f']['x']-q['origin']['x'],q['f']['z']-q['origin']['z']))<1e-12
 assert q['f']['status']=='flying' and q['f']['heading']==3*math.pi/2 and q['f']['pitch']>0 and q['f']['bank']==0 and q['f']['throttle']==.56 and not q['f']['stalled'] and not q['f']['engineOut']
 assert q['seal'][:3]==master['exactStockCrownSource'] and len(q['seal'])==10 and q['matrixWorld']==[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1] and q['atlas']==[1024,512]
 assert q['metric']=={'position':[-.5,.5,0,.5,.5,0,-.5,-.5,0,.5,-.5,0],'uv':[0,1,1,1,0,0,1,0],'index':[0,2,1,2,3,1]}
 native=q['native'];ref=native['old'];types=['queue','calls','triangles','crown','shade','planeDraws','planeRefs','planeRoster'];assert ref['crown']==ref['shade']==1 and ref['planeRefs']>=1
 assert native['old']==native['off']==native['restored']
 all_images={}
 for tag in marks:
  f=D/f'{i}-{tag}.png';im=np.asarray(Image.open(f).convert('RGBA'));assert im.shape==(760,1200,4) and (im[:,:,3]==255).all() and H(f)==native[tag]['png'] and H(im.tobytes())==native[tag]['RGBA']
  assert all(native[tag][k]==ref[k]for k in types)
  all_images[tag]=im
 def dx(tag):return all_images[tag+'A'][:,:,:3].astype('i2')-all_images[tag+'B'][:,:,:3].astype('i2')
 old=all_images['old'];u=(dx('union')!=0).any(2)
 formal={};occ={};assert len(q['reg'])==13 and len({r['slot']for r in q['reg']})==13
 for j,(r,c) in enumerate(zip(q['reg'],view_nominated,strict=True)):
  xyz=r['tuple'];assert r['id']==j+1 and r['uid']==c['id'] and struct.pack('<7f',*xyz)==struct.pack('<7f',*c['rootAndUnmodifiedH_WFamilyTone']) and 0<=r['slot']<q['original']
  d=math.dist(q['pose'],(xyz[0],xyz[1]+.63*xyz[3],xyz[2]));assert abs(d-r['liveSlant'])<1e-9
  assert r['expected']==any(k['view']==i for k in c['registeredOriginalRootProjections']) and r['admitted']==(r['expected'] and 50<=d<=90)
  if r['admitted']:
   formal[r['id']]=xyz
   assert math.hypot(xyz[0]-q['pose'][0],xyz[2]-q['pose'][2])>50
   occ[r['id']]=[d, math.hypot(xyz[0]-q['pose'][0],xyz[2]-q['pose'][2])]
 controls={}
 for tag in ('near','far','aircraft'):
  p=(dx(tag)==np.array([255,-255,255])).all(2);controls[tag]={'certifiedPure':int(p.sum()),'intersectionsWithAnyOldRole':int((p&u).sum())}
 result=A.decode(old,all_images['off'],all_images['restored'],(all_images['unionA'],all_images['unionB']),[(all_images['id0A'],all_images['id0B']),(all_images['id1A'],all_images['id1B'])],formal,q['pose'],q['matrixP'],q['matrixV'],channel_code=[[(0,255),(1,255),(2,255)],[(3,255),(None,-255),(None,-255)]])
 all_colour=np.logical_or.reduce([(all_images[k]!=old).any(2) for k in ('unionA','unionB','id0A','id0B','id1A','id1B')]);j=np.argwhere(all_colour)[:,[1,0]]
 hit=np.zeros(len(j),dtype=bool);VP=A.matrix(q['matrixP'])@A.matrix(q['matrixV']);eye=np.asarray(q['pose'])
 for pos in formal.values():hit|=A.intersects(A.projected(pos,eye,VP,1200,760),j)
 spill=int((~hit).sum());boundsOK=all(p['certifiedPure']>0 and p['intersectionsWithAnyOldRole']==0 for p in controls.values())
 result.update(dict(controls=controls,allOriginalMarkerChangedOutsideOriginalCards=spill,nativeTime=q['f']['time'],actualMovementM=q['distanceM'],nativeRegisteredExpectedAdmitted=len(formal),allRoleIndependentExactLensScope=boundsOK,nativeDrawCallsTriangles=[ref['calls'],ref['triangles']],originalProducerRevision=q['revision'],passReview=bool(result['nominatedVisiblePurePass'] and boundsOK and spill==0)))
 # Reconcile the independent convex-stock-card calculation with the author's independent two-triangle routine.
 official=q['scored'];assert official['unionAny']==result['unionRolePixels'] and official['pureRoleTotal']==result['pureUnambiguous'] and official['allSignedChangesOutsideOriginalCardUnion']==spill and official['pass']==result['passReview']
 for test in official['roles']:
  k=test['role'];t=result['rootRoles'].get(k)
  if t:
   assert t['fullPurePixels']==test['purePixels'] and t['nativeExtentWH' if 'nativeExtentWH'in t else 'pixelExtentWH']==test['extent'] and t['largest8ComponentPx']==test['largest8Connected'] and t['perRoleClosedUnpaddedSpill']==test['outsideOwnClosedCard'] and t['readable']==test['legible'],(test,t)
  else:assert not test['admitted'] and test['purePixels']==0
 frames.append(result)
complete=len(frames)==2
print(json.dumps(dict(scope='Independent old-only stock optical guard. No candidate, date/current survey or geometry publication.',sourceFrozenManifestSHA256=H(B/'FROZEN-SHA256SUMS'),approved13SourceSHA256=H(a),rawReceiptSHA256=H(R),complete=complete,errors=log['errors'],passReview=bool(complete and not log['errors'] and all(x['passReview']for x in frames)),rows=frames),indent=2,allow_nan=False))
