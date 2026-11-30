"""Signed source-only Souris shell and terrain continuity. No renderer or geometry writer."""
import json,sys,math,hashlib
from pathlib import Path
import numpy as np
D=Path(sys.argv[1]); lock=json.loads(Path('DESIGN-SCOPE.json').read_text())
src=json.loads((D/'ROWS.json').read_text());f=json.loads((D/'FLOOR-ROAD.json').read_text())
H=lambda p:hashlib.sha256((D/p).read_bytes()).hexdigest()
row=src['rows'][lock['row']];a,b=lock['oldSpan']
assert row['range']==[a,b] and len(row['sourcePlan'])==6
assert not any(row[k] for k in ['reservedNamed','signedSurvey','farm','home','tone','neutralRoster','hasOldTownWallLane'])
assert not any(v for k,v in row['flags'].items() if k!='ringCount')
assert H('q.position')=='147766e2211c88bfcfbf2ffccbbb652b2ae8031adf9a249847658ec25723cacd'
assert H('q.index')=='0c77660bb3d009ed83d18c28328a1c8535e6d43fa8ad8fe1b61c3092f771e731'
assert H('q.topFlag')=='5ccbd1960a79bb3063f462165e58d6f1bc31f6e2c51cb422b7e17543fb5cf5bc'
v=np.fromfile(D/'q.position','<f4').reshape(-1,3).astype('f8');E=np.fromfile(D/'q.index','<u2').reshape(-1,3)
assert np.array_equal(np.r_[0:6957,7005:len(v)],E.ravel())
targets=np.where((E[:,0]>=a)&(E[:,0]<b))[0];assert len(targets)==16
assert f['floorTile']=='27-14' and f['road']['id']=='14,3' and f['road']['count']==8424
roads=np.fromfile(D/'road.position','<f4').reshape(-1,3).astype('f8')
assert H('road.position')=='1a19b242a331db7f24f31002f19bd7b83f72f1c41239ff9cc0a44a7f1664a54c'
rp=np.array(f['road']['M'][12:15])
assert H('floor.position')==f['terrainReceipt'][0]['P']=='55d795287b359d6e3ae29b6c25ec279c092a6179a532953137ffc2f721bf4914'
assert H('floor.index')==f['terrainReceipt'][0]['E'] and H('floor.uv')==f['terrainReceipt'][0]['UV']
F=np.fromfile(D/'floor.position','<f4').reshape(-1,3).astype('f8');FE=np.fromfile(D/'floor.index','<u2').reshape(-1,3)
rowFromMedian=np.array(src['frames'][0]['exactNativeWorld'][12:15]);world=v+rowFromMedian
G=world[np.arange(a,a+36,6)][:,[0,2]]
y0=v[np.arange(a,a+36,6),1].min()
W=world
def pairs(r):return zip(r,np.roll(r,-1,axis=0))
def dist(p,a,b):
 q=b-a;k=q@q;v=min(1,max(0,((p-a)@q)/k)) if k else 0
 return float(np.linalg.norm(p-a-v*q)),a+v*q
def cross(a,b):return float(a[0]*b[1]-a[1]*b[0])
def crosses(a,b,c,d):
 n=cross(b-a,d-c)
 if abs(n)<1e-10:
  return abs(cross(c-a,b-a))<1e-10 and (any(np.all((q>=np.minimum(a,b))&(q<=np.maximum(a,b)))for q in (c,d))
   or any(np.all((q>=np.minimum(c,d))&(q<=np.maximum(c,d)))for q in (a,b)))
 return 0<=cross(c-a,d-c)/n<=1 and 0<=cross(c-a,b-a)/n<=1
def overlap(a,b):
 A,B=list(pairs(a)),list(pairs(b))
 if any(crosses(a,b,c,d) for a,b in A for c,d in B):return True
 contains=lambda p,w:sum((a[1]>p[1])!=(b[1]>p[1]) and p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0] for a,b in pairs(w))%2
 return contains(a[0],b) or contains(b[0],a)
def polyDist(a,b):
 if overlap(a,b):return 0.0
 return min(min(dist(p,u,v)[0] for p in a for u,v in pairs(b)),min(dist(q,u,v)[0] for q in b for u,v in pairs(a)))
