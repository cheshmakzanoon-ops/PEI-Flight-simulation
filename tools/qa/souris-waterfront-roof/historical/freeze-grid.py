"""Select strictly old-feature-contained author/held geometry; no point cloud reads."""
import hashlib,json,math,subprocess,sys
from pathlib import Path
import numpy as np
from scipy.spatial import ConvexHull

root=Path(sys.argv[1]);out=Path(sys.argv[2]);G=lambda n:json.loads((root/n).read_bytes())
old=G('souris-source-shape.json');authority=G('souris-copc-header.json')
assert old['recordSha256']=='f7145be64b68d39e0881879703d0f7a6bd7f30d040a20d280f9fa0910e33613d'
assert authority['crsWktSha256']=='6f15a566bdf98f65f06c99fc8877fe2a4b7fe4a2ebeb17238b8923a8ca673a40'
geo=old['row']['footprint']
p=subprocess.run(['gdaltransform','-s_srs','EPSG:4326','-t_srs','EPSG:2961'],
 input=''.join(f'{x} {y}\n'for x,y in geo),check=True,capture_output=True,text=True)
ring=np.asarray([list(map(float,s.split()[:2]))for s in p.stdout.splitlines()])
center=ring.mean(0);q=ring-center;h=q[ConvexHull(q).vertices];du=np.roll(h,-1,axis=0)-h
fits=[]
for d in du:
 u=d/np.linalg.norm(d);v=np.array([-u[1],u[0]]);a=q@np.vstack([u,v]).T;s=np.ptp(a,0)
 if s[0]<s[1]:u,v=v,-u
 if u[0]<0:u,v=-u,-v
 fits.append((float(np.prod(s)),u,v))
ar,U,V=min(fits,key=lambda x:(x[0],x[1][0],x[1][1]));B=np.vstack((U,V)).T;Q=q@B
area=abs((q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1)).sum())/2
if area/ar<.86:raise ValueError('the measured outline does not define the frozen simple model')
m,M=Q.min(0),Q.max(0);half=.88;authorGap=.50
lo=np.floor(ring.min(0)*2).astype(int);hi=np.ceil(ring.max(0)*2).astype(int)
groups={'author':[],'held0':[],'held1':[],'held2':[],'reserved':[]};eligible=[]
for ix in range(lo[0],hi[0]):
 for iy in range(lo[1],hi[1]):
  centerCell=(np.asarray([ix+.5,iy+.5])*.5); px,py=centerCell
  turnout=False;dist=math.inf
  for a,b in zip(ring,np.roll(ring,-1,axis=0)):
   if (a[1]>py)!=(b[1]>py) and px<(b[0]-a[0])*(py-a[1])/(b[1]-a[1])+a[0]:turnout=not turnout
   d=b-a;w=np.clip(np.dot(centerCell-a,d)/np.dot(d,d),0.,1.);dist=min(dist,float(np.linalg.norm(centerCell-(a+w*d))))
  if not turnout or dist<=.60+math.sqrt(.125):continue
  u=float((centerCell-center)@U);r=.25*(abs(U[0])+abs(U[1]))
  eligible.append((int(ix),int(iy),u,r))
# Quantiles use the proven geometry raster only, not survey occupancy. The
# initial equal-extent bands were unbalanced around a reentrant corner.
lines=np.quantile([x[2] for x in eligible],[.20,.50,.80],method='linear').tolist()
for ix,iy,u,r in eligible:
 which=[j for j,l in enumerate(lines)if abs(u-l)+r<=half]
 if len(which)>1:raise ValueError('overlapping fixed holdout strips')
 where=f'held{which[0]}' if which else 'author' if all(abs(u-l)-r>half+authorGap for l in lines) else 'reserved'
 groups[where].append([ix,iy])
print({k:len(v)for k,v in groups.items()}, flush=True)
if len(groups['author'])<35 or any(len(groups['held'+str(j)])<22 for j in range(3)):
 raise ValueError('unfittable synthetic split density by geometry alone')
g={'scope':'Source-geometry choices frozen before any point sample; native EPSG:2961, historical form only.',
   'target':'q130333/39','rowSha256':old['recordSha256'],'authorityHeaderSha256':hashlib.sha256((root/'souris-copc-header.json').read_bytes()).hexdigest(),
   'center':center.tolist(),'basis':B.tolist(),'outlineNative':ring.tolist(),
   'rectangleScore':float(area/ar),'groundGeometryCenterQuantiles':[.20,.50,.80],'heldStripLongAxisCenters':lines,'halfWidth':half,'authorGap':authorGap,
   'axisBounds':[m.tolist(),M.tolist()],'gridHalfMetres':groups}
out.write_text(json.dumps(g,indent=2,allow_nan=False)+'\n')
print('Grid-only strata:',{k:len(a)for k,a in groups.items()}, 'rectangle',g['rectangleScore'],'native bounds',ring.min(0),ring.max(0))
