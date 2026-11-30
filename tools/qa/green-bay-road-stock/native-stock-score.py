"""Check known world and real native replay; geometry projection is an upper bound, not a role read."""
from pathlib import Path
import hashlib,json,sys
import numpy as np
e,t,w=map(Path,sys.argv[1:])
q=json.loads((e/'receipt.json').read_bytes());off=json.loads((t/'STOCK-EXACT.json').read_bytes())
o=off['receiver']; f=o['facets']
h=lambda b:hashlib.sha256(b).hexdigest()
assert h((t/'STOCK-EXACT.json').read_bytes()).startswith('e6ddcd76') and not q['errors']
verts=sorted({k for a in f for k in a['index']})
core=np.fromfile(t/'ground-position.bin','<f4').reshape(-1,3)[verts]
# Project and clip in real homogeneous coordinates, including near plane.
def hull(p):
 for j in range(3):
  for sign in (1,-1):
   a=p[-1] if len(p) else None
   v=a[3]+sign*a[j] if a is not None else 0;r=[]
   for b in p:
    u=b[3]+sign*b[j]
    if (v>=0)!=(u>=0):r.append(a+(b-a)*v/(v-u))
    if u>=0:r.append(b)
    a,v=b,u
   p=np.asarray(r)
 return p
def surface(q,d,mat,soc):
 motion=np.asarray(q['road']['matrix']).reshape(4,4).T
 P=np.asarray(q['P']).reshape(4,4).T;V=np.asarray(q['V']).reshape(4,4).T
 N=q['canvas'];W,H=N['w'],N['h'];p=np.fromfile(d,'<f4').reshape(-1,3)[4584:4626]
 C=(P@V@motion@np.column_stack([p,np.ones(len(p))]).T).T.reshape(-1,3,4)
 # Pixel-centre count excludes visible HUD rectangles, is not MSAA/occlusion evidence.
 score=np.zeros((H,W),bool); boxes=[]; clipped=0
 for t in C:
  poly=hull(t)
  if len(poly)<3:continue
  clipped+=1
  p=poly[:,:2]/poly[:,3,None]*[W/2,-H/2]+[W/2,H/2]
  x0,y0=np.maximum(np.floor(p.min(axis=0)).astype(int),0);x1,y1=np.minimum(np.ceil(p.max(axis=0)).astype(int),[W,H])
  boxes.append([float(x) for x in [*p.min(axis=0),*p.max(axis=0)]])
  if x1<=x0 or y1<=y0:continue
  X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
  s=[]
  for a,b in zip(p,np.roll(p,-1,axis=0)):s.append((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))
  coverage=(np.asarray(s)>=0).all(axis=0)|(np.asarray(s)<=0).all(axis=0)
  score[y0:y1,x0:x1]|=coverage
 for elem in q.get('hud',[]):
  l,t,r,b=elem['rect'];score[max(0,int(np.floor(t))):min(H,int(np.ceil(b))),max(0,int(np.floor(l))):min(W,int(np.ceil(r)))]=False
 return {'frustumClippedTriangles':clipped,'nonHUDPixelCentersBeforeOcclusion':int(score.sum()),'clippedBoxes':boxes}

result={'scope':'Exact physical native source and optional clip bound, not visual/pure ownership. No replaced draw.'}
for tag,p in [('dispatch',q['dispatch']),*q['cuts'].items()]:
 m=p['ground'];old=np.fromfile(e/m['attrs']['position']['file'],'<f4').reshape(-1,3)[verts]
 pos=np.asarray(m['matrix'][12:15],np.float64); ref=np.asarray(o['origin'],np.float64)
 err=np.abs((old+pos)-(core+ref)); assert np.max(err)<1e-7
 idx=np.fromfile(e/m['index']['file'],'<u2').reshape(-1,3)
 assert all(idx[v['primitive']].tolist()==v['index'] for v in f)
 result[tag]={'localSubmittedGroundM':len(verts),'groundAbsoluteMaxM':float(err.max()),'exactVerifiedGroundFacets':len(f),
  'sourceRoadBound':surface(p,e/p['road']['attrs']['position']['file'],None,None) if tag!='dispatch' else None}
for k in ['638','718']:
 assert result[k]['sourceRoadBound']['nonHUDPixelCentersBeforeOcclusion']>=1000
assert result['820']['sourceRoadBound']['frustumClippedTriangles']==0
w.write_text(json.dumps(result,indent=2)+'\n')
for k,v in result.items():
 if k=='scope':continue
 print(k,v['groundAbsoluteMaxM'],v['exactVerifiedGroundFacets'],v['sourceRoadBound'] and v['sourceRoadBound']['nonHUDPixelCentersBeforeOcclusion'])
