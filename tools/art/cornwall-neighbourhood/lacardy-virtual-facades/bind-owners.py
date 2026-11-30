"""Exact signed detached owner/polygon attributes plus older real terrain grade along faces."""
from pathlib import Path
import sys,gzip,json,hashlib
import numpy as np
P=Path(sys.argv[1]);E=Path(sys.argv[2])
H=lambda a:hashlib.sha256(a).hexdigest()
Q=lambda p,h: json.loads(ok(p,h))
def ok(p,h):
 b=p.read_bytes();assert H(b)==h,(p,H(b));return b
found=Q(P/'WALL-FORECAST.json','b76e2e51af48d9bfb92ae1bec08a75acae6ce550dbcebc48be2c93918d299e95')
street=Q(P/'MAP-JOIN.json','81bb97d17bf283240e7c062253ea95a8dbe63b79c5a6219e5995a98753c74895')
world=json.loads(gzip.decompress(ok(P/'WORLD.json.gz','0d29c95c86b29b22426401767b70228c0a68dc138a4f1bb425c1a7d98bfdfcf4')))
assert len(street['nominatedRoadLineRoles'])==1 and street['nominatedRoadLineRoles'][0]['ordinal']==2129
man=ok(E/'SOURCE.sha256','b257a3605bc1e7564b2b2abd4161349d6daa9aa95ec3acad851adb7d719c1ac1').decode()
pin=next(r.split()[0]for r in man.splitlines()if r.endswith('  EMITTED-BROWSER.json'))
raw=Q(E/'EMITTED-BROWSER.json',pin)
old=world['receiver'];g=np.asarray(old['P']).reshape(-1,3)+np.asarray(old['M'])[12:15]
idx=np.asarray(old['E']).reshape(-1,3);gi=g[idx]
rawLanes={}
for k,n in raw['lanes']['old'].items():
 b=gzip.decompress(ok(E/'payload-browser'/n['file'],n['packedSHA256']))
 assert H(b)==n['rawSHA256']==world['bindings']['lanes'][k]
 rawLanes[k]=np.frombuffer(b,'u1'if n['type']=='Uint8Array'else'<f4').reshape(-1,n['size'])
def ground(P):
 # intersection of the whole old one-dimensional facade toe with every
 # actual recorded seamed terrain triangle; no SRTM, sampling guess or art.
 offset=np.asarray(world['model'])[12:15]
 line=P[[0,5]]+offset
 X=line[:,[0,2]]
 tri=gi[:,:,[0,2]]
 mask=((tri.max(axis=1)>=X.min(0))&(tri.min(axis=1)<=X.max(0))).all(1)
 rows=[]
 for i in np.flatnonzero(mask):
  v=tri[i]
  m=np.c_[(v[1]-v[0]),(v[2]-v[0])]
  assert abs(np.linalg.det(m))>.18
  b=np.linalg.solve(m,(X.T-v[0,:,None])).T
  lam=np.c_[1-b.sum(axis=1),b]
  a=lam[0];d=lam[1]-a
  x0,x1=0.,1.
  for u,s in zip(a,d,strict=True):
   if abs(s)<1e-14:
    if u< -1e-12:x0,x1=1.,0.
    continue
   a0=-u/s
   if s>0:x0=max(x0,a0)
   else:x1=min(x1,a0)
  if x1-x0<=1e-10:continue
  yy=(a+np.r_[[x0],[x1]][:,None]*d)@gi[i,:,1]
  stock=np.interp([x0,x1],[0,1],line[:,1])
  rows.append({'floorTriangle':int(i),'closedOldWallLineT':[float(x0),float(x1)],
   'groundWorldY':yy.tolist(),'existingBuryAboveStockToeM':(yy-stock).tolist()})
 rows.sort(key=lambda q:q['closedOldWallLineT'])
 assert rows and abs(rows[0]['closedOldWallLineT'][0])<1e-8 and abs(rows[-1]['closedOldWallLineT'][1]-1.)<1e-8
 assert all(abs(a['closedOldWallLineT'][1]-b['closedOldWallLineT'][0])<1e-7 for a,b in zip(rows[:-1],rows[1:]))
 trace=[v for x in rows for v in x['existingBuryAboveStockToeM']]
 assert min(trace)>0
 return {'historicalOldGroundNotFreshNative':True,'closedSameReceiverNativeFacets':rows,'burialMinMaxM':[min(trace),max(trace)],
  'maxAbsoluteGroundY':max(y for x in rows for y in x['groundWorldY'])}
picks=[r for r in found['rows']if r['passesBothConservative']]
expect=[(71,0,[4935,4941]),(85,2,[5799,5805])]
assert [(x['i'],x['streetFace'],x['vertexSpan'])for x in picks]==expect
protected=[s['old']['row']for s in raw['affectedRoles']]
out=[]
for q in picks:
 s,e=q['vertexSpan'];p=rawLanes['position'][s:e]
 assert all(e<=a or s>=b for a,b in protected)
 lane={k:v[s:e].reshape(-1).tolist()for k,v in rawLanes.items()}
 assert all(H(v[s:e].tobytes())==q['rawSixLaneSha'][k]for k,v in rawLanes.items())
 ifo=next(f for f in world['eligible']if f['id']==q['i'])
 side=next(f for f in ifo['walls']if f['edge']==q['streetFace'])
 assert np.array_equal(np.asarray(side['stockFaceP']).reshape(-1,3),p)
 g0=ground(p.astype('d'))
 leg={k:q[k]for k in ('i','streetFace','vertexSpan','virtualWholeRow','stockHeightFromWireM','stockFaceWidthM','stockRoofShape',
   'sourceRoad','rawSixLaneSha','actualPoseForecastPairs')}
 ring=ifo['footprintWGS84']; a0=ifo['originalFullRow'][0]; plan=[rawLanes['position'][a0+k*6,[0,2]].tolist()for k in range(len(ring))]
 leg.update(old=lane,wholeStockPlanLocalXZ=plan,historicalFloor=g0,oldToeY=[float(p[0,1]),float(p[5,1])],oldWallTopY=float(p[1,1]),typedLocalWholeExtentM=float(np.linalg.norm(p[5,[0,2]].astype('d')-p[0,[0,2]])))
 out.append(leg)
print(json.dumps({'scope':'Only two intact ordinary stock virtual front wall quads. No geography placement, current architectural certification, roof/return replacement or active material.',
 'atlasId':'q031111','oldWholeLaneSha':world['bindings']['lanes'],'verifiedStockFlightReceipt':found['bindings']['packet'],
 'oldSignedAtlasWire':world['bindings']['wire'],'historicalRoad':street['nominatedRoadLineRoles'][0],
 'residentialTypeExactMatch':False,'oldWallPeerAndRoofRowsProtected':protected,
 'historicalTerrain':{'P':old['OldP'],'E':old['OldE'],'fixedReceiverDoesNotAuthorizeCurrentNativeGrade':True},
 'owners':out},indent=2))
