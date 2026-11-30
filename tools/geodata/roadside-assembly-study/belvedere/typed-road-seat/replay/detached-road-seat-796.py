"""Exact detachment of a virtual road grade; no app runtime or browser hooks."""
from pathlib import Path
from hashlib import sha256
import json,sys,struct
import numpy as np
d=Path(sys.argv[1]);base=d/'virtual-source';auth=d/'seat-geometry'
H=lambda b:sha256(b).hexdigest()
pin=json.loads((base/'OCCUPANCY-INPUTS.json').read_bytes())
chart=(auth/'TYPED-SEAT-CHART.json').read_bytes()
assert H(chart)=='9287075b7be3efcf7470555f5b352d61fc94135638bb1ab719e4da65449c362c'
raw=np.asarray(json.loads(chart))
assert np.isfinite(raw).all() and raw.shape==(150,7)
assert pin['oldRoadMatrix'][12:15]==[7500,0,27500] and pin['oldRoadTile']=='1,5'
stock={}
for lane,spec in pin['roadAttributes'].items():
 b=(base/spec['path']).read_bytes()
 assert len(b)==spec['bytes']and H(b)==spec['sha256']and spec['rows']==37260
 stock[lane]=np.frombuffer(b,'i1' if lane=='roadSurface'else '<f4').reshape(37260,spec['columns'])
assert H(stock['position'].tobytes())=='63a4d97c0b4fe9de43d833b85849c7674cbf19aa8ec27e3e1fc817171cf0f93a'
assert np.all(stock['roadSurface'][12750:12798,1]==64)and np.all(stock['normal'][12750:12798,1]>.95)
old_xyz=stock['position'].copy()
new=raw[:,1:4].copy();new[:,0]-=7500;new[:,2]-=27500
new[:,1]+=raw[:,6]
P=np.asarray(new,'<f4')
C=[];s=[];res=[];maxRailEndpoint=0
for source,x,y,z,side,w,dy in raw:
 i=int(source); assert source==i and 12750<=i<12798 and i%3==0 and -127<=side<=127 and 0<=w<=1
 old=old_xyz[i:i+3].astype(float)
 A=old[:,[0,2]]
 uv=np.linalg.solve((A[1:]-A[:1]).T,[x-7500-A[0,0],z-27500-A[0,1]])
 b=np.r_[1-np.sum(uv),uv]
 assert abs(b.sum()-1)<1e-13 and min(b)>=-3e-9 and max(b)<=1+3e-9
 res.append(float(abs(b@old[:,1]-y)))
 C.append(b@stock['color'][i:i+3])
 target_side=b@stock['roadSurface'][i:i+3,0]
 maxRailEndpoint=max(maxRailEndpoint,abs(target_side-side))
 s.append([int(np.floor(side+.5)),64])
assert max(res)<1e-10 and maxRailEndpoint<1e-8 and np.array_equal(P[raw[:,5]==0,1],raw[raw[:,5]==0,2].astype('<f4'))
assert np.all(raw[:,6]<=0)and np.any(raw[:,6]<-.1)
C=np.asarray(C,'<f4')
q=P.astype(float).reshape((-1,3,3))
n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])
n/=np.linalg.norm(n,axis=1,keepdims=True)
assert np.isfinite(n).all()and (n[:,1]>.95).all()
N=np.asarray(np.repeat(n,3,axis=0),'<f4')
S=np.asarray(s,'i1')
E=np.concatenate((np.arange(12750,dtype='<u2'),np.arange(12798,37260,dtype='<u2')))
assert len(E)==37212 and set(range(37260)).difference(E.tolist())==set(range(12750,12798))
lanes={'position':P,'normal':N,'color':C,'roadSurface':S,'retainedElementIndex':E}
sp={}
for name,a in lanes.items():
 f=auth/(name+'.bin');a=a.tobytes()
 with f.open('xb')as h:h.write(a)
 sp[name]={'bytes':len(a),'file':f.name,'sha256':H(a)}
r={'scope':'Only detached renderer-native evidence for 50 candidate triangles of virtual original road #796. No browser, candidate draw, material changes, civil survey, old stage mount or release.',
 'oldPositions':pin['roadAttributes']['position']['sha256'],'oldModel':pin['oldRoadMatrix'],'oldOuterECount':37212,'oldRemoved':[12750,12798],
 'newRows':150,'newTriangles':50,'geometryLayout':'Meter-scale old x,z with new virtual y; real normalized Int8 stock material row 64 and computed upward face normals. One expected detached batch.',
 'sourceOldYInterpolationMaxM':max(res),'lateralSourceMaxError':maxRailEndpoint,'horizontalReuse':True,
 'allZeroWeightAnchorsExactFloat32':True,'oldYDeltaMinMaxM':[float(min(raw[:,6])),float(max(raw[:,6]))],
 'addedGridNormalYMin':float(min(n[:,1])),'pins':sp}
(auth/'DETACHED-ROAD-796.json').write_text(json.dumps(r,indent=2,allow_nan=False)+'\n')
