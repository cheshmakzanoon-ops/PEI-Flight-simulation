"""Source-only necessary condition for failed /262. Never opens LAS/LAZ."""
import argparse,json,math
from pathlib import Path
import numpy as np
from support import ROOT, PINS, OWN, ROUND, GRID, BASE, PRELOCK, Topology, contents, atlas_read
PIN='8c33d9198e73ff5c640b5226373913ddd97f0f8ce2a3fde600f75ace48476bbe'

def evaluate(repo):
 receipt=json.loads(contents(ROOT/'CORE-SUPPORT.json',PIN))
 assert receipt['rows']['262']['fullyClosedRectangles']==0
 q=json.loads(contents(ROOT/'evidence/HISTORIC-RELATIVE-SURFACE.json',PINS['HISTORIC-RELATIVE-SURFACE.json']))['historical']['262']['pitch']
 ids,plans,_=atlas_read(repo);p=plans[ids.index(('q22301',262))]
 # Replay exactly the axis and original along/ridge zero, not a new placement.
 edge=np.roll(p,-1,axis=0)-p;l=np.linalg.norm(edge,axis=1)
 u=edge[np.argmax(l)]/l.max();v=np.array([-u[1],u[0]])
 p=p-p.mean(0)
 v0=p@v
 z=v0-(v0.min()+q['ridgeFraction']*(v0.max()-v0.min()))
 W=np.column_stack((p@u,z))
 zRows=list(range(-3,3))
 lo,hi=math.floor(W[:,0].min()/GRID),math.ceil(W[:,0].max()/GRID)
 G=Topology()
 try:
  own=G.area(W);bound=G.boundary(own);over={}
  for i in range(lo,hi):
   a=[]
   for j in zRows:
    b=G.box(i,j)
    a.append(G.covers(own,b) and G.distance(bound,b)-ROUND>=OWN)
    G.destroy(b)
   if all(a):over[i]=True
  # REQUIRED for any legal rectangle: include both center columns and the
  # entire six mandatory ridge rows. Allow perfect point density here.
  left=right=0
  if over.get(-1) and over.get(0):
   while over.get(-1-left):left+=1
   while over.get(right):right+=1
  contiguous=left+right
  central=[]
  for i in (-1,0):
   for j in zRows:
    b=G.box(i,j);inset=G.distance(bound,b)-ROUND
    central.append({'cell':[i,j],'contained':G.covers(own,b),'conservativeBoundaryDistanceM':max(0,inset)})
    G.destroy(b)
 finally:G.close()
 return {'row':262,'scope':'geometric upper bound with unlimited XY support, old original footprint only; no Z/neighbor scores/retiming',
  'preregisteredSupport':PRELOCK,'specificRound':BASE,'validClosedSupportReceipt':PIN,
  'requiredAcrossRows':zRows,'mandatoryAtCenterCells':central,'allValidWidthColumnsIgnoringReturns':len(over),
  'greatestSupportedContinuousWidthAcrossOriginalXCenterM':contiguous*GRID,'originalMinimumWidthM':5,
  'geometryAloneInsufficient':contiguous*GRID<5,'geometryEmitted':False}
if __name__=='__main__':
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('repository',type=Path);a.add_argument('out',type=Path)
 n=a.parse_args()
 with n.out.open('x')as f:f.write(json.dumps(evaluate(n.repository),indent=2)+'\n')
