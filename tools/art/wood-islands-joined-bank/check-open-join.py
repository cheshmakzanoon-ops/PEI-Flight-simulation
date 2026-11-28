"""Check exact detached shader-only smoothing changed no buffers, open edge or alpha."""
from pathlib import Path
from hashlib import sha256
from collections import Counter
import json,sys
import numpy as np
from PIL import Image
f,g=map(Path,sys.argv[1:]);sha=lambda b:sha256(b).hexdigest()
A,B=(q/'public'for q in (f,g));files=sorted(p.name for p in A.iterdir())
assert set(files)=={p.name for p in B.iterdir()} and len(files)==10
d={n:sha((A/n).read_bytes()) for n in files}
assert all(d[n]==sha((B/n).read_bytes())for n in files)
def bin_(tag,typ,n):return np.fromfile(A/(tag+'.bin'),dtype=typ).reshape(-1,n)
j,je,old,oe,oet=bin_('dry-body-p','<f4',3),bin_('dry-body-e','<u2',3),bin_('old-p','<f4',3),bin_('old-e','<u2',3),bin_('stock-outside-e','<u2',3)
assert len(oe)==25088 and len(oet)==25004 and len(je)==59304 and len(j)==29666
keep=iter(map(tuple,oet.tolist()));t=next(keep,None);gone=[]
for i,w in enumerate(map(tuple,oe.tolist())):
 if w==t:t=next(keep,None)
 else:gone.append(i)
assert t is None and all(i%2==0 and j==i+1 for i,j in np.reshape(gone,(-1,2)))
def edges(index):
 c=Counter();directed=Counter()
 for a,b,v in index.tolist():
  for i,j in ((a,b),(b,v),(v,a)):
   e=tuple(sorted((i,j)));c[e]+=1;directed[e]+=1 if i<j else -1
 assert max(c.values())==2 and all(directed[e]==0 for e,n in c.items()if n==2)
 return [e for e,n in c.items()if n==1]
def limits(buf,e):return {tuple(sorted(tuple(map(float,buf[k]))for k in edge))for edge in e}
new_bound=edges(je);old_bound=edges(oe[gone]);x,y=(limits(p,e)for p,e in ((j,new_bound),(old,old_bound)))
assert x==y and len(x)==26
tr=j[je].astype(float);n=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]);assert len(n)==len(je) and (n[:,1]>0).all()
# Native float draw-boundary endpoints with unchanged stock world translation.
mod=np.asarray([33511.66796875,0,59319.59765625],'<f4')
b=j[np.asarray(new_bound,dtype=int)].astype('<f4')+mod
lo=np.array([34654.11120605,61046.56445312],'<f4');hi=np.array([35034.92565918,61360.55847168],'<f4')
loc=b[:,:,[0,2]];precision=np.minimum(loc-lo,hi-loc)
wing=np.minimum(precision[:,:,0],precision[:,:,1]);
assert np.array_equal(wing,np.zeros_like(wing))
ret=[]
for v in ('literal','oblique'):
 old=[q/'captured'/f'old-{v}.png'for q in (f,g)]; assert old[0].read_bytes()==old[1].read_bytes()
 nam=[q/'captured'/f'dated-{v}.png'for q in (f,g)];a,b=[np.asarray(Image.open(im).convert('RGBA'),np.int16)for im in nam]
 assert (a[:,:,3]==b[:,:,3]).all();de=np.abs(a-b)[:,:,:3].max(2)
 cn=(int((de>0).sum()),int((de>5).sum()),int(de.max()))
 ret.append({'view':v,'heldOldPNG':sha(old[0].read_bytes()),'newFlatSmoothPNG':[sha(z.read_bytes())for z in nam],'changesNonzeroOver5Max':cn})
print(json.dumps({'scope':'Independent geometry/old/delta of detached smooth-normal fixture only. No native gameplay or color-owner measurement.',
 'publicDataSHA256':d,'heldStockTriangles':len(oet),'replacedOldSourceCells':len(gone)//2,'joinedTriangles':len(je),
 'identicalOldRemovedRegionAndJoinedOuterEdgeCount':len(x),'everyEmittedJoinTriangleUpward':True,
 'smoothedNormalGainAt26SharedBoundaryEndpointsExactZeroOnFloat32':True,
 'note':'Every actual outer segment has exactly matching old endpoint words; the boundary fade is zero at those uploaded endpoints. GPU interpolation/sampling and shade at the subpixel edge are not exhaustively proven.',
 'images':ret},indent=2))
