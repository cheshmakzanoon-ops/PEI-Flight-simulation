"""CPU attribution from archived matched old native positions, not a native owner color pass."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
D=Path(sys.argv[1]); source=D/'ROWS.json'
S=json.loads(source.read_bytes()); H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert S['wire']=='f85f4770827eb4dafbef690ce3b4bb6d47d59418676a09d6188f45bd4d187daa'
assert S['oldNativeReceipt']=='c8edec14ff7d30c046120dfacb969aac05a57dea987394623c69befcab6e6832'
assert all(q['bytesMatchNative'] for q in S['reported'])
raw=(D/'native.position').read_bytes(); assert len(raw)==28686*12
assert H(D/'native.position')=='c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf'
assert (D/'old.position').read_bytes()==raw
row=236
q=S['rows'][row];i,j=q['range']; assert [i,j]==[15333,15417]
assert len(q['rawPlan'])==10 and not any(q['flags'][k] for k in q['flags'] if k!='ringCount')
assert not any(q[k] for k in ['farm','home','observed','namedStation'])
p=np.frombuffer(raw,dtype='<f4').reshape((-1,3)).astype('f8')
anchors=np.array(S['aebCPUAnchor']);world=p+anchors
tri=world.reshape(-1,3,3); target=np.arange(i//3,j//3)
owned={}
for f in S['rows']:
 for z in range(*f['range'],3): owned[z//3]=f['id']
assert len(owned)==len(tri)
def mat(M):return np.array(M).reshape(4,4,order='F')
def frame(c):
 assert tuple(c['aebM'][12:15])==tuple(anchors)
 P=mat(c['plan']['P']);V=mat(c['plan']['V'])
 raw=(P@V@np.c_[world,np.ones(len(world))].T).T.reshape(-1,3,4)
 ndc=raw[:,:,:3]/raw[:,:,3:]
 return np.stack(((ndc[:,:,0]+1)*600.,(1-ndc[:,:,1])*380.,ndc[:,:,2]),axis=-1),raw
def samples(proj,raw):
 xy=proj[:,:,:2]; targetxy=xy[target]
 x0,y0=np.maximum(np.floor(targetxy.min(axis=(0,1))).astype(int),0)
 x1,y1=np.minimum(np.ceil(targetxy.max(axis=(0,1))).astype(int),[1200,760])
 if x0>=x1 or y0>=y1:return None
 width,height=x1-x0,y1-y0
 # Taking 5 exact CPU samples of the same pixel square is not claiming MSAA.
 chosen=[]
 for ox,oy in ((.5,.5),(.002,.002),(.998,.002),(.002,.998),(.998,.998)):
  z=np.full((height,width),np.inf);who=np.full((height,width),-1,dtype='i4')
  ids=np.where((raw[:,:,3]>0).all(axis=1)&(xy[:,:,0].min(axis=1)<x1)&(xy[:,:,0].max(axis=1)>x0)&
   (xy[:,:,1].min(axis=1)<y1)&(xy[:,:,1].max(axis=1)>y0))[0]
  XX,YY=np.meshgrid(np.arange(x0,x1)+ox,np.arange(y0,y1)+oy)
  for j in ids:
   x,y=xy[j,0]; a,b=xy[j,1]-xy[j,0]; c,d=xy[j,2]-xy[j,0]
   den=a*d-b*c
   if abs(den)<1e-12:continue
   u=((XX-x)*d-(YY-y)*c)/den
   v=((YY-y)*a-(XX-x)*b)/den
   value=proj[j,0,2]+(proj[j,1,2]-proj[j,0,2])*u+(proj[j,2,2]-proj[j,0,2])*v
   hit=(u>=0)&(v>=0)&(u+v<=1)&(value<z)
   who[hit]=j;z[hit]=value[hit]
  chosen.append(who)
 fulls=np.stack(chosen)
 eligible=(fulls>=target[0])&(fulls<=target[-1])
 by=np.sum((fulls==fulls[0]).all(axis=0)&eligible.all(axis=0))
 faces={}
 for k in range(10):
  out=i//3+k*2
  v=((fulls==out)|(fulls==out+1)).all(axis=0)
  faces[str(k)]=int(v.sum())
 return (int(eligible[0].sum()),int(eligible.all(axis=0).sum()),int(by),faces,[int(x0),int(y0),int(x1),int(y1)])
cuts=[]
for c in S['reported']:
 p2,raw=frame(c)
 closedSides=[int(len(target)) for axis in range(2) if ((raw[target][:,:,axis]-raw[target][:,:,3])>0).all() or ((raw[target][:,:,axis]+raw[target][:,:,3])<0).all()]
 score=samples(p2,raw) if not closedSides else None
 cuts.append(dict(cut=c['cut'],actualDistanceM=c['distance'],historicallyObservedWorldOnly=True,
  AEBOnlyCenter=score[0] if score else 0,AEBOnlyFiveWitness=score[1] if score else 0,AEBOnlySameTriangle=score[2] if score else 0,
  AEBOnlyFiveWitnessByClosedSide=score[3] if score else {},
  projectedBounds=score[4] if score else None,allExactTargetTrisOffOneHomogeneousSide=bool(closedSides),
  oldImagePNG=c['rawRGBAImage']['sha256']))
def dist(v,a,b):
 u=b-a; n=float(u@u)
 x=min(1,max(0,float((v-a)@u)/n)) if n else 0
 return float(np.hypot(*(v-a-u*x))),a+u*x
def cross(a,b):return float(a[0]*b[1]-a[1]*b[0])
def between(a,b,q):
 return max(a,b)+1e-8>=q>=min(a,b)-1e-8
def crossed(a,b,c,d):
 t=cross(b-a,d-c)
 if abs(t)<1e-8:
  return abs(cross(c-a,b-a))<1e-8 and ((all(between(a[j],b[j],c[j]) for j in range(2))) or (all(between(a[j],b[j],d[j]) for j in range(2))))
 x=cross(c-a,d-c)/t;y=cross(c-a,b-a)/t
 return 0<=x<=1 and 0<=y<=1
def edges(a):return list(zip(a,np.roll(a,-1,axis=0)))
def dpoly(a,b):
 A,B=edges(a),edges(b)
 if any(crossed(a,b,c,d) for a,b in A for c,d in B):return 0.0
 def inside(q,p):
  return sum((a[1]>q[1])!=(b[1]>q[1]) and q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0] for a,b in edges(p))%2
 if inside(a[0],b) or inside(b[0],a):return 0.
 return min(min(dist(x,u,v)[0] for x in a for u,v in B),min(dist(x,u,v)[0] for x in b for u,v in A))
ring=world[np.arange(i,i+60,6)][:,[0,2]]
roadAnchor=np.array(S['reported'][0]['roadM'][12:15])
road=(np.fromfile(D/'native.road',dtype='<f4').reshape(-1,3).astype('f8')+roadAnchor).reshape(-1,3,3)[:,:,[0,2]]
road=road[((road.min(axis=1)<ring.max(axis=0)+45)&(road.max(axis=1)>ring.min(axis=0)-45)).all(axis=1)]
minRoad=min(dpoly(ring,t) for t in road)
NRN=np.array(next(t['points'] for t in S['roads'] if t['ordinal']==3760))
normal=np.fromfile(D/'old.normal',dtype='<f4').reshape(-1,3)
roles=[]
for k,(a,b) in enumerate(edges(ring)):
 m=(a+b)*.5
 d,point=min((dist(m,x,y) for x,y in zip(NRN,NRN[1:])),key=lambda x:x[0])
 n=normal[i+6*k,[0,2]]
 roles.append(dict(side=k,span=[i+6*k,i+6*k+6],lengthM=float(np.linalg.norm(b-a)),NRNMidpointDistanceM=d,
  NRNOutwardCos=float(n@(point-m)/d)))
other=[]
for r in S['rows']:
 if r['id']==row:continue
 b=np.array(r['rawPlan'],dtype='f8').reshape(-1,2)
 if len(b)<3 or not(((b.min(axis=0)<ring.max(axis=0)+45)&(b.max(axis=0)>ring.min(axis=0)-45)).all()):continue
 other.append((dpoly(ring,b),r['id']))
near=sorted(other)[:3]
area=sum(cross(u,v) for u,v in edges(ring))*.5
notes={'scope':'Private CPU visible source selection from preserved old stereo positions, no semantic source identity/current property/visibility qualification',
 'tile':'q032122','ordinal':row,'stockRange':[i,j],'stockWallCount':10,'stockCapTriCount':8,
 'stockWholeNativeP':H(D/'native.position'),'oldNatives':S['oldNativeReceipt'],'roadNativeP':H(D/'native.road'),
 'feature':q['featureSHA256'],'oldTopoPlanAreaM2':abs(area),'stockToeRangeM':float(np.ptp(world[np.arange(i,i+60,6),1])),
 'nearestOldRoadTriangleM':minRoad,'oldRoadTriConsideredNear':len(road),'nearestOtherOldAEBRows':[{'distanceM':a,'ordinal':k} for a,k in near],
 'streetwardPrimary':8,'heroFaces':[5,3],'visibleCornerReturn':7,'nearestNRNRawOrdinal':3760,
 'roadSides':roles,'pureNativeRolesEstablished':False,'onlyAEBProjectedTrials':cuts}
assert notes['nearestOldRoadTriangleM']>5 and roles[8]['NRNOutwardCos']>.99
assert all(x['AEBOnlyFiveWitnessByClosedSide'].get('5',0)>600 for x in cuts[:2])
assert cuts[2]['allExactTargetTrisOffOneHomogeneousSide']
print(json.dumps(notes,indent=2))