r=(roads+rp).reshape(-1,3,3)[:,:,[0,2]]
r=r[((r.min(axis=1)<G.max(axis=0)+40)&(r.max(axis=1)>G.min(axis=0)-40)).all(axis=1)]
minRoad=min(polyDist(G,t) for t in r);assert minRoad>4
near=[]
for q in src['rows']:
 if q['i']==50:continue
 r0=np.array(q['sourcePlan']).reshape(-1,2)
 if len(r0)<3 or not((r0.min(axis=0)<G.max(axis=0)+50)&(r0.max(axis=0)>G.min(axis=0)-50)).all():continue
 near.append((polyDist(G,r0),q['i']))
near=sorted(near)
assert len(near)>0 and near[0][0]>4
rows=[]
r0=np.array(next(q['points'] for q in src['roads'] if q['ordinal']==lock['rawOldStockRoadOrdinal']))
for i,(x,y) in enumerate(pairs(G)):
 mid=(x+y)*.5;t=y-x;t/=np.linalg.norm(t);n=np.array([t[1],-t[0]])
 d,foot=min((dist(mid,a,b) for a,b in zip(r0,r0[1:])),key=lambda x:x[0])
 rows.append({'side':i,'oldWidthM':float(np.linalg.norm(x-y)),'midToNRNM':d,'outwardAlignmentToNRN':float(n@(foot-mid)/d)})
assert rows[3]['outwardAlignmentToNRN']>.86 and rows[3]['midToNRNM']<15
counts=[];source=np.c_[world,np.ones(len(world))]
for C in src['frames']:
 m=lambda a:np.array(a).reshape(4,4,order='F')
 q=((m(C['P'])@m(C['V']))@source.T).T
 q0=q[:,:3]/q[:,3:4]
 qq=np.stack(((q0[:,0]+1)*540,(1-q0[:,1])*350,q0[:,2]),axis=1)[E]
 z=qq[targets,:,:2];low=np.maximum(np.floor(z.min(axis=(0,1))).astype(int),0);high=np.minimum(np.ceil(z.max(axis=(0,1))).astype(int),[1080,700])
 i,j=low;u,v1=high;shape=(v1-j,u-i)
 X0,Y0=np.meshgrid(np.arange(i,u),np.arange(j,v1))
 close=[]
 for ox,oy in [(0.5,0.5),(.002,.002),(.002,.998),(.998,.002),(.998,.998)]:
  depth=np.full(shape,np.inf);who=np.full(shape,-1,dtype='i4');X=X0+ox;Y=Y0+oy
  eligible=((q[E,3]>0).all(axis=1)&(qq[:,:,:2].max(axis=1)>low).all(axis=1)&(qq[:,:,:2].min(axis=1)<high).all(axis=1))
  for k in np.where(eligible)[0]:
   p,x,y=qq[k]; U=x-p;V=y-p;t=U[0]*V[1]-U[1]*V[0]
   if abs(t)<1e-13:continue
   a1=((X-p[0])*V[1]-(Y-p[1])*V[0])/t
   b1=((Y-p[1])*U[0]-(X-p[0])*U[1])/t
   c1=p[2]+a1*U[2]+b1*V[2]
   good=(a1>=0)&(b1>=0)&(a1+b1<=1)&(c1<depth)
   depth[good]=c1[good];who[good]=E[k,0]
  for d in C['hud']:
   l,t,r,b0=d['rect']
   who[(X0<r)&(X0+1>l)&(Y0<b0)&(Y0+1>t)]=-1
  who[Y0>=677]=-1
  close.append(who)
 smp=np.stack(close);inside=((smp>=a)&(smp<b)).all(axis=0);walls={}
 for k in range(6):walls[str(k)]=int(((smp>=a+k*6)&(smp<a+(k+1)*6)).all(axis=0).sum())
 counts.append({'cut':C['cut'],'d':C['d'],'archivedImage':C['sourcePNG'],'sourcePureOwnerFive':int(inside.sum()),'wallsFive':walls,'projectedBox':[int(i),int(j),int(u),int(v1)],'notNativeRole':True})
