"""Validate a fixed local region from a hashed public object; cap actual range traffic."""
import json,sys
from pathlib import Path
from hashlib import sha256
from osgeo import osr,ogr,gdal
import numpy as np
from scipy.ndimage import map_coordinates
gdal.UseExceptions();osr.UseExceptions();ogr.UseExceptions()
# Reuse the same exact stock and comparator polygon extraction; this runner
# binds the coordinate system before interpreting any cloud elevation.
from church_inputs import read_inputs
root,p=map(Path,sys.argv[1:3])
extra=sys.argv[3:]
oracle=json.loads((p/'copc-prelock.json').read_text())
g=read_inputs(root,p,p)
absolute=g['land'];old=g['old'];new=g['new'];whole=g['both'];x,y,n,m=[g[k] for k in ('x','y','n','m')]
assert g['sha']((p/'prelock.json').read_bytes())==oracle['siblingRasterPrelockSHA']
native,port=[osr.SpatialReference() for _ in range(2)]
for q,k in [(native,2961),(port,3979)]:
 q.ImportFromEPSG(k);q.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
q1=osr.CoordinateTransformation(port,native);q2=osr.CoordinateTransformation(native,port)
corners=np.asarray(q1.TransformPoints([(a,b) for a in [x,x+n] for b in [y-m,y]]))[:,:2]

(p/'native-bounds.json').write_text(json.dumps([(corners.min(0)-.25).tolist(),(corners.max(0)+.25).tolist()])+'\n')
if extra:raise SystemExit(0)
measured=osr.SpatialReference();measured.ImportFromWkt((p/'native-projection.wkt').read_text())
assert measured.GetAuthorityCode(None)=='2961' and not measured.IsCompound()
points=np.load(p/'eligible-native-returns.private.npz')
from types import SimpleNamespace
z=SimpleNamespace(**{name:points[name] for name in points.files})
ll=np.asarray(q2.TransformPoints(np.c_[np.asarray(z.x),np.asarray(z.y)].tolist()))[:,:2]
w=(ll[:,0]>=x+.5)&(ll[:,0]<=x+n-.5)&(ll[:,1]<=y-.5)&(ll[:,1]>=y-m+.5)
w&=~np.asarray(z.withheld,bool)&np.isfinite(z.z)
ll=ll[w]; heights=np.asarray(z.z)[w]; cls=np.asarray(z.classification)[w];ret=np.asarray(z.return_number)[w]
under=map_coordinates(absolute,[(y-ll[:,1]-.5),(ll[:,0]-x-.5)],prefilter=False,order=1,mode='nearest')
def mask(p):
 a,b,c,d=p.GetEnvelope()
 vv=(ll[:,0]>=a)&(ll[:,0]<=b)&(ll[:,1]>=c)&(ll[:,1]<=d)
 for i in np.where(vv)[0]:
  q=ogr.Geometry(ogr.wkbPoint);q.AddPoint_2D(*ll[i]);vv[i]=p.Intersects(q)
 return vv
dr=heights-under
quant=lambda a:[float(k) for k in np.quantile(a,[0,.1,.5,.9,.95,.99,1])]
gmask=mask(whole.Buffer(15).Difference(whole.Buffer(2)))&(cls==2)
e=dr[gmask];control={'count':len(e),'median':float(np.median(e)),'absP90':float(np.quantile(np.abs(e),.9))}
criteria=oracle['localAbsoluteCheck']
local=len(e)>=criteria['minCount'] and abs(control['median'])<=criteria['maxAbsoluteMedianMetres'] and control['absP90']<=criteria['maxAbsP90Metres']
r={'scope':oracle['scope'],'prelock':sha256((p/'copc-prelock.json').read_bytes()).hexdigest(),
 'rawWire':json.loads((p/'wire-ranges.json').read_text()),'noAbsoluteLASDatumClaim':True,
 'localGroundControl':control,'canComparePointMinusInterpolatedLocalDTM':local,'masks':{}}
if local:
 for title,shape in [('stock',old),('stock-inset-1m',old.Buffer(-1)),('comparator-only1m',new.Buffer(-1).Difference(old.Buffer(1)))]:
  mm=mask(shape)
  for key,k in [('class6',cls==6),('first',ret==1)]:
   t=mm&k
   r['masks'][title+' '+key]={'count':int(np.count_nonzero(t)),'pointAboveLocalDTMQuantiles':quant(dr[t]) if np.any(t) else None,
    'countsAbove':[int(np.sum(dr[t]>=v)) for v in [2,4,8,10,12,14,16,18]]}
if local:
 selected=mask(old)&(cls==6)
 # Do not choose a nearest cluster or remove a malformed point after scoring.
 # All high raw points remain in these aggregate bounds.
 r['allTallClass6ReferenceGroups']={}
 for floor in (12,14,16):
  m=selected&(dr>=floor);sample=ll[m]
  if not len(sample):continue
  exterior=old.Boundary()
  dist=[]
  for p1 in sample:
   point=ogr.Geometry(ogr.wkbPoint);point.AddPoint_2D(*p1);dist.append(point.Distance(exterior))
  r['allTallClass6ReferenceGroups'][str(floor)]={'n':len(sample),
   'wholeEastingSpanM':float(np.ptp(sample[:,0])),'wholeNorthingSpanM':float(np.ptp(sample[:,1])),
   'boundaryDistanceRangeM':[float(min(dist)),float(max(dist))],
   'largestHeightAboveLocalDTM':float(np.max(dr[m])),
   'largestAbsoluteNativeHeightMUnresolvedDatum':float(np.max(heights[m])),
   'uniqueQuarterMetreCells':int(len(set(map(tuple,np.floor(sample*4).astype(int))))),
   'firstReturns':int(np.sum(ret[m]==1))}
print(json.dumps(r,indent=2))
