#!/usr/bin/env python3
"""Measure exact below-bottom path on actual original regular curtain Float32 quads."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
G,R=map(Path,sys.argv[1:3]);read=lambda p:json.loads(p.read_text());H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
src=read(G/'GEOMETRY.json');a={}
for b in src['banks']:
 q=b['types']['position'];p=G/q['path'];assert H(p)==q['sha']
 t=np.fromfile(p,dtype='<f4').astype('d').reshape(-1,6,3)
 for o,v in enumerate(t):
  assert np.array_equal(v[0,[0,2]],v[2,[0,2]]) and np.array_equal(v[1,[0,2]],v[5,[0,2]])
  assert np.array_equal(v[1],v[4]) and np.array_equal(v[2],v[3])
  a[b['order'],o]=v
def stats(xs):
 return None if not xs else [min(xs),float(np.median(xs)),max(xs)]
def hit(k):
 v=k['crest'][0];quad=tuple(v['quad']);q=a[quad]
 u=v['along'];bottom=float((1-u)*q[0,1]+u*q[1,1])
 return {'quad':quad,'belowActualBottomM':bottom-v['xyz'][1],'bankBeyondPlaneM':v['d']-k['ocean']['d'],'bottomY':bottom}
def group(c):
 if not c:return {'samples':0}
 x=[hit(x) for x in c];return {'samples':len(x),'missBelowActualBakedBase':sum(q['belowActualBottomM']>0 for q in x),
   'firstBankBeyondExistingPlane':sum(q['bankBeyondPlaneM']>0 for q in x),
   'belowBottomMetresMinMedianMax':stats([q['belowActualBottomM'] for q in x]),
   'actualBottomY':sorted(set(round(q['bottomY'],9)for q in x))}
res={'scope':'Exact signed original regular curtain Float32 lower endpoints; positive below-bottom gap means that old curtain cannot touch that ray at its actual forward x/z. Not sky opacity, current ground source or modification permission.',
 'geometrySHA256':H(G/'GEOMETRY.json'),'causalSHA256':H(R/'EGMONT-CAUSE.json'),'windows':[]}
for i in (0,1,2):
 r=read(R/f'rays-{i}.json');roles={}
 for label,eligible in [('quads335,336',{335,336}),('quad339',{339})]:
  row=[q for q in r if q['center']['crest'][0]['quad'][1] in eligible]
  roles[label]={'centres':group([q['center']for q in row]),
     'nine':group([a for q in row for a in q['all9'] if a['crest'] and a['ocean']]),
     'corners':group([a for q in row for a in q['corners'] if a['crest'] and a['ocean']])}
 res['windows'].append(roles)
print(json.dumps(res,indent=2,allow_nan=False))
