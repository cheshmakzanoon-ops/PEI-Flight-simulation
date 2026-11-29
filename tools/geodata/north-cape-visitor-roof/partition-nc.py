#!/usr/bin/env python3
from pathlib import Path
import argparse,gzip,hashlib,json,subprocess
import numpy as np
from laspy import CopcReader,DecompressionSelection as Sel
from laspy.copc import Bounds
def binary_sha(s):return hashlib.sha256(s).hexdigest()
def projected(a,b,xy):
 p=subprocess.run(['gdaltransform','-s_srs','EPSG:'+str(a),'-t_srs','EPSG:'+str(b)],input=''.join('%0.14f %0.14f\n'%tuple(p) for p in xy),check=True,text=True,capture_output=True)
 return np.loadtxt(p.stdout.splitlines(),ndmin=2)[:,:2]
def signed(poly,xy):
 x,y=xy.T; inside=np.zeros(len(xy),bool); d=np.full(len(xy),np.inf)
 for A,B in zip(poly,np.roll(poly,-1,axis=0)):
  dx,dy=B-A;
  if dy:inside^=((A[1]>y)!=(B[1]>y))&(x<A[0]+dx*(y-A[1])/dy)
  u=np.clip(((xy-A)@(B-A))/((B-A)@(B-A)),0.,1.)
  d=np.minimum(d,np.linalg.norm(xy-A-u[:,None]*(B-A),axis=1))
 return np.where(inside,d,-d)
p=argparse.ArgumentParser()
for n in ('repo','copc','out'):p.add_argument('--'+n,required=True,type=Path)
p.add_argument('--z',choices=['author','held','neither'],default='neither');a=p.parse_args()
pack=a.repo/'public/world/buildings/tiles.pack'
with pack.open('rb') as f:f.seek(3842247);raw=f.read(787)
assert binary_sha(raw)=='546d40a7045ce55492e065c543ce72bdac489416e2c992a52a57fddfac77c899'
assert binary_sha(a.copc.read_bytes())=='47fc9ad84a584462ec8eef7f332e4e0aabd687f360fc23bc3049db571c4bf96d'
poly=projected(4326,2961,json.loads(gzip.decompress(raw))['features'][2]['footprint'])
low,high=poly.min(0)-.4,poly.max(0)+.4
flag=Sel.XY_RETURNS_CHANNEL|Sel.CLASSIFICATION|Sel.FLAGS|Sel.POINT_SOURCE_ID|Sel.GPS_TIME
if a.z!='neither': flag|=Sel.Z
with CopcReader.open(a.copc,decompression_selection=flag) as reader:
 wkt=next(v.string for v in reader.header.vlrs if v.__class__.__name__=='WktCoordinateSystemVlr')
 assert 'EPSG","2961' in wkt,(wkt[:250],wkt[-300:])
 ps=reader.query(Bounds(low,high))
xy=np.c_[ps.x,ps.y]; cls=np.asarray(ps.classification); rn=np.asarray(ps.return_number); sid=np.asarray(ps.point_source_id)
gps=np.asarray(ps.gps_time); core=signed(poly,xy)>=.8
valid=core&(cls==6)&(rn==1)&np.isfinite(gps)&(gps!=0)
for tag in ('synthetic','withheld','overlap'):valid&=~np.asarray(getattr(ps,tag),bool)
ii=np.flatnonzero(valid); _,which,cs=np.unique(gps[ii],return_inverse=True,return_counts=True)
ii=ii[cs[which]==1]
if not len(ii):raise ValueError('no class 6 first point in domain')
_,which,cs=np.unique(np.c_[ps.X[ii],ps.Y[ii]],axis=0,return_inverse=True,return_counts=True)
ii=ii[cs[which]==1]
names,counts=np.unique(sid[ii],return_counts=True);rank=sorted(zip(names,counts),key=lambda v:(-v[1],v[0]))
cells=np.floor(xy[ii]/2).astype('i8')
if len(rank)>1 and rank[1][1]>=20:
 how='flightline';held=sid[ii]==rank[1][0]
else:how='two-metre checkerboard';held=np.sum(cells,axis=1)%2!=0
assert np.count_nonzero(held)>=20 and np.count_nonzero(~held)>=20
rec={'source':'NRCan CanElevation PEI 2020 COPC LAZ; horizontal NAD83(CSRS) EPSG:2961 ; LAS WKT has horizontal EPSG only, no vertical declaration',
 'plan':poly.tolist(),'bounds':[low.tolist(),high.tolist()],'selected':len(ii),'classOnInside':{str(int(x)):int((cls[core]==x).sum())for x in np.unique(cls[core])},'allReturns':len(xy),
 'strata':{str(int(x)):int(n)for x,n in rank},'partition':how,'cells':len(np.unique(cells,axis=0)),
 'author':int((~held).sum()),'held':int(held.sum()),
 'aGPS_SHA256':binary_sha(gps[ii][~held].tobytes()),'hGPS_SHA256':binary_sha(gps[ii][held].tobytes()),
 'noOverlappingPulses':not np.intersect1d(gps[ii][held],gps[ii][~held]).size}
if a.z=='neither':a.out.write_text(json.dumps(rec,indent=2)+'\n');print(json.dumps(rec,indent=2))
else:
 rule=json.loads((a.out.parent/'eligible-no-z.json').read_text())
 assert rec==rule
 j=ii[held if a.z=='held' else ~held]
 np.savez_compressed(a.out,xy=xy[j],gps=gps[j],sid=sid[j],z=np.asarray(ps.z)[j],polygon=poly)
