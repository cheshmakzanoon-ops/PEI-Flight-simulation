"""Independent stock-owned frame/ground source only; no images or renderer."""
from pathlib import Path
from hashlib import sha256
from osgeo import ogr
import json, math, sys
import numpy as np
fixturePath,r,d,base,fr=map(Path,sys.argv[1:6])
H=lambda b:sha256(b).hexdigest()
def good(p,s):
 b=p.read_bytes();assert H(b)==s,(p,H(b));return b
def js(p,s):return json.loads(good(p,s))
fixture=js(fixturePath,'e6c3ff58669adc4d1c853efd053031b02e0990cd70fa29531a5ce24e08010b4f')
photo=js(r,fixture['stockPortReceipt'])
raw=js(d/'ROWS.json','3f7caeb166ef84fbc8ab6006c852b00af7db6250f4a9d571e3f5190cdb29b083')
p=np.frombuffer(good(d/'old.position',fixture['oldPosition']),'<f4').reshape(-1,3).astype('d')
cap=np.frombuffer(good(d/'old.topFlag',raw['oldLanes']['topFlag']['sha']),'<f4')
facade=np.frombuffer(good(d/'old.facadeStyle',raw['oldLanes']['facadeStyle']['sha']),'u1')
oldcol=np.frombuffer(good(d/'old.color',raw['oldLanes']['color']['sha']),'<f4').reshape(-1,3).astype('d')
assert len(p)==28686
assert raw['wire']==fixture['sourceWire']
assert raw['issuedAtlas']==fixture['exactOldIndexAtlas']
G=dict(P='bad335ec0dbf24b60b78439d60bf3ee278ffbc46946012942436699009e0c98b',
 E='33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa')
P=np.frombuffer(good(base/'ground-position.bin',G['P']),'<f4').reshape(-1,3).astype('d')+[-33511.66958390932,0,6568.609494547921]
E=np.frombuffer(good(base/'ground-index.bin',G['E']),'<u2').reshape(-1,3)
fromreceipt=js(fr,'495ca5363c45701ce672e5ceff5892652add8b8bed8021a1ada46938004b5436')
assert next(x for x in fromreceipt['nativeCuts']['235']['cpuCoowners'] if x['owner']=='ground:10-12')['M'][12:15]==[-33511.66958390932,0,6568.609494547921]
npg=P[E];XZ=npg[:,:,[0,2]];xlo=XZ.min(axis=1);xhi=XZ.max(axis=1)
ta=np.array(raw['aebCPUAnchor'])
def line(pa,pb):
 W=ogr.Geometry(ogr.wkbLineString)
 for i in [pa,pb]:W.AddPoint_2D(*map(float,i))
 return W
def poly(pa):
 W=ogr.Geometry(ogr.wkbLinearRing)
 for i in [*pa,pa[0]]:W.AddPoint_2D(*map(float,i))
 R=ogr.Geometry(ogr.wkbPolygon);R.AddGeometry(W);return R
