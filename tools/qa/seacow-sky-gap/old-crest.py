"""Entire uncertainty rectangle, closed natural source texels, no uniform sampling. Construction remains unmounted; a negative is a valid result."""
from pathlib import Path
import json,numpy as np,sys,gzip,math,hashlib
R,H=map(Path,sys.argv[1:3]);D=Path(__file__).parent;src=json.load(open(R/'stock-only-rim-qualification.json'))
bounds=np.array(src['signedParents']['source']['bounds']);l,t,r,b=bounds;ny,nx=src['signedParents']['source']['coverShape'];scale=np.array([(r-l)/nx,(b-t)/ny]);base=np.array([l,t])+.5*scale
cover=np.frombuffer(gzip.decompress((H/'public/world/cover.bin.gz').read_bytes()),'u1').reshape(ny,nx,2)[:,:,1]
def field(p):
 u=(p-base)/scale;ij=np.floor(u).astype(int);fx,fz=u-ij;ix,iz=ij;w=cover[iz:iz+2,ix:ix+2].astype(float)
 return 2*(((1-fx)*w[0,0]+fx*w[0,1])*(1-fz)+((1-fx)*w[1,0]+fx*w[1,1])*fz-128)
def poly(a,m,b):
 A=2*(b-2*m+a); B=b-a-A;return np.array([A,B,a])
def subfield(p,e):
 def choices(k):
  x,z=p[k]-e[k],p[k]+e[k]
  grid=[base[k]+a*scale[k]for a in range(math.ceil((x-base[k])/scale[k]),math.floor((z-base[k])/scale[k])+1)]
  return [x,z,*grid]
 return min(field(np.array([x,z]))for x in choices(0)for z in choices(1))
def solve(rw):
 q=np.array(rw['pinnedOriginal']);a,bb=q[2,[0,2]],q[5,[0,2]];v=bb-a;nmag=np.maximum(abs(np.spacing(a.astype(np.float32))),abs(np.spacing(bb.astype(np.float32)))).astype(float);eps=scale/256+4*nmag
 # break exactly when moving box edges cross an original RG source grid line.
 cuts=[0.,1.]
 for k in [0,1]:
  for e in [-eps[k],eps[k]]:
   u0=(a[k]+e-base[k])/scale[k];u1=(bb[k]+e-base[k])/scale[k]
   for g in range(math.ceil(min(u0,u1)),math.floor(max(u0,u1))+1):
    s=(base[k]+g*scale[k]-e-a[k])/v[k]
    if 0<s<1:cuts.append(s)
 for lo,hi,*_ in rw['eligibleIntervals']:cuts.extend([lo,hi])
 cuts=sorted(set(cuts));stats=[];passed=[];peak=-1e99;at=-1
 for lo,hi in zip(cuts,cuts[1:]):
  mid=(lo+hi)/2
  if not any(lo0<=mid<=hi0 for lo0,hi0,*_ in rw['eligibleIntervals']):continue
  def selectors(k):
   xs,xe=a[k]+v[k]*mid-eps[k],a[k]+v[k]*mid+eps[k];g0,g1=math.ceil((xs-base[k])/scale[k]),math.floor((xe-base[k])/scale[k]);return [(a[k]-eps[k],v[k]),(a[k]+eps[k],v[k])]+[(base[k]+i*scale[k],0.) for i in range(g0,g1+1)]
  ps=[]
  for x,dx in selectors(0):
   for z,dz in selectors(1):
    ev=lambda u:field(np.array([x+u*dx,z+u*dz]));ps.append(poly(ev(lo),ev(mid),ev(hi)))
  # The lower envelope of smooth quadratics changes only at corner-curve crossings. Also check each individual quadratic stationary point + root.
  events=[0.,1.]
  def roots(p):
   for u in np.roots(p[np.argmax(np.abs(p)>1e-12):])if np.any(np.abs(p)>1e-12)else[]:
    if abs(complex(u).imag)<1e-9 and 0<float(np.real(u))<1:events.append(float(np.real(u)))
  for i,p in enumerate(ps):
   roots(p)
   if abs(p[0])>1e-12:
    e=-p[1]/(2*p[0])
    if 0<e<1:events.append(e)
   for pp in ps[i+1:]:roots(p-pp)
  evts=sorted(set(events));mins=[]
  for u in evts:
   s=lo+u*(hi-lo);val=min(np.polyval(p,u)for p in ps);assert abs(val-subfield(a+s*v,eps))<1e-7
   mins.append(float(val));
   if val>peak:peak=val;at=s
  for u,w in zip(evts,evts[1:]):
   if w-u>1e-12 and min(np.polyval(p,(u+w)/2)for p in ps)>0:passed.append([lo+(hi-lo)*u,lo+(hi-lo)*w])
  stats.append({'u':[lo,hi],'exactPieceMaxOfMinimumCover':max(mins)})
 return {'oldQuad':rw['quad'],'uncertaintyRadiusXZMetres':eps.tolist(),'geometricBandAreaBeforeDryGateM2':rw['positiveBandAreaM2'],'completedCornerCellPieces':stats,'strictPositiveIntervals':passed,'bestPossibleSlowestDryCoverMetres':peak,'atU':at,'sourceClass':'not a real observed present-day tide, local virtual ownership predicate only'}
out=[solve(rw)for rw in src['bands']if rw['quad']in [1236,1221]];o={'authority':'True stock RG cover, min over all registered numerical x/z uncertainty; finite point evaluations solely reconstruct exact cell-wise bilinear polynomials and their stationary/intersection extrema. No rendering or changed source.','lock':hashlib.sha256((D/'LOCK.json').read_bytes()).hexdigest(),'numericalTrueDry':out}
(D/'DRY-RECEIVER.json').write_text(json.dumps(o,indent=2)+'\n')
for q in out:print(q['oldQuad'],q['bestPossibleSlowestDryCoverMetres'],q['atU'],q['strictPositiveIntervals'])
