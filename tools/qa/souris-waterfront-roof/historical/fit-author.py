"""Fit only the author-only historic median packet. Never reads held or network."""
from pathlib import Path
from hashlib import sha256
import argparse,json,math
import numpy as np

H=lambda b:sha256(b).hexdigest()
Q=lambda x,p:float(np.quantile(x,p,method='linear'))
STOCK=14.618598937988281
STOCK_AUTHORITY_SHA256='5850f2b1ab76a55986071900e07432e78388b7eec3cfc6d4cdb030410b88183e'
def load(path):return json.loads(path.read_bytes())
def read_author(split_path,payload_path):
 g=load(split_path);a=load(payload_path)
 if set(a)!= {'schema','selectionSHA256','author'} or a['schema']!='souris-roof-author-v1' or a['selectionSHA256']!=H(split_path.read_bytes()):raise ValueError('not author-only packet')
 allowed={tuple(c)for c in g['gridHalfMetres']['author']};rows=a['author']
 if not isinstance(rows,list) or len(rows)<24:raise ValueError('insufficient author bins')
 keys=[]
 for x in rows:
  if len(x)!=5 or any(not isinstance(q,(int,float)) or type(q) is bool or not math.isfinite(q)for q in x) or any(type(t)is not int for t in x[:2]):raise ValueError('malformed author bins')
  k=tuple(x[:2]);X,Y=x[2:4]
  if k not in allowed or not k[0]*.5+.01<X<(k[0]+1)*.5-.01 or not k[1]*.5+.01<Y<(k[1]+1)*.5-.01:raise ValueError('outside frozen author cells')
  keys.append(k)
 if keys!=sorted(set(keys)):raise ValueError('duplicate or noncanonical author cells')
 return g,np.asarray(rows)[:,2:]
def rotate(basis,angle):
 r=math.radians(angle);c,s=math.cos(r),math.sin(r)
 return basis@np.array([[c,-s],[s,c]])
def build_matrix(q,ridge):
 u,v=q.T;v=v-ridge
 return np.stack((np.ones(len(q)),u,v,np.maximum(0,v)),axis=1)
def robust(A,z):
 n=np.linalg.norm(A,axis=0)
 if (n<1e-10).any() or np.linalg.matrix_rank(A)!=4 or np.linalg.cond(A/n)>1000:return
 d=np.linalg.lstsq(A,z,rcond=None)[0]
 for _ in range(7):
  w=np.sqrt(np.minimum(1,.18/np.maximum(1e-6,np.abs(A@d-z))))
  d=np.linalg.lstsq(A*w[:,None],z*w,rcond=None)[0]
 return d
def cross_at(outline,x):
 y=[]
 for a,b in zip(outline,np.roll(outline,-1,axis=0)):
  if (a[0]<=x<b[0])or(b[0]<=x<a[0]):y.append(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))
 if len(y)%2:raise ValueError('malformed source cross-section')
 y.sort();return zip(y[::2],y[1::2])
def solve(g,p,stock):
 center=np.asarray(g['center']);plain=np.asarray(g['basis']);world=np.asarray(g['outlineNative'])
 findings=[]
 for angle in (-3,0,3):
  b=rotate(plain,angle);own=(world-center)@b;q=(p[:,:2]-center)@b
  lo,hi=own.min(0),own.max(0)
  for frac in (.4,.5,.6):
   k=float(lo[1]+frac*(hi[1]-lo[1]));d=q[:,1]-k
   if min(int((d<-.50).sum()),int((d>.50).sum()))<8:continue
   A=build_matrix(q,k);c=robust(A,p[:,2])
   if c is None:continue
   grad=c[2]+c[3]
   if not abs(c[1])<=.08 or not .12<=c[2]<=.9 or not -.9<=grad<=-.12:continue
   if any(not any(a<k<b1 and .55<=(k-a)*c[2]<=4.5 and .55<=(b1-k)*-grad<=4.5
    for a,b1 in cross_at(own,lo[0]+x*(hi[0]-lo[0])))for x in (.3,.5,.7)):continue
   edges=[]
   for a,b1 in zip(own,np.roll(own,-1,axis=0)):
    if (a[1]<k<b1[1])or(b1[1]<k<a[1]):
     edges.append([a[0]+(b1[0]-a[0])*(k-a[1])/(b1[1]-a[1]),k])
   rim=build_matrix(np.concatenate((own,np.asarray(edges).reshape(-1,2)),axis=0),k)@c
   if rim.min()<stock-5 or rim.max()>stock+3:continue
   r=A@c-p[:,2];mid=Q(r,.5);p90=Q(np.abs(r),.9);mad=Q(np.abs(r-mid),.5)
   if p90>.35 or abs(mid)>.16:continue
   z={'angle':angle,'ridgeFraction':frac,'ridge':k,'planeCoeffs':c.tolist(),'basisNative':b.tolist(),
      'p90':p90,'signedMedian':mid,'meanSquare':float(np.mean(r*r)),'authorFlatAbsoluteZ':Q(p[:,2],.5),
      'stockOriginalAbsoluteZ':stock,'signedStockShiftByAuthor':Q(p[:,2]-stock,.5)}
   findings.append(((p90+.25*abs(mid),mad,angle,frac),z))
 return min(findings,key=lambda x:x[0])[1] if findings else None
def main():
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('split',type=Path);p.add_argument('author',type=Path);p.add_argument('out',type=Path);p.add_argument('--stock',type=float,required=True);x=p.parse_args()
 authority=Path(__file__).with_name('STOCK-AUTHORITY.json')
 if x.stock!=STOCK or H(authority.read_bytes())!=STOCK_AUTHORITY_SHA256:
  raise ValueError('literal frozen stock datum/cap required')
 g,data=read_author(x.split,x.author);winner=solve(g,data,x.stock)
 out={'scope':'Only immutable author interior medians. No held data loaded or claimed.',
      'source':H(x.author.read_bytes()),'split':H(x.split.read_bytes()),'rows':len(data),'winner':winner}
 with x.out.open('x') as fd:fd.write(json.dumps(out,indent=2,allow_nan=False)+'\n')
if __name__=='__main__':main()
