"""Build one guarded triangle packet retaining actual source weld indices and words."""
from pathlib import Path
from hashlib import sha256
from collections import Counter
import numpy as np,sys,json
raw,join,out=map(Path,sys.argv[1:])
r=json.loads((join/'JOIN-RECEIPT.json').read_text());k=json.loads((join/'LOCK.json').read_text())
sha=lambda b:sha256(b).hexdigest()
def data(path,pin,kind,w):
 b=path.read_bytes();assert sha(b)==pin;return np.frombuffer(b,dtype=kind).reshape(-1,w)
P=data(raw/(k['oldLandP']+'.typed'),k['oldLandP'],'<f4',3)
E=data(raw/(k['oldLandE']+'.typed'),k['oldLandE'],'<u2',3)
p=data(join/'body-position.f32',r['patchP'],'<f4',3)
e=data(join/'body-elements.u16',r['patchE'],'<u2',3)
oldE=data(join/'outside-original.u16',r['outsideE'],'<u2',3)
assert len(P)==12769 and len(E)==25088 and len(p)==29666 and len(e)==59304
worlds=Counter()
for tri in e:
 a,b,c=map(int,tri)
 for v,w in [(a,b),(b,c),(c,a)]:worlds[v,w]+=1
seams={(a,b)for a,b in worlds if (b,a)not in worlds}
assert set(x for e in seams for x in e)==set(range(26))
lookup={tuple(q):i for i,q in enumerate(P.view('<u4'))}
assert len(lookup)==len(P)
K=np.arange(len(p),dtype=np.uint32)+np.uint32(len(P)-26)
K[:26]=[lookup[tuple(q)]for q in p[:26].view('<u4')]
assert len(set(K[:26]))==26
newP=np.r_[P,p[26:]].astype('<f4');ij=K[e];assert ij.max()<len(newP)<65536
outE=np.r_[oldE,ij].astype('<u2')
# Count original outer edges along the removed rectangle. They must be seen
# in the retained old draw in the opposite direction with the MATCHING
# original vertex IDs, never newly appended duplicates at a visual seam.
outer=Counter()
for tri in oldE:
 a,b,c=map(int,tri)
 outer.update([(a,b),(b,c),(c,a)])
crossing={(int(K[v]),int(K[w]))for v,w in seams}
assert len(crossing)==26
assert all(outer[w,v]==1 and outer[v,w]==0 for v,w in crossing)
full=Counter(outer)
for tri in ij:
 a,b,c=map(int,tri);full.update([(a,b),(b,c),(c,a)])
assert max(full.values())==1
assert len({v for v in full if (v[1],v[0]) not in full})==448
assert newP[:len(P)].tobytes()==P.tobytes() and outE[:len(oldE)].tobytes()==oldE.tobytes()
(out/'merged-p.f32').write_bytes(newP.tobytes());(out/'merged-e.u16').write_bytes(outE.tobytes())
print(json.dumps({'scope':'Single-buffer exact index weld topology only; no visual/material/UV/collision claim.',
 'retainedOriginalVertexWords':len(P)*3,'retainedOriginalEleWords':len(oldE)*3,'newVertices':len(newP),'newTriangles':len(outE),
 'mergedP':sha(newP.tobytes()),'mergedE':sha(outE.tobytes()),'weldOriginalOrdinals':list(map(int,K[:26])),
 'provedOppositeDirectedLegacyWeldPairs':len(crossing),'onlyOriginalWholeTileExteriorEdgesRemain':448},indent=2))
