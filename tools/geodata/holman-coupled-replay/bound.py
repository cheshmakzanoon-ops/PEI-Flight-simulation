from pathlib import Path
from scipy.ndimage import distance_transform_cdt
from hashlib import sha256
import json,sys,numpy as np
here=Path(__file__).resolve().parent;c=Path(sys.argv[1]);p=Path(sys.argv[2])
r=json.loads((here/'AXIS-SAFE-PRELOCK.json').read_text())
f=(here/'FIT-PRELOCK.json').read_bytes(); assert sha256(f).hexdigest()==r['sameDiagnosticFootprintAs']
d=json.loads((c/'tools/qa/data/holman-ground/reserved-controls.json').read_text())
raw=(p/'FIT-ALLOW.u8').read_bytes()
a=np.frombuffer(raw,dtype=np.uint8).reshape(196,228);assert np.all(np.isin(a,[0,1]))
dist=distance_transform_cdt(a,metric='taxicab');assert dist.max()>3 and dist[0].max()==0
values=[]
for xx in [.04,.06,.1]:
 for part in ['west','south','north','east','all']:
  pnt=[]
  for side,x,y,old,h,*_ in d['rows']:
   if side!=part and part!='all':continue
   v,u=int(292000-y),int(x-2330384)
   assert 0<=v<a.shape[0] and 0<=u<a.shape[1]
   e=old-d['legacyVisualLiftM']-h;cap=min(.68,xx*float(dist[v,u]))
   pnt.append([e,cap])
  err,cap=np.asarray(pnt).T
  pv=float(np.quantile(np.maximum(0,np.abs(err)-cap),.9))
  med=max(0.,float(np.median(err-cap)),float(-np.median(err+cap)))
  values.append(dict(axisCap=xx,part=part,n=len(err),blocked=int(np.sum(cap==0)),bestAbsP90M=pv,bestAbsSignedMedianM=med,necessary=pv<=.45 and med<=.22))
print(json.dumps({'footprintSHA256':sha256(raw).hexdigest(),'maximumDistanceToImmutable':int(dist.max()),'values':values},indent=2))
