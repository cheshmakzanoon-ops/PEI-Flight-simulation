"""Detached CPU projection in archived actual Chase eyes; no non-q ground/foliage, device, or integration claim."""
import sys,json,numpy as np
from collections import defaultdict
q=json.load(sys.stdin)
def ip(m):return np.array(m).reshape(4,4,order='F')
F=lambda x:np.array(x,dtype=np.float64).reshape(-1,3)
A=F(q['old']);B=F(q['candidate']);model=np.array(q['model']);anchor=np.array(q['anchor'])
labels=np.zeros((len(A)//3,),np.int32)
for j,(l,r) in enumerate(q['spans'],1):labels[l//3:r//3]=j
roles={'wall':1,'rim':2,'head':3,'end':4,'ledge':5,'back':6,'panel':7,'glass':8}
M=[(e['role'],e['face'],e['opening']) for e in q['parts']]
survey=[]
bcode=np.zeros((len(B)//3,),np.int32)
for j,e in enumerate(q['parts']):
 bcode[e['start']//3:e['end']//3]=10+j
# Five ray samples per pixel are CPU only; scene excludes everything outside signed q1333.
offset=np.array([[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[0,0]])
def rast(parts,extent):
 w,h=extent;z=np.full((5,h,w),np.inf);ids=np.full((5,h,w),-1,dtype=np.int16)
 for verts,roles in parts:
  for P,role in zip(verts,roles):
   if np.any(~np.isfinite(P)):raise AssertionError('nonfinite P')
   X,Y,Z,W=P.T
   d=np.array([W+X,W-X,W+Y,W-Y,W+Z,W-Z])
   if np.any(np.all(d<0,axis=1)):continue
   if np.min(W)<=0:
    # Deliberately fail if the visible owner has a near straddler in this finite closed scout.
    raise AssertionError('unknown potentially onscreen near crossing')
   X=(X/W+1)*w/2;Y=(1-Y/W)*h/2
   aa=(X[1]-X[0])*(Y[2]-Y[0])-(Y[1]-Y[0])*(X[2]-X[0])
   if aa>=-1e-10:continue
   x0=max(0,int(np.floor(X.min())));x1=min(w,int(np.ceil(X.max())))
   y0=max(0,int(np.floor(Y.min())));y1=min(h,int(np.ceil(Y.max())))
   if x1<=x0 or y1<=y0:continue
   sx=np.arange(x0,x1)+.5; sy=np.arange(y0,y1)+.5
   U=sx[None,None,:]+offset[:,0,None,None];V=sy[None,:,None]+offset[:,1,None,None]
   b=((U-X[0])*(Y[2]-Y[0])-(V-Y[0])*(X[2]-X[0]))/aa
   c=((X[1]-X[0])*(V-Y[0])-(Y[1]-Y[0])*(U-X[0]))/aa
   a=1-b-c
   m=(a>=-1e-12)&(b>=-1e-12)&(c>=-1e-12)
   with np.errstate(divide='ignore',invalid='ignore'):D=1/(a/W[0]+b/W[1]+c/W[2])
   zs=z[:,y0:y1,x0:x1]; out=ids[:,y0:y1,x0:x1]
   ok=m&(D<zs);zs[ok]=D[ok];out[ok]=role
 return ids
def group(A):
 B=A.copy()
 for j,(role,face,op) in enumerate(M):
  B[A==j+10]=(face+1)*10+roles[role]
 return B

for i,r in enumerate(q['eyes']):
 P=ip(r['P']); V=ip(r['V']);w,h=r['sizes']
 Q=np.eye(4);Q[:3,3]=model
 C=Q.copy();C[:3,3]+=anchor
 def emit(a,m,fp=False):
  aa=np.c_[a,np.ones(len(a))]
  if fp:
   mat=(V@m).astype(np.float32)
   return ((aa.astype(np.float32)@mat.T)@P.astype(np.float32).T).astype(np.float64)
  return (P@V@m@aa.T).T
 def clip(a):
  c=emit(F(a),C)
  return (c[:,:2]/c[:,3,None]*[1,-1]+1)*[w/2,h/2]
 stat=[]
 for e in q['chart']:
  s=clip(e['mouth']);p=clip(e['p'])
  stat.append(dict(role=e['role'],depthM=e['depth'],projectedMouthBBoxWidthPx=float(np.ptp(s[:,0])),projectedMouthBBoxHeightPx=float(np.ptp(s[:,1])),
                   displacementOfInteriorPointPx=float(np.linalg.norm(p[1]-p[0]))))
 g=np.ones((len(A)//3),bool);g[labels>0]=False
 v0,v1=[],[]
 for fp in (False,True):
  old=emit(A,Q,fp).reshape(-1,3,4);new=emit(B,C,fp).reshape(-1,3,4)
  v0.append(rast([(old,labels)],r['sizes']))
  v1.append(group(rast([(old[g],labels[g]),(new,bcode)],r['sizes'])))
 rolesLive=[]
 for face in range(1,3):
  same=(v0[0]==face).all(0)&(v0[1]==face).all(0)
  py,px=np.nonzero(same)
  oldBox=[int(px.min()),int(py.min()),int(px.max())+1,int(py.max())+1]
  far=[]
  for box in q['protectiveRoofBoxes'][i]:
   assert oldBox[0]>box[2] or oldBox[2]<box[0] or oldBox[1]>box[3] or oldBox[3]<box[1],(oldBox,box)
   far.append(box)
  breakdown={}
  for role,k in roles.items():
   m=(v1[0]==face*10+k).all(0)&(v1[1]==face*10+k).all(0)&same
   breakdown[role]=int(m.sum())
  structural=(np.isin(v1[0],face*10+np.array([2,3,4,5])).all(0)&np.isin(v1[1],face*10+np.array([2,3,4,5])).all(0)&same)
  rolesLive.append(dict(face=face-1,oldClosedSquares=int(same.sum()),oldApertureBounds=oldBox,refusedAndProtectedRoofsDisjoint=far,
                         allRevealsClosedSquares=int(structural.sum()),materialClosedSquares=breakdown))
 survey.append(dict(virtualTravelM=r['travel'],size=r['sizes'],bayProjectedMetersToPixels=stat,facadeGeometryOnly=rolesLive))
print(json.dumps(dict(scope='CPU-only five-ray pixel footprint, both f64 and float32 local model-view/projection, exact archived Chase eyes and signed tile opacity only. No current HUD, ground, tree, aircraft, live native qualification or optical/lighting claim.',frames=survey),indent=2))
