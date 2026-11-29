"""Independent diagnostic: nearest surface of the selected tile only, not scene visibility."""
import argparse,json,math
from pathlib import Path
import numpy as np
from score import SIZE,clipped_poly,gpu_project,mesh,parent_tags,png

def nearest_by_parent(clip,faces,labels,box):
 x0,y0,x1,y1=box
 zmin=np.full((y1-y0+1,x1-x0+1),np.inf)
 ids=np.full(zmin.shape,-1,np.int32)
 for inds,id in zip(faces,labels):
  tri=clip[inds]
  if (tri[:,3]<=0).any() or (np.abs(tri[:,:3])>tri[:,3,None]).any():
   tri=clipped_poly(tri)
   if len(tri)<3:continue
  ndc=tri[:,:3]/tri[:,3,None]
  xy=np.c_[(ndc[:,0]+1)*SIZE[0]/2,(1-ndc[:,1])*SIZE[1]/2]
  lo=np.maximum([x0,y0],np.ceil(xy.min(axis=0)-.5).astype(int))
  hi=np.minimum([x1,y1],np.floor(xy.max(axis=0)-.5).astype(int))
  if np.any(lo>hi):continue
  xx,yy=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5)
  sl=np.s_[lo[1]-y0:hi[1]-y0+1,lo[0]-x0:hi[0]-x0+1]
  for k in range(1,len(tri)-1):
   X,Y=xy[[0,k,k+1]].T; Z=ndc[[0,k,k+1],2]
   den=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2])
   if abs(den)<1e-12:continue
   u=((Y[1]-Y[2])*(xx-X[2])+(X[2]-X[1])*(yy-Y[2]))/den
   v=((Y[2]-Y[0])*(xx-X[2])+(X[0]-X[2])*(yy-Y[2]))/den
   w=1-u-v
   z=u*Z[0]+v*Z[1]+w*Z[2]
   take=(u>=0)&(v>=0)&(w>=0)&(z<zmin[sl])
   zmin[sl][take]=z[take]
   ids[sl][take]=id
 return ids
def main():
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('raw',type=Path);p.add_argument('primary',type=Path)
 a=p.parse_args()
 raw=a.raw;score=json.loads(a.primary.read_text())
 cuts=list(json.loads((raw/'receipt.json').read_text())['routes'].values())[0]['frames']
 target=json.loads(Path(__file__).with_name('MATCHED-PRELOCK.json').read_text())['targetCellWords']
 r={}
 for k,f in cuts.items():
  box=score['checkpoints'][k]['targetBoundsXY'];x0,y0,x1,y1=box
  p,v,i=mesh(raw,f['geometry']['old']);q,w,j=mesh(raw,f['geometry']['measured'])
  old=nearest_by_parent(gpu_project(p,f['baseline'],3),i,parent_tags(p,i),box)
  active=nearest_by_parent(gpu_project(q,f['baseline'],3),j,parent_tags(q,j),box)
  both=np.isin(old,target)&np.isin(active,target)
  before=png(raw,f['stock'])[y0:y1+1,x0:x1+1,:3].astype('i2')
  after=png(raw,f['ordinary'])[y0:y1+1,x0:x1+1,:3].astype('i2')
  delta=np.abs(before-after).max(axis=2);r[k]=dict(
    same_tile_frontmost_in_scope_both=int(both.sum()),
    strong_delta_on_that_projection=int(np.count_nonzero((delta>=4)&both)),
    caveat='Nearest within tile only. This cannot determine foremost real scene owner at any pixel.')
 print(json.dumps(r,indent=2))
if __name__=='__main__':main()
