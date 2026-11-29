"""Strict locality and conservative optical significance for the frozen western pairs."""
from pathlib import Path
import argparse, hashlib, json
from collections import Counter
from PIL import Image, ImageDraw
import numpy as np
from scipy.ndimage import binary_dilation

N=112
SIZE=1080,700
PRELOCK='6dccb89f47ccf04241dd8b466bc0e7534511f530731ee51fefbfdf676ad0a3cd'
ROUTE='west-signed-rise-audit'
def hash_(raw):return hashlib.sha256(raw).hexdigest()
def bytes_(root,desc):
 raw=(root/desc['file']).read_bytes()
 assert len(raw)==desc['bytes'] and hash_(raw)==desc['sha256']
 return raw
def mesh(root,desc):
 p=np.frombuffer(bytes_(root,desc['p']),'<f4').reshape(-1,3)
 u=np.frombuffer(bytes_(root,desc['uv']),'<f4').reshape(-1,2)
 i=np.frombuffer(bytes_(root,desc['i']),'<u2').reshape(-1,3)
 assert len(p)==len(u)==desc['vertices'] and len(i)==desc['tri'] and np.isfinite(p).all() and np.isfinite(u).all()
 assert i.max()<len(p)
 return p,u,i
def project(p,mat):
 matrices=[np.asarray(mat[k]).reshape(4,4).T for k in ('projection','camera','model')]
 hom=(matrices[0]@matrices[1]@matrices[2]@np.c_[p,np.ones(len(p))].T).T
 assert np.isfinite(hom).all()
 return hom
def clipped_poly(v):
 q=list(v)
 for n in ((1,0,0,1),(-1,0,0,1),(0,1,0,1),(0,-1,0,1),(0,0,1,1),(0,0,-1,1)):
  if not q:break
  prev=q[-1];dprev=np.dot(prev,n);dest=[]
  for cur in q:
   dcur=np.dot(cur,n)
   if (dcur>=0)!=(dprev>=0):dest.append(prev+(cur-prev)*dprev/(dprev-dcur))
   if dcur>=0:dest.append(cur)
   prev,dprev=cur,dcur
  q=dest
 return np.asarray(q)
def poly_screen(q):
 z=q[:,:2]/q[:,3,None]
 return list(map(tuple,np.c_[(z[:,0]+1)*SIZE[0]/2,(1-z[:,1])*SIZE[1]/2]))
def raster(*sets):
 im=Image.new('1',SIZE);d=ImageDraw.Draw(im)
 for p,indices in sets:
  for tri in indices:
   pts=clipped_poly(p[list(tri)])
   if len(pts)>=3:d.polygon(poly_screen(pts),fill=1)
 return np.array(im,dtype=bool)
def exact_mask(*sets,square=False):
 """Pixel-centre union, or true closed pixel-square overlap using convex SAT."""
 q=np.zeros(SIZE[::-1],bool)
 half=.5 if square else 0.
 for p,indices in sets:
  for tri in indices:
   pts=clipped_poly(p[list(tri)])
   if len(pts)<3:continue
   xy=np.array(poly_screen(pts))
   lo=np.maximum(0,np.ceil(xy.min(axis=0)-.5-half-1e-9).astype(int))
   hi=np.minimum(np.array(SIZE)-1,np.floor(xy.max(axis=0)-.5+half+1e-9).astype(int))
   if np.any(lo>hi):continue
   next_xy=np.roll(xy,-1,axis=0)
   area2=np.sum(xy[:,0]*next_xy[:,1]-xy[:,1]*next_xy[:,0])
   if abs(area2)<1e-9:
    if square:q[lo[1]:hi[1]+1,lo[0]:hi[0]+1]=True
    continue
   rel=next_xy-xy
   left=np.c_[-rel[:,1],rel[:,0]]
   if area2<0:left=-left
   threshold=np.sum(xy*left,axis=1)-half*np.sum(np.abs(left),axis=1)-1e-9
   xx,yy=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5)
   keep=np.ones(xx.shape,bool)
   for ax,thr in zip(left,threshold):keep&=xx*ax[0]+yy*ax[1]>=thr
   q[lo[1]:hi[1]+1,lo[0]:hi[0]+1]|=keep
 return q
def gpu_project(p,mat,association):
 P,V,M=[np.asarray(mat[k]).reshape(4,4).T for k in ('projection','camera','model')]
 homogeneous=np.c_[p,np.ones(len(p))].astype('f4').T
 if association==0:return (P.astype('f4')@((V@M).astype('f4')@homogeneous)).T
 if association==1:return (((P@V)@M).astype('f4')@homogeneous).T
 if association==2:return (P.astype('f4')@(V.astype('f4')@(M.astype('f4')@homogeneous))).T
 return ((P.astype('f4')@V.astype('f4'))@(M.astype('f4')@homogeneous)).T
def parent_tags(p,indices):
 x0,_,z0=p[0];dx=(float(p[N,0])-x0)/N;dz=(float(p[(N+1)*N,2])-z0)/N
 m=p[indices].astype(np.float64).mean(axis=1)
 return np.floor((m[:,0]-x0)/dx).astype(int)+N*np.floor((m[:,2]-z0)/dz).astype(int)
def counter(i):return Counter(tuple(map(int,x)) for x in i)
def png(root,x):
 data=(root/x['asset']).read_bytes();assert hash_(data)==x['pngSHA256']
 a=np.asarray(Image.open(root/x['asset']).convert('RGBA'))
 assert a.shape==(*SIZE[::-1],4) and hash_(a[::-1].tobytes())==x['hash']
 return a
