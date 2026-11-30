"""Necessary-strip negative only, from the frozen /262 receipt and raw XY."""
import argparse,json
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from support import (ROOT,HASH,PINS,GRID,OWN,ROUND,WITNESS,WITNESS_OFF,PRELOCK,Topology,
 atlas_read,contents,eligible_old,raw_xy,need)
from explain_262 import PIN
NEG='128f7216542569eb1254666d45f41f3baa2c6f2a2391b3948499c72b74ecd091'
def evaluate(repo,hist):
 whole=json.loads(contents(ROOT/'CORE-SUPPORT.json',PIN))['rows']['262']
 neg=json.loads(contents(ROOT/'EXTENT-262-NEGATIVE.json',NEG))
 prior=json.loads(contents(ROOT/'evidence/HISTORIC-RELATIVE-SURFACE.json',PINS['HISTORIC-RELATIVE-SURFACE.json']))['historical']['262']
 assert whole['fullyClosedRectangles']==0 and whole['nearSignedNeighbors']==0
 assert neg['greatestSupportedContinuousWidthAcrossOriginalXCenterM']==8.5
 for pair in contents(ROOT/'evidence/LIDAR-SOURCE.sha256',PINS['LIDAR-SOURCE.sha256']).decode().splitlines():
  sha,n=pair.split('  ',1);contents(hist/n,sha)
 ids,rings,_=atlas_read(repo);p=rings[ids.index(('q22301',262))]
 E=np.roll(p,-1,axis=0)-p;k=np.linalg.norm(E,axis=1);u=E[np.argmax(k)]/k.max();v=np.array([-u[1],u[0]])
 c=p.mean(0);s=(p-c)@v;offset=s.min()+prior['pitch']['ridgeFraction']*(s.max()-s.min())
 def loc(xy):return np.column_stack(((xy-c)@u,(xy-c)@v-offset))
 raw=eligible_old(raw_xy(hist,'321000_768000',p),p)
 need(len(raw)==whole['qualifiedHistoricalRawXY']==len(np.unique(raw[:,:2],axis=0))==915 and
  np.array_equal(np.unique(raw[:,2]),[30711]),'closed extent input mismatch')
 P=loc(p);kd=cKDTree(loc(raw[:,:2]));bounds=(int(np.floor(P[:,0].min()/GRID)),int(np.ceil(P[:,0].max()/GRID)))
 geom=set();admitted=set();miss=[]
 G=Topology()
 try:
  g=G.area(P);boundary=G.boundary(g)
  for x in range(*bounds):
   fits=[]
   for z in neg['requiredAcrossRows']:
    cell=G.box(x,z)
    fits.append(G.covers(g,cell)and G.distance(boundary,cell)-ROUND>=OWN);G.destroy(cell)
   if not all(fits):continue
   geom.add(x);bad=[]
   for z in neg['requiredAcrossRows']:
    worst=float(kd.query(WITNESS_OFF+np.array([x,z])*GRID)[0].max()+ROUND)
    if worst>WITNESS:bad.append({'cell':[x,z],'witnessMaxM':worst})
   if bad:miss.extend(bad)
   else:admitted.add(x)
 finally:G.close()
 def both(S):
  a=b=0
  if -1 in S and 0 in S:
   while -1-a in S:a+=1
   while b in S:b+=1
  return (a+b)*GRID
 span=both(admitted)
 need(both(geom)==8.5 and span<5 and len(miss)<=whole['latticeCells']['density'],'unexpected frozen reason')
 return {'scope':'necessary closed six-row strip only; no altered model, pose, threshold or sample selection',
   'row':262,'sourceSupport':PIN,'geometryOnlyCounterfactual':NEG,'methodLock':PRELOCK,'absoluteOrRawZAccess':False,
   'forbiddenWidthGrowth':True,'requiredAcrossRows':neg['requiredAcrossRows'],'minRequiredClosedStripWidthM':5,
   'geometryOnlyMaxContiguousM':both(geom),'afterPreregisteredRawXYWitnessMaxContiguousM':span,
   'geometryEligibleColumns':len(geom),'geometryAndWitnessEligibleColumns':len(admitted),
   'absentMandatoryCells':miss,'status':'HOLD, no model; split evaluation cannot overcome horizontal extent'}
if __name__=='__main__':
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('repo',type=Path);a.add_argument('history',type=Path);a.add_argument('out',type=Path);n=a.parse_args()
 with n.out.open('x')as f:f.write(json.dumps(evaluate(n.repo,n.history),indent=2)+'\n')
