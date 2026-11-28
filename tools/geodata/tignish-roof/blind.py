from pathlib import Path
import json,sys,hashlib,itertools
import numpy as np
from roof_model import roof,features,summary
f=Path(sys.argv[1]);sh=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
seal=sh(f/'author-seal.json');assert seal==sys.argv[2];r=json.loads((f/'author-seal.json').read_text());assert all(sh(f/n)==r[k]for n,k in [('roof_model.py','model'),('fit.py','code'),('LOCK.json','lock'),('roster.json','roster')]);g=json.loads((f/'LOCK.json').read_text())['blindGate']
def component(keys):
 pool=set(map(tuple,keys));longest=0
 while pool:
  frontier=[pool.pop()];size=1
  while frontier:
   x,y=frontier.pop()
   for pt in ((x+1,y),(x-1,y),(x,y-1),(x,y+1)):
    if pt in pool:pool.remove(pt);size+=1;frontier.append(pt)
  longest=max(size,longest)
 return longest
out={}
for a in json.loads((f/'roster.json').read_text())['rows']:
 rid=a['row'];m=r['res'][str(rid)]
 if not m['selected']:continue
 o=np.array(a['origin']);v=m['roof'];ds=[np.load(f/'sealed-check'/f'{rid}-{k}.npz') for k in (1,2)]
 cells=np.concatenate([d['cells'] for d in ds]);pt=np.concatenate([d['points']for d in ds]);XY=cells[:,:2]-o
 res=roof(XY,v)-cells[:,2];flat=m['flat']-cells[:,2];single=np.c_[np.ones(len(XY)),XY]@m['single']-cells[:,2];ptres=roof(pt[:,:2]-o,v)-pt[:,2]
 s=features(XY,v[0],v[2])[0];q=summary(res);qf=summary(flat);qs=summary(single);qp=summary(ptres);lengths=[len(d['cells']) for d in ds];slabs={str(i+1):summary(roof(d['cells'][:,:2]-o,v)-d['cells'][:,2]) if len(d['cells']) else None for i,d in enumerate(ds)}
 adj=max(component(cells[:,3:5][res>g['maxConnectedBadCellMedianM']].astype(int)),component(cells[:,3:5][res<-g['maxConnectedBadCellMedianM']].astype(int)));sides=[int((s<0).sum()),int((s>=0).sum())]
 passes=dict(cells=len(cells)>=g['cellsMin'] and min(lengths)>=g['cellsPerSlabMin'], sides=min(sides)>=g['cellsOnBothRidgeSidesMin'], median=q[0]<=g['medianAbsM'],p90=q[1]<=g['pooledP90M'],eachSlab=all(b is not None and b[1]<=g['eachSlabP90M']for b in slabs.values()),flat=qf[1]-q[1]>=g['p90GainOnFlatM'],plane=qs[1]-q[1]>=g['p90GainOnPlaneM'],raw=qp[1]<=g['pointsP90M'],component=adj<=g['largestSameSign4AdjacentBadCellCount'])
 out[rid]=dict(passAll=all(passes.values()),passes=passes,cellCounts=lengths,allPoints=len(pt),bothSides=sides,residual=summary(res),flatResidual=summary(flat),singleResidual=summary(single),rawResidual=qp,slabs=slabs,maxComponent=adj)
 print(rid,'OK'if all(passes.values())else'hold',lengths,sides,round(qf[1],3),'->',round(q[1],3),'raw',round(qp[1],3),'adj',adj,'failed',[k for k,v in passes.items()if not v])
z=f/'blind-result.json';assert not z.exists();z.write_text(json.dumps(dict(authorSeal=seal,roster=sh(f/'roster.json'),scorer=sh(Path(__file__)),sources=out),indent=1)+'\n')