def assess(root,frame,lock):
 old,uo,io=mesh(root,frame['geometry']['old']);new,un,ins=mesh(root,frame['geometry']['measured'])
 assert (len(old),len(new),io.size,ins.size)==(12769,14098,75264,80682)
 assert old.tobytes()==new[:len(old)].tobytes() and uo.tobytes()==un[:len(uo)].tobytes()
 assert frame['diag']['active']==['7-8','7-9'] and frame['diag']['refined']==91
 assert frame['cut']<=frame['d']<frame['cut']+8
 x,y,z=[frame[k]['stats'] for k in ('ordinary','stock','restored')]
 assert x==z and x[0]==y[0] and x[1]-y[1]==lock['triDelta']
 a,b,repeat,c=[png(root,frame[k]) for k in ('ordinary','stock','repeat','restored')]
 native=frame['actualDraw']
 A,B,R=[native[n+'All'] for n in ('active','old','restored')]
 spot=native['spot'];assert 0<=spot<len(A)
 assert native['sourceAndGPUExactLanes']==['position:f32x3','uv:f32x2','index:u16']
 assert native['surveyLight'] is False
 assert len(A)==len(B)==x[0]==native['peers']+1
 assert [j for j,q in enumerate(A) if q['selected']]==[spot]==[j for j,q in enumerate(B) if q['selected']]
 assert A==R and A[:spot]+A[spot+1:]==B[:spot]+B[spot+1:]
 active,base=A[spot],B[spot]
 assert active==native['active'] and base==native['old'] and active['program']==base['program'] and active['vao']!=base['vao']
 assert active['args']==[4,80682,5123,0] and base['args']==[4,75264,5123,0] and active['key']==base['key']=='drawElements'
 co,cn=counter(io),counter(ins)
 removed=list((co-cn).elements());added=list((cn-co).elements())
 assert len(added)-len(removed)==lock['triDelta']
 projold,projnew=project(old,frame['baseline']),project(new,frame['baseline'])
 physical=raster((projold,removed),(projnew,added))
 support=binary_dilation(physical,structure=np.ones((5,5),bool))
 targetold=io[np.isin(parent_tags(old,io),lock['targetCellWords'])]
 targetnew=ins[np.isin(parent_tags(new,ins),lock['targetCellWords'])]
 opt=raster((projold,targetold),(projnew,targetnew))
 closed_support=exact_mask((projold,removed),(projnew,added),square=True)
 robust_target=exact_mask((projold,targetold),(projnew,targetnew))
 for association in range(4):
  zo=gpu_project(old,frame['baseline'],association)
  zn=gpu_project(new,frame['baseline'],association)
  closed_support|=exact_mask((zo,removed),(zn,added),square=True)
  robust_target&=exact_mask((zo,targetold),(zn,targetnew))
 delta=np.max(np.abs(a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')),axis=2)
 ys,xs=np.where(opt)
 strict={'sameOptionalRestoredRGBA':bool(np.array_equal(a,c)),'sameOptionalRepeatRGBA':bool(np.array_equal(a,repeat)),'changedAlpha':int(np.count_nonzero(a[:,:,3]!=b[:,:,3])),
         'changedOutsideConservativeSupport':int(np.count_nonzero((delta>0)&~support))}
 result={'distance':frame['d'],'targetBoundsXY':[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())],
    'targetPixels':int(opt.sum()),'targetAnyRGBChange':int(np.count_nonzero((delta>0)&opt)),
    'targetRGBDeltaAtLeast4':int(np.count_nonzero((delta>=4)&opt)),
    'supplementalConservativeTargetCentrePixels':int(robust_target.sum()),
    'supplementalConservativeTargetCentreDeltaAtLeast4':int(np.count_nonzero((delta>=4)&robust_target)),
    'supplementalChangedOutsideUnpaddedClip':int(np.count_nonzero((delta>0)&~closed_support)),
    'changedAll':int(np.count_nonzero(delta)),'trianglesRemoved':len(removed),'trianglesAdded':len(added),
    'conservativeSupportPixels':int(support.sum()),'unmodifiedActualPeerDraws':native['peers'],'strict':strict,'drawDelta':x[0]-y[0],'triDelta':x[1]-y[1]}
 result['strictPass']=strict['sameOptionalRestoredRGBA'] and strict['sameOptionalRepeatRGBA'] and strict['changedAlpha']==strict['changedOutsideConservativeSupport']==0
 return result
def main():
 p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('report',type=Path);a=p.parse_args()
 lock_path=Path(__file__).with_name('MATCHED-PRELOCK.json')
 raw=lock_path.read_bytes();assert hash_(raw)==PRELOCK
 lock=json.loads(raw);r=json.loads((a.root/'receipt.json').read_bytes())['routes'][ROUTE]
 assert not r['errors'] and len(r['reliefTransport'])==2 and set(r['frames'])=={'300','650'}
 q={k:assess(a.root,x,lock) for k,x in r['frames'].items()}
 s=all(x['strictPass'] for x in q.values());v=all(x['targetRGBDeltaAtLeast4']>=100 and x['supplementalConservativeTargetCentreDeltaAtLeast4']>=100 for x in q.values())
 out={'comparison':'same eyes and same instant; only live tile 7-8 base vs active','strict':s,
   'opticallyConvincingForTheseViews':s and v,'checkpoints':q,
   'disposition':'detached evidence only; no client or live scenery change'}
 a.report.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
 return 0 if s else 2
if __name__=='__main__':raise SystemExit(main())
