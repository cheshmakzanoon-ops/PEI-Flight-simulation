#!/usr/bin/env python3
"""Read held flight line only; never refit author coeffs or change cells."""
from pathlib import Path
from hashlib import sha256
import numpy as np
import json,sys
auth,held,out=map(Path,sys.argv[1:]);frozen=auth.read_bytes()
assert sha256(frozen).hexdigest()=='d4b1a87f7beab8fbfc1653b610d3357cebafe6887610977d0c431fec50fd82ba'
a=json.loads(frozen);p=np.load(held);xy=p['xy']-a['fit']['origin'];z=p['z'];cells=np.floor(xy).astype(int)
old=13.526140213012695
real=[]; covered=np.zeros(len(z),bool)
for s in a['planes']:
 allowed=set(map(tuple,s['connectedCells']))
 take=np.array([tuple(k) in allowed for k in cells],dtype=bool)
 if not np.any(take):continue
 assert not np.any(take&covered)
 covered|=take
 loc=xy[take]; v=z[take]
 residual=np.abs(np.c_[loc,np.ones(len(loc))]@s['xy1']-v)
 olderr=np.abs(v-old)
 # A conservative datum-invariant comparator: the tightest interval
 # containing 90% of actual held elevations, halved. Its midpoint can be
 # chosen after looking at held elevations; no slope model gets that aid.
 sorted_z=np.sort(v);j=max(0,int(np.ceil(len(v)*.90))-1)
 best_flat_90=float(np.min(sorted_z[j:]-sorted_z[:len(v)-j])/2)
 h=np.unique(cells[take],axis=0)
 q90=float(np.quantile(residual,.9));old90=float(np.quantile(olderr,.9))
 passes=bool(len(v)>=12 and len(h)>=4 and q90<=.25 and q90<=old90/2)
 real.append({'name':s['id'],'train':s['trainingSelected'],'held':int(take.sum()),'heldCells':len(h),'pitchDeg':s['pitchDegrees'],
  'mae':float(np.mean(residual)),'p50':float(np.quantile(residual,.5)),'p90':q90,
  'max':float(max(residual)),'p90OldNumericFlatY':old90,'bestAnyFlat90M':best_flat_90,'pass':passes,'planeXY1':s['xy1'],
  'heldRangeZ':[float(min(v)),float(max(v))]})
value={'scope':'All points from independently fixed flight line 30511 falling inside immutable winning author cells. No post-hold refit. Old flat numeric Y is 13.52614; the source header is horizontal-only and no engine datum alignment was fitted. No far wall/eave or seam ownership is proved by interior evidence.',
 'accepted':sum(v['pass'] for v in real),'allTested':len(real),'heldTotal':len(z),
 'coveredHeld':int(covered.sum()),'authorPlaneSHA256':sha256(frozen).hexdigest(),'planes':real}
out.write_text(json.dumps(value,indent=2)+'\n')
for s in real:
 print(s['name'],s['held'],s['heldCells'],round(s['p90'],3),round(s['p90OldNumericFlatY'],3),s['pass'])
