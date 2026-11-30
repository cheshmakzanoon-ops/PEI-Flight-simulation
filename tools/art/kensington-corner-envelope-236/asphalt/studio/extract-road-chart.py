"""Prove the cap is the same eight native paved strip pieces; no new surface/width claim."""
from hashlib import sha256
import gzip,json,sys
from pathlib import Path
import numpy as np
H=lambda b:sha256(b).hexdigest()
sha={'position':'781b840e4e36db964e4cf2f54f00fb786b2e6521853222445d9e5a56a9a65423',
 'normal':'979a9eeaa2e729b6f4459df5cbf80503d9aa4825a8836dcf3d960aa8ca584009',
 'color':'ec4ea0a32c92f24b63956eb3391e043b5d6be8e71e6963e81f2ef2fa673f5f42',
 'roadSurface':'a38a02d9d4e31ec6f891d596e0e3ea0c9a0d3860b79b5f9a23de315457009f72'}
R=Path(sys.argv[1])
r=(R/'receipt.json').read_bytes();k=H(r);assert k=='495ca5363c45701ce672e5ceff5892652add8b8bed8021a1ada46938004b5436'
c=Path('DETACHED-CONTEXT.json').read_bytes();a=H(c);assert a=='d78f83a38babcf6c6f934fff695075b2221947faffd8ef5bbb3cb3b1a961c5c3'
s=Path('ROAD-SEAT.json').read_bytes();b=H(s);assert b=='3efcca0c1f23b4551e0b0fef5f6e0be01dee718a7d89fd398a0e61f97fc9373d'
ctx=json.loads(c);seat=json.loads(s);cut=json.loads(r)['nativeCuts']['190']
O=next(o for o in cut['nativeOwners']if o['owner']=='road:-7,1')
C=next(o for o in cut['cpuCoowners']if o['owner']=='road:-7,1');assert O['object']==C['object']
M=np.array(C['M']).reshape(4,4,order='F');assert np.array_equal(M[:3,:3],np.eye(3))
assert C['M'][12:15]==[-32500,0,7500] and not C['instanced'] and C['E'] is None and C['range']==[0,None] and C['groups']==[]
assert len(O['binds'])==4
bl={}
for row in O['binds']:
 name=row['key'];packed=name=='roadSurface'
 assert row['abi']=={'type':'Int8Array' if packed else 'Float32Array','size':2 if packed else 3,'count':9258,'normalized':packed,'version':int(name=='normal'),'interleaved':False}
 v=row['native'];assert v['enabled'] and v['size']==(2 if packed else 3) and v['type']==(5120 if packed else 5126) and v['normative']==packed and v['stride']==(2 if packed else 12) and v['offset']==v['divisor']==0 and not v['integer']
 f=next(z for z in cut['assets'] if z['file']==row['file'])
 raw=(R/f['output']).read_bytes()
 if 'archiveEncoding'in f:assert H(raw)==f['archiveSHA256'];raw=gzip.decompress(raw)
 assert len(raw)==row['bytes'] and H(raw)==sha[name]==f['sha256']
 bl[name]=np.frombuffer(raw,'i1'if packed else '<f4').reshape(-1,3,2 if packed else 3)
p=(bl['position']+M[:3,3]-np.array(ctx['worldOriginInPrivateReplayOnly']))@np.array(ctx['rotation'])
old=ctx['road']['sourceTriangleIds'];assert old==list(range(638,646))
c4=bl['color'][old]
surf=bl['roadSurface'][old];assert np.isin(surf[...,0],[-127,127]).all() and (surf[...,1]==64).all()
e=surf[...,0]/127
P=p[old][:,:,[0,2]]
# Prove independent signatures agree; no generic shoulder or end distance.
Q=np.concatenate((P,np.ones((len(old),3,1))),axis=2);co=np.linalg.solve(Q,e[...,None])[...,0]
common=np.linalg.lstsq(Q.reshape(-1,3),e.ravel(),rcond=None)[0]
halves=1/np.linalg.norm(co[:,:2],axis=1)
nx,nz=common[:2]/np.linalg.norm(common[:2]);half=1/np.linalg.norm(common[:2]);ox,oz=-common[2]*half*np.array([nx,nz])
ac=np.array([nx,nz]);along=np.array([nz,-nx])
if along[1]>0:along=-along
ref=np.array([ox,oz]);assert 3.599<half<3.601
assert np.max(np.abs(np.einsum('ijk,k->ij',Q,common)-e)*half)<.0002
g=np.array(ctx['road']['vertices']);w=np.array(seat['vertices'])
errs=[];f32s=[];areas=[]
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def project(d):
 return np.concatenate((d[:,[0,2]],np.ones((len(d),1))),axis=1)
for f,v in enumerate(w.reshape(-1,3,6)):
 assert seat['parts'][f]['firstVertex']==f*3
 vref=g.reshape(-1,3,6)[seat['parts'][f]['sourceRoadTriangle']]
 # Identify actual parent; use whole closed triangle rather than merely matching
 # RGB or an edge endpoint. Shared analytic diagonal does not nominate a new roadway.
 owners=[]
 for i in range(len(old)):
  off=((vref[:,[0,2]]-P[i,0])@np.linalg.inv((P[i,1:]-P[i,0])))
  if np.min(np.c_[1-off.sum(axis=1),off])>=-1e-9:
   owners.append(i)
 assert len(owners)==1
 i=owners[0];q=project(v);oldS=q@co[i]*half;affS=(v[:,[0,2]]-ref)@ac
 assert np.max(np.abs(q@common*half-affS))<2e-12
 errs.extend(abs(affS-oldS))
 f32s.extend(abs((v[:,[0,2]].astype('f4').astype('f8')-ref)@ac-oldS))
 assert np.array_equal(v[:,3:].astype('f4'),np.broadcast_to(np.float32(c4[0,0]),(3,3)))
 areas.append(abs(cross(*(v[1:,[0,2]]-v[0,[0,2]])))*.5)
assert max(errs)<.000181 and max(f32s)<.000181
assert abs(sum(areas)-seat['sourceAreaM2'])<1e-8
station=(w[:,[0,2]]-ref)@along
ends=np.concatenate((w[w[:,2]==-39,0],w[w[:,2]==35,0]))
out={'scope':'Finite single paved ribbon derived only from exact archived original normalized Int8 SNORM edge/kind and unchanged 54-face seated XZ. Not real shoulders or paint.','contextSHA256':a,'seatSHA256':b,
 'sourceReceiptSHA256':k,'nativeRoadLanesSHA256':sha,'sourceDrawOwner':O['owner'],'nativeGeometryItemCount':9258,'sourceFaces':old,
 'nativeKindCode':64,'nativeEdgeCodes':[-127,127],'cappedUntaggedCropEndZ':[-39,35],
 'halfWidthM':float(half),'sourceHalfWidthRangeM':[float(min(halves)),float(max(halves))],
 'chart':{'origin':ref.tolist(),'along':along.tolist(),'across':ac.tolist(),'halfWidthM':float(half)},'stationM':[float(min(station)),float(max(station))],
 'maxLaneErrorM':max(errs),'maxPosition32PlusLaneErrorM':max(f32s),'projectedSupportM2':sum(areas),'triangles':len(areas)}
print(json.dumps(out,indent=2))
