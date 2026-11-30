"""Independent CPU glTF binary/support summary. Never decode any source point cloud."""
import collections, struct, hashlib, json, math, pathlib, sys
import numpy as np
d=pathlib.Path(sys.argv[1]); H=lambda b:hashlib.sha256(b).hexdigest()
support=json.loads((d/'CORE-SUPPORT.json').read_bytes())
hist=json.loads((d/'evidence/HISTORIC-RELATIVE-SURFACE.json').read_bytes())
assert not support['rawHeightRead'] and hist['sourceLidarManifest']==support['evidenceDigests']['LIDAR-SOURCE.sha256']
out={'source':H((d/'SOURCE.sha256').read_bytes()),'support':H((d/'CORE-SUPPORT.json').read_bytes()),'specimens':[]}
for f in sorted((d/'models').glob('*.glb')):
 b=f.read_bytes(); i=f.name.split('-')[1]
 row=support['rows'][i]; prior=hist['historical'][i]; p=prior['pitch']
 rec=json.loads((d/f'models/tignish-{i}-artifact.json').read_bytes()); assert rec['sha256']==H(b)
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 js,kind=struct.unpack_from('<II',b,12);assert kind==0x4e4f534a and js%4==0
 x=json.loads(b[20:20+js]); bn,bt=struct.unpack_from('<II',b,20+js)
 z=b[28+js:];assert len(z)==bn and bt==0x004e4942 and x['buffers']==[{'byteLength':bn}]
 assert not set(x)&{'extensions','textures','images','samplers','animations','skins','cameras','extras'}
 assert x['scene']==0 and x['scenes'][0]['nodes']==[0] and x['nodes'][0]['children']==[1,2] and len(x['nodes'])==3
 assert all(not set(n)&{'translation','rotation','scale','matrix','extensions'} for n in x['nodes'])
 root=x['nodes'][0]['extras'];assert root['subject']=='q22301/'+i and not root['worldAnchor'] and not root['relativeAcrossOwners'] and not root['eaves'] and not root['surveyedCurrent']
 assert len(x['materials'])==1 and x['materials'][0]['alphaMode']=='OPAQUE' and not x['materials'][0]['doubleSided']
 assert set(x['materials'][0]['pbrMetallicRoughness'])=={'baseColorFactor','metallicFactor','roughnessFactor'}
 g=row['relativeCoefficients']['along']; dl=row['relativeCoefficients']['negativeDrop']; dr=row['relativeCoefficients']['positiveDrop']
 assert (g,dl,dr)==(p['detachedAlongGradient'],*p['fallSlopes']) and p['trainingRelativeRidgeOnly']==0.
 L,HX,BZ,TZ=np.array(row['localCellBounds'])*.5
 edges=collections.Counter(); across=[]; normalErr=0.; heightErr=0.
 def accessor(k,n,typ):
  a=x['accessors'][k]; v=x['bufferViews'][a['bufferView']]
  assert (a['count'],a['componentType'],a['type'],v['buffer'],v['target'])==(n,5126 if typ=='VEC3' else 5123,typ,0,34962 if typ=='VEC3' else 34963)
  assert len(z[v['byteOffset']:v['byteOffset']+v['byteLength']])==v['byteLength'] and not a.get('byteOffset',0) and 'sparse' not in a
  return np.frombuffer(z[v['byteOffset']:v['byteOffset']+v['byteLength']],dtype='<f4' if typ=='VEC3' else '<u2').reshape(n,-1)
 for mi,side in enumerate(('local-negative-Z','local-positive-Z')):
  assert x['nodes'][1+mi]['mesh']==mi
  m=x['meshes'][mi];assert m['name']==side and len(m['primitives'])==1
  k,=m['primitives']; assert k['mode']==4 and k['material']==0 and set(k['attributes'])=={'POSITION','NORMAL'}
  P=accessor(k['attributes']['POSITION'],4,'VEC3'); N=accessor(k['attributes']['NORMAL'],4,'VEC3')
  F=accessor(k['indices'],6,'SCALAR').reshape(2,3); assert np.isfinite(P).all() and np.isfinite(N).all()
  assert np.ptp(P[:,0])==HX-L and sorted(set(P[:,2]))==([BZ,0.] if not mi else [0.,TZ])
  C=P.astype(float); X,Y,Z=C.T; ds=(-dr if mi else dl)
  he=np.max(abs(Y-g*X-ds*Z)); assert he<=6.e-8,he; heightErr=max(heightErr,float(he))
  nn=np.array([-g,1,-ds]);nn/=np.linalg.norm(nn);ne=float(np.max(np.linalg.norm(N-nn,axis=1)));assert ne<=6.e-8,ne;normalErr=max(normalErr,ne)
  across.append({tuple(a.tolist()):a.tobytes() for a in P if a[2]==0})
  for face in F:
   A,B,C=P[face].astype(float); D=np.cross(B-A,C-A);assert np.isfinite(D).all() and D[1]>0
   for ai,bi in zip(face,np.roll(face,-1)):edges[tuple(sorted((P[ai].tobytes(),P[bi].tobytes())))]+=1
 assert across[0]==across[1] and len(across[0])==2 and sorted(edges.values())==[1]*6+[2]*3
 ho=row['heldXYGroupsByNegativeZNegXPosXThenPositiveZNegXPosX'];tr=row['authorXYGroupsByNegativeZNegXPosXThenPositiveZNegXPosX']
 assert min(ho)>=1 and min(sum(ho[:2]),sum(ho[2:]),sum(tr[:2]),sum(tr[2:]))>=6
 assert row['continuousNearestReturnCeilingM']<=.4+math.sqrt(2)*.125 and row['minOwnReserveM']>=.675
 out['specimens'].append(dict(row=int(i),horizontalArea=row['chartAreaM2'],fittedRoofWideHeldP90=prior['pitch']['heldMedianP90M'][1],heldXYWithinCore=sum(ho),heldCoreHeightResidualKnown=False,componentFaces=4,openBoundaryEdges=6,exactHingeWords=True,localOnly=True,normalMaxError=normalErr,heightFloat32MaxError=heightErr,sha256=H(b)))
assert sorted(p['row'] for p in out['specimens'])==[48,354,371]
negative=json.loads((d/'EXTENT-262-DIAGNOSIS.json').read_bytes())
assert negative['geometryOnlyMaxContiguousM']==8.5 and negative['afterPreregisteredRawXYWitnessMaxContiguousM']==0. and negative['requiredAcrossRows']==[-3,-2,-1,0,1,2]
assert sorted(c['cell']for c in negative['absentMandatoryCells'])==[[-1,2],[0,2]] and min(c['witnessMaxM']for c in negative['absentMandatoryCells'])>.4
assert hist['historical']['262']['passed'] and not support['rows']['262']['fullyClosedRectangles']
out['262']={'archiveSeparatePitchPass':True,'extentHold':True,'requiredMissingCells':negative['absentMandatoryCells'],'noModel':True}
out['scope']='Archive-detached only; no stored absolute elevations or world transform. Original signed row join permits reconstructing chart horizontal location. No claim of current survey or localized held-Z residual.'
print(json.dumps(out,indent=2))
