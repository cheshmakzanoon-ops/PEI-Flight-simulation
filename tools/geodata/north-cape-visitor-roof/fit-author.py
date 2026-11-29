#!/usr/bin/env python3
"""Deterministic training-only fit to connected, occupied one-metre support."""
from pathlib import Path
import json,sys
import numpy as np
from collections import defaultdict
filename,output=map(Path,sys.argv[1:]);a=np.load(filename)
origin=np.floor(a['polygon'].mean(axis=0));xy=a['xy']-origin;z=a['z'];X=np.c_[xy,np.ones(len(z))]
K=np.floor(xy).astype(int);rows=defaultdict(list)
for i,k in enumerate(K):rows[tuple(k)].append(i)
rows={k:np.array(v)for k,v in rows.items()}
def country(yes):
 valid={k for k,v in rows.items() if len(v)>=3 and np.sum(yes[v])>=3 and np.mean(yes[v])>=.72}
 groups=[]
 while valid:
  t=valid.pop();root={t};open=[t]
  while open:
   i,j=open.pop()
   for k in [(i-1,j),(i+1,j),(i,j-1),(i,j+1)]:
    if k in valid:valid.remove(k);root.add(k);open.append(k)
  groups.append(root)
 return sorted(groups,key=lambda g:(-sum(np.count_nonzero(yes[rows[k]])for k in g),sorted(g)))
rng=np.random.default_rng(1024);remaining=np.ones(len(xy),bool)
out=[]
for q in range(8):
 R=np.flatnonzero(remaining);seeds={}
 for _ in range(1000):
  ix=rng.choice(R,3,replace=False);mat=X[ix]
  if abs(np.linalg.det(mat))<2.3:continue
  b=np.linalg.solve(mat,z[ix]);s=np.linalg.norm(b[:2])
  if .07<=s<=.85:
   score=int(np.count_nonzero(np.abs(X[R]@b-z[R])<=.095))
   key=tuple(np.round(b*[20,20,5]).astype(int))
   if key not in seeds or score>seeds[key][0]:seeds[key]=(score,b)
 best=None
 for _,b in sorted(seeds.values(),key=lambda s:-s[0])[:32]:
  v=np.abs(X@b-z)<=.095
  for comp in country(v&remaining)[:2]:
   rr=np.concatenate([rows[k] for k in sorted(comp)]);inlier=rr[v[rr]&remaining[rr]]
   if len(inlier)<39 or len(comp)<7:continue
   c=np.linalg.lstsq(X[inlier],z[inlier],rcond=None)[0];
   score=(len(inlier),len(comp),-np.quantile(abs(X[inlier]@c-z[inlier]),.9))
   if best is None or score>best[0]:best=(score,c,comp,inlier,rr)
 if best is None:break
 score,c,comp,inlier,rr=best
 out.append({'id':f'plane-{q+1}','xy1':c.tolist(),'trainingSelected':len(inlier),'allAuthorInsideSupport':len(rr),
  'connectedCells':sorted([list(map(int,k))for k in comp]),'p90Meters':-score[2],'pitchDegrees':float(np.degrees(np.arctan(np.linalg.norm(c[:2]))))})
 remaining[rr]=False
scope={'scope':'Author line only. Training-selected cells are literal within the measured q2232/2 signed plan. Other rings/eaves are not inferred.',
  'fit':{'origin':origin.tolist(),'residueThreshold':.095,'trainingCellWidthMetres':1,'fixedSeed':1024},
  'unassignedAuthor':int(remaining.sum()),'planes':out}
output.write_text(json.dumps(scope,indent=2)+'\n')
print([(x['id'],x['trainingSelected'],len(x['connectedCells']),round(x['pitchDegrees'],2),round(x['p90Meters'],4))for x in out])
