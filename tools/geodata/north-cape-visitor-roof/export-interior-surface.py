#!/usr/bin/env python3
"""Emit only convex support of the recorded author points; never fill the roof."""
from pathlib import Path
from hashlib import sha256
from scipy.spatial import ConvexHull,QhullError
import numpy as np
import json,sys
de,author,held,out=map(Path,sys.argv[1:]); a=np.load(de);frozen=author.read_bytes(); fits=json.loads(frozen); check=json.loads(held.read_text())
assert sha256(frozen).hexdigest()==check['authorPlaneSHA256']
o=fits['fit']['origin'];xy=a['xy']-o;z=a['z'];X=np.c_[xy,np.ones(len(z))]
cells=np.floor(xy).astype(int)
active={v['name'] for v in check['planes'] if v['pass']}
outpolys=[]; area=0.;used=set()
for plane in fits['planes']:
 if plane['id'] not in active: continue
 b=np.array(plane['xy1']); residual=np.abs(X@b-z)
 for cell in plane['connectedCells']:
  k=tuple(cell);assert k not in used
  used.add(k)
  good=xy[(cells==cell).all(axis=1)&(residual<=.095)]
  if len(good)<3:continue
  try: h=ConvexHull(good)
  except QhullError:continue # collinear or coincident samples support no area
  # SciPy's 2D hull is CCW: (east, up, -north) produces upward normals.
  # Keep the original measured XY support; ring is polygon boundary only.
  g=good[h.vertices]
  coords=np.c_[g[:,0],np.c_[g,np.ones(len(g))]@b,-g[:,1]]
  outpolys.append({'region':plane['id'],'cell':cell,'xyz':np.around(coords,5).tolist()})
  area+=h.volume
out.write_text(json.dumps({'schema':'north-cape-visitor-interior-support-1','sourceEPSG':2961,
 'originEastNorth':o,'verticalSceneOffset':None,'sourceFitSHA256':check['authorPlaneSHA256'],
 'metresSquaredOfNonoverlappingAuthorConvexSupport':round(area,5),'rings':outpolys},separators=(',',':'))+'\n')
