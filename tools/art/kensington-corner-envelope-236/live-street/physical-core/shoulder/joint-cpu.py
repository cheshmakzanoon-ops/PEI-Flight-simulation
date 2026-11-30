"""Compare two real proposed native mesh coordinate systems; no GL acts."""
from pathlib import Path
from hashlib import sha256
import json,numpy as n,sys
root=Path(sys.argv[1]);f=json.loads(Path('FIT.json').read_bytes());q=json.loads((root/'ROAD-ABI.json').read_bytes());R=Path(sys.argv[2])
v=json.loads(R.read_bytes());assert sha256(R.read_bytes()).hexdigest()==f['v9']
raw=(root/'physical-position.bin').read_bytes()
assert sha256(raw).hexdigest()==q['hashes']['physical-position.bin']
P=n.frombuffer(raw,'<f4').reshape(-1,3)
orig=n.array(f['geometryTransform']['historicalOrigin']);rot=n.array(f['geometryTransform']['basis'])
road=n.array(q['roadMatrix'])[12:15]
ground=n.array([-33511.66958390932,0,6568.609494547921])
Q=n.array(v['visual']['pose']);p=Q[:16].reshape(4,4,order='F');s=Q[16:].reshape(4,4,order='F')
def tx(a):
 out=n.eye(4);out[:3,3]=a;return out
def screen(z):return z[:2]/z[3]*[600,380]
def rounded(x):return n.array(x,dtype='<f4')
out=[]
for side in f['sides']:
 for u in side['rail']:
  w=rot@n.array(u,dtype='d')+orig
  k=n.argmin(n.linalg.norm(P.astype('d')+road-w,axis=1));actual=P[k]
  floor=rounded(rot@rounded(u).astype('d')+orig-ground)
  worldR=actual.astype('d')+road;worldG=floor.astype('d')+ground
  glR=rounded(actual+rounded(road));glG=rounded(floor+rounded(ground))
  z0=rounded(p)@rounded(s@tx(road))@n.r_[actual,n.float32(1)]
  z1=rounded(p)@rounded(s)@(rounded(tx(ground))@n.r_[floor,n.float32(1)])
  # Pure arithmetic illustration, not a baked / authorized displacement.
  Gref=rounded(glR-rounded(ground));match=bool(n.array_equal(rounded(Gref+rounded(ground)),glR))
  row=dict(sign=side['sign'],stationM=u[2],closestRoadVertex=int(k),
    roadNativeLocal32=actual.tolist(),candidateGroundNativeLocal32=floor.tolist(),
    cpuSeparateModelPhysicalDeltaM=float(n.linalg.norm(worldR-worldG)),
    simulatedF32WorldDeltaM=float(n.linalg.norm(glR-glG)),
    oneSequentialFloat32ProjectionDeltaPx=float(n.linalg.norm(screen(z0)-screen(z1))),
    roadWorldWordMatchPossibleByMillimetricTopOnlySnap=match,
    proposedSnapNotAppliedMaxLocalDeltaM=float(n.linalg.norm(Gref-floor)))
  assert row['cpuSeparateModelPhysicalDeltaM']<.00025,row
  out.append(row)
print(json.dumps(dict(scope='Closed original detached shared rail compared to explicit proposed road/ground anchors, with one hypothetical sequential F32 math order. Actual WebGL clip arithmetic and seam pixels are not yet qualified.',
 nativeV9Pose=v['visual']['poseSHA256'],proposalRoadPositions=q['hashes']['physical-position.bin'],matches=out,
 maxCpuPhysicalDeltaM=max(x['cpuSeparateModelPhysicalDeltaM']for x in out),
 maxSeparateNativeModelFloat32WorldDeltaM=max(x['simulatedF32WorldDeltaM']for x in out),
 maxOneF32ProjectionDifferencePx=max(x['oneSequentialFloat32ProjectionDeltaPx']for x in out),
 allCanSnapButNoGeometryChanged=all(x['roadWorldWordMatchPossibleByMillimetricTopOnlySnap']for x in out)),indent=2))