assert all(c['sourcePureOwnerFive']>4600 and c['wallsFive']['4']>550 and c['wallsFive']['3']>175 for c in counts[:2])
# Ground clipping in the original signed wall's local plane. Exact regular mesh
# indices from the live-style CPU source; no raster or actual live-floor authority.
mx=lock['entryStationM'];w=lock['entryWidthM'];L=mx-w/2+lock['thresholdLXOutM'][0];R=mx+w/2+lock['thresholdLXOutM'][1]
d0=lock['entryDepthM'];d1=lock['outerThresholdSupportM']
def clip(tr,P):
 outY=[];ids=[];area=0.;l,r,b,t=P
 found=np.where((tr[:,:,0].max(axis=1)>=l)&(tr[:,:,0].min(axis=1)<=r)&(tr[:,:,2].max(axis=1)>=b)&(tr[:,:,2].min(axis=1)<=t))[0]
 for i in found:
  v=list(tr[i])
  for idx,y,s in [(0,l,1),(0,r,-1),(2,b,1),(2,t,-1)]:
   out=[]
   for a,b0 in zip(v,v[1:]+v[:1]):
    ax=s*(a[idx]-y);bx=s*(b0[idx]-y)
    if ax>=0:out.append(a)
    if (ax>=0)!=(bx>=0):out.append(a+(b0-a)*ax/(ax-bx))
   v=out
  ar=.5*abs(sum(a[0]*b0[2]-a[2]*b0[0] for a,b0 in zip(v,v[1:]+v[:1])))
  if ar>1e-12:
   area+=ar;ids.append(int(i));outY.extend(p[1] for p in v)
 assert abs(area-(r-l)*(t-b))<1e-10
 return dict(faces=ids,areaM2=area,Y=[min(outY),max(outY)])
checks=[]
o=a+lock['entrySide']*6
for tag,chk in zip(('520','534','536','561'),f['terrainReceipt']):
 assert chk['cut']==tag and chk['reserveFromTileRimM']>100 and chk['minDatedDryDistanceM']>100
 for name in ['CPU64','F32World']:
  ty=lambda x:x if name=='CPU64' else x.astype('f4').astype('f8')
  b1=ty(F+ty(np.array(chk['M'][12:15])));ab=ty(v[[o+5,o]]+ty(rowFromMedian))
  X=ab[:,[0,2]];e=X[1]-X[0];e/=np.linalg.norm(e);z=np.array([-e[1],e[0]])
  U=b1[:,[0,2]]-X[0];mesh=np.c_[U@e,b1[:,1]-y0,U@z][FE]
  worlds=[clip(mesh,(L-eps,R+eps,-eps,d1+eps)) for eps in lock['thresholdOverflowCases']]
  whole=clip(mesh,(L,R,-d0,d1))
  checks.append({'cut':tag,'world':name,'entirePadAndF32Reserve':worlds,'includingDoorRecess':whole})
base=max(t['entirePadAndF32Reserve'][-1]['Y'][1] for t in checks)
groundLow=min(t['entirePadAndF32Reserve'][-1]['Y'][0] for t in checks)
bM=math.ceil((base+lock['targetThresholdNominalMinimumM'])*200)/200
skinHeight=math.ceil((bM-groundLow+lock['targetFootPositiveBurialM']+lock['entryBevelM'])*1000)/1000
toe=w0=abs(max(v[np.arange(a,a+36,6),1])-y0)
notes={'scope':'Ordinary 50 detached source-and-geometry authority only. Standard N112 recreates virtual older terrain, not native floor, as-built entry, current view or install.',
 'row':50,'nativeAebP':H('q.position'),'nativeAebE':H('q.index'),'nativeAebRoof':H('q.topFlag'),'signedRoadReconstruction':f['road'],
 'distanceOldSourceRoadTriM':minRoad,'closestOtherSourceRowMAndOrdinal':near[0],'frontAndReturnGeometry':rows,
 'fourArchivedEyeForecasts':counts,'virtualGrade':{'scope':f['scope'],'tile':f['floorTile'],'P':H('floor.position'),'E':H('floor.index'),'UV':H('floor.uv'),
 'checks':checks,'lockedSillM':bM,'nominalHeadM':round(bM+2.155,3),'thresholdFaceHeightM':skinHeight,
 'worstBevelTopClearanceM':bM-lock['entryBevelM']-base,'fullOuterFootMinimumBurialM':groundLow-(bM-skinHeight+lock['entryBevelM']),
 'minDatedDryDistanceM':min(z['minDatedDryDistanceM'] for z in f['terrainReceipt']),
 'shortestToeDepthM':toe},'noFreshBrowser':True}
print(json.dumps(notes,indent=2))