owners=[]
allremoved=[]
for wing in fixture['lockedOwners']:
 id=wing['id'];row=raw['rows'][id];start,end=row['range'];n=len(row['rawPlan'])
 assert row['featureSHA256']==wing['featureSHA256'] and row['range']==wing['oldRow']
 assert row['flags']['facade']==0 and row['flags']['ringCount']==1
 assert all(row['flags'].get(k) is False for k in ('fit','compound','synthGable','observed','membrane','pale','fitWalls'))
 assert all(not row[k] for k in ('home','farm','observed','namedStation'))
 ring=p[np.arange(start,start+6*n,6)]
 gr=ring[:,[0,2]];area=float(.5*np.sum(gr[:,0]*np.roll(gr[:,1],-1)-gr[:,1]*np.roll(gr[:,0],-1)))
 if area==0:raise ValueError(id)
 assert poly(gr).IsValid()
 assert np.max(np.linalg.norm((ring+ta)[:,[0,2]]-np.array(row['rawPlan']),axis=1))<.001
 roof=wing['unmodifiedRoofVertexRange'];assert roof==[start+6*n,end]
 assert np.all(cap[roof[0]:roof[1]]>0)
 q=[]
 for f in wing['faces']:
  side=f['side'];a,b=f['vertexRange']
  assert a==start+6*side and b==a+6 and b<=roof[0] and np.all(cap[a:b]==0) and np.all(facade[a:b]==0)
  l,hi,hr,r0=p[[a,a+1,a+2,a+5]]
  assert np.array_equal(l,p[a+3]) and np.array_equal(hr,p[a+4])
  assert np.array_equal(l,ring[side]) and np.array_equal(r0,ring[(side+1)%n])
  assert np.array_equal(l[[0,2]],hi[[0,2]]) and np.array_equal(r0[[0,2]],hr[[0,2]])
  ab=r0-l
  width=float(np.hypot(*ab[[0,2]]));assert abs(width-f['widthM'])<.00012
  u=ab[[0,2]]/width
  pa=(l+ta)[[0,2]];pb=(r0+ta)[[0,2]];W=line(pa,pb)
  prev=[];mask=np.all(xlo<=np.maximum(pa,pb),axis=1)&np.all(xhi>=np.minimum(pa,pb),axis=1)
  for i in np.flatnonzero(mask):
   B=W.Intersection(poly(XZ[i]))
   if B.Length()<1e-9:continue
   assert B.GetGeometryName()=='LINESTRING'
   xy=np.array([B.GetPoint(0)[:2],B.GetPoint(B.GetPointCount()-1)[:2]])
   at=(xy-pa)@u
   Y=np.column_stack([npg[i,:,0],npg[i,:,2],np.ones(3)])
   zz=np.column_stack([xy,np.ones(2)])@np.linalg.solve(Y,npg[i,:,1])
   nodes=sorted(zip(at.tolist(),zz.tolist()));prev.append(dict(facet=int(i),s0=nodes[0][0],s1=nodes[1][0],y0=nodes[0][1],y1=nodes[1][1]))
  pieces=sorted(prev,key=lambda x:x['s0'])
  assert pieces and abs(pieces[0]['s0'])<1e-8 and abs(pieces[-1]['s1']-width)<1e-8
  assert all(abs(i['s1']-j['s0'])<1e-8 and abs(i['y1']-j['y0'])<1e-8 for i,j in zip(pieces,pieces[1:]))
  planY0=pieces[0]['y0'];planY1=pieces[-1]['y1']
  rel=[p['y0']-(planY0+(planY1-planY0)*p['s0']/width)for p in pieces]+[0.]
  assert max(abs(v)for v in rel)<.06
  minGround=min([z['y0']for z in pieces]+[planY1]);maxGround=max([z['y0']for z in pieces]+[planY1])
  allremoved.extend(range(a,b))
  q.append(dict(side=side,first=a,width=width,stockNominationWidthF32=f['widthM'],oldRect=[l.tolist(),hi.tolist(),hr.tolist(),r0.tolist()],
   availableWallHeightAboveGroundM=min(hi[1],hr[1])-maxGround,
   minGround=minGround,maxGround=maxGround,groundChord=[planY0,planY1],groundIntervals=pieces,
   maxGroundChordErrorM=max(abs(v) for v in rel),stockColorMean=oldcol[a:b].mean(0).tolist(),
   frozenStockProjectedCentres=f['centreCount'],frozenStockScreenBounds=f['geomBounds']))
 owners.append(dict(id=id,row=row['range'],roof=roof,feature=row['featureSHA256'],ring=ring.tolist(),
   outward=1 if area>0 else -1,ownedFloorHistories='source-era original detached 10-12 N112 facets, not this view current native property grade',faces=q))
ownedPeers=[*range(5901,5913),*range(8718,8724),*range(15333,15417)]
assert len(set(allremoved))==60 and not set(ownedPeers)&set(allremoved)
assert not any(i in fixture['priorTwelveExcluded'] or i in fixture['oldAuthoredReserved']for i in [x['id']for x in owners])
out=dict(scope='One private optional illustrative planar batch exact four signed stock walls, exact roof and floor unchanged, no retail/site/door claims',
 sourceFixture=H(fixturePath.read_bytes()),sourcePortReceipt=H(r.read_bytes()),oldLookout=fixture['exactLookoutTime'],
 q='q032122',stockRows=len(p),oldAnchor=raw['aebCPUAnchor'],aebAtlas=raw['issuedAtlas'],wire=raw['wire'],
 inputSHA={a:b['sha']for a,b in raw['oldLanes'].items()},owners=owners,removed=sorted(allremoved),
 reservedV3=ownedPeers,groundSource=G,sourceGroundHistoricalOnly=True)
print(json.dumps(out,indent=2))
