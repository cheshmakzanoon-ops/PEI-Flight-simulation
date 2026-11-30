"""Audit modeled assembled rim independently of surveyed support; no new data."""
from collections import Counter
from pathlib import Path
import numpy as np,json,sys,hashlib
R=Path(sys.argv[1])
H=lambda X:hashlib.sha256(X).hexdigest()
def inp(p):return json.loads((R/p).read_bytes())
A=inp('clip-source-report.json')
B=inp('clip-source-report.json.faces.json')
P=inp('roof-holdout.json')
t=json.loads(Path('ROUTE.json').read_bytes());assert [r['id']for r in t['roles']]==[404,537,554]
cut=next(r for r in t['runs']if r['hz']==60)['checkpoints']
def p3(r):return np.asarray(r['P'],'<f4').reshape(-1,3,3)
def roof(p):
 u=(p[:,1].astype(float)-p[:,0]);v=(p[:,2].astype(float)-p[:,0])
 return abs(np.cross(u,v)[:,1])>.002
def edge_rows(p):
 for q in p:
  a=q.view('<u4').reshape(3,3)
  for j,r in enumerate(a):
   b=tuple(map(int,r));c=tuple(map(int,a[(j+1)%3]))
   if c==b:continue
   yield tuple(sorted([b,c]))
def phys(P,tri):
 # At a plan point cast a vertical ray onto the actual separate emitted
 # local roof primitives. They may share a true ridge; interpolation must
 # agree on any shared endpoint samples.
 vals=[]
 for b in tri:
  mx=np.vstack([b[:,[0,2]].T,np.ones(3)])
  u=np.linalg.solve(mx,[*P,1.])
  if u.min()>=-1e-8:vals.append(float(u@b[:,1]))
 assert vals and np.ptp(vals)<.00005
 return max(vals)
def project(Y):
 cp=[]
 for x in cut:
  Q=np.asarray(x['P']).reshape(4,4).T @np.asarray(x['V']).reshape(4,4).T
  q=(Q@np.c_[Y,np.ones(len(Y))].T).T
  cp.append((q[:,:2]/q[:,3,None]*[1,-1]+1)*[600,380])
 return np.array(cp)
def boundary(p,pts):
 d=[]
 for a,b in zip(p,np.roll(p,-1,axis=0)):
  v=b-a
  q=pts-a
  d.append(np.linalg.norm(q-np.clip(q@v/(v@v),0,1)[:,None]*v,axis=1))
 return np.min(d,axis=0)
world=lambda p:(np.array(p)-[-63.2,46.5])*[76762.59317717304,-111161.08375388647]
out=[]
for pick in [404,537,554]:
 a=next(k for k in A['acceptedProof'] if k['tile']=='q031111'and k['i']==pick)
 b=next(k for k in B if k['tile']=='q031111'and k['i']==pick)
 p=next(k for k in P if k['tile']=='q031111'and k['i']==pick)
 assert b['old']['M']==b['next']['M']
 O,N=map(p3,[b['old'],b['next']]);o,n=map(roof,[O,N])
 c=Counter(edge_rows(N[n]));w=Counter(edge_rows(N[~n]))
 rim=[k for k,v in c.items() if v==1]
 assert len(rim)==6 and all(w[k]==1 for k in rim)
 xy=world(np.array(p['points'])[:,:2]);ground=world(p['footprint'])
 origin=np.asarray(b['old']['M'][12:15]);op=O[o].astype('d')+origin;np0=N[n].astype('d')+origin
 y0=np.array([phys(v,op)for v in xy]);y1=np.array([phys(v,np0)for v in xy])
 x0,z0=xy.T
 j0=project(np.c_[x0,y0,z0]);j1=project(np.c_[x0,y1,z0])
 exact=abs(np.asarray(p['points'])[:,2])
 # Sign of dated absolute Y already independently recognized in fit source.
 iy=np.quantile(abs(exact-y0),.90);iy1=np.quantile(abs(exact-y1),.90)
 assert abs(iy-a['before'])<.00002 and abs(iy1-a['after'])<.00002
 old_pts=np.unique(O.reshape(-1,3),axis=0)
 ns=np.unique(N.reshape(-1,3),axis=0)
 # Whole actual fitted seam includes two extra rim breaks. All old lower
 # pillars remain in the display geometry unmodified as previously observed.
 lowest=np.min(np.concatenate([O[o].reshape(-1,3),N[n].reshape(-1,3)],axis=0)[:,1])
 toes=old_pts[old_pts[:,1]<lowest-.1]
 assert len(toes)==4 and all(any(np.equal(k,ns).all(axis=1))for k in toes)
 dp=np.linalg.norm(j0-j1,axis=2);di=boundary(ground,xy)
 out.append({'owner':['q031111',pick],'actualStockNativeLikeWholeOriginalRoofAndWallsTriangles':len(O),'detachedOldShapeCompatibleCompleteModelTriangles':len(N),
  'wholeDetachedModelRimEdgesBitSharedWithOwnOriginalWallShapeEditedOnlyAtTop':len(rim),'unchangedOriginalToePWords':len(toes)*3,
  'originalAndCandidateActualTriangleHeldHeightP90M':[float(iy),float(iy1)],
  'modelSamplingAbsoluteDatumDifferenceM':a['datumDiff'],
  'heldRasterSupportsCount':len(di),'minHeldSampleDistanceInwardExactStockOutlineM':float(min(di)),
  'heldRasterSupportsAtStrictWholePerimeterCentres':0,'newCurrentMeasuredEaveOrOverhang':False,
  'atTwoRafsPredictedRealFullStockWindowSameXYMeanAndP90DisplacementPx':np.column_stack([dp.mean(axis=1),np.quantile(dp,.9,axis=1)]).tolist()})
print(json.dumps({'scope':'Physically closed detached model with same original wall foot; no installed physical walls or whole-rate truth.',
 'sourceSHA':{k:H((R/k).read_bytes())for k in ['clip-source-report.json','clip-source-report.json.faces.json','roof-holdout.json']},
 'roofGeometryContinuityIsNotMeasuredEaves':True,'candidate':out},indent=2))
