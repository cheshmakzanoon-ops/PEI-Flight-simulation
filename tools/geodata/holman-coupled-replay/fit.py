"""Private preliminary grade fit using a frozen study partition; no gameplay authority."""
from pathlib import Path
from osgeo import gdal,ogr,osr
from scipy.ndimage import gaussian_filter,distance_transform_edt
from hashlib import sha256
import json,math,numpy as np,sys,gzip
from trace_owners import read_plan_roles
here=Path(__file__).resolve().parent
c=Path(sys.argv[1]);this=Path(sys.argv[2])
dfile=this/'holman-window.tif'
gdal.UseExceptions();ogr.UseExceptions();osr.UseExceptions()
d,project,poly,road,parking,dx,dz=read_plan_roles(c)
assert len(road)>1 and len(parking)>1
prelock=json.loads((here/'FIT-PRELOCK.json').read_text())
D=gdal.Open(str(dfile));a=D.ReadAsArray().astype('<f4')
assert D.GetGeoTransform()==(2330384.,1.,0.,292000.,0.,-1.)
S=D.GetSpatialRef();assert S.GetAuthorityCode(None)=='3979'
assert a.shape==(196,228) and sha256(a.tobytes()).hexdigest()==prelock['signedDTMF32']
base=np.fromfile(this/'STOCK-LATTICE.f32',dtype='<f4').reshape(a.shape).astype(float)-d['legacyVisualLiftM']
coords=np.fromfile(this/'source-wgs-f64.bin',dtype='<f8').reshape(*a.shape,2)
x=(coords[:,:,0]+63.2)*dx;z=(46.5-coords[:,:,1])*dz
# This registered diagnostic scope was chosen from source parcels, not from
# reserved target heights. Projected old maps are conservative footprints.
activeWest=[p for id,j,fl,w,p in road if id==2841]
activeSouth=[p for id,tx,tz,b,i,p in parking if (id,tx,tz)==('relation/20414875',-45,11)]
obstacles=[p.Buffer(2) for id,j,fl,w,p in road if id!=2841]
obstacles.extend(p.Buffer(2) for id,tx,tz,b,i,p in parking if (id,tx,tz)!=('relation/20414875',-45,11))
index=json.loads((c/'public/world/buildings/index.json').read_text())
pack=(c/'public/world/buildings'/index['file']).read_bytes()
assert sha256(pack).hexdigest()==d['protectedRosters']['allBuildings']==index['sha256']
lo=[float(np.min(coords[:,:,j])) for j in [0,1]];hi=[float(np.max(coords[:,:,j])) for j in [0,1]]
box=[float(x.min()),float(z.min()),float(x.max()),float(z.max())]
def nearby(seq):
 return bool(seq) and not (max(x for x,z in seq)<box[0] or min(x for x,z in seq)>box[2] or max(z for x,z in seq)<box[1] or min(z for x,z in seq)>box[3])
affected=[]
for tile in index['tiles']:
 w,s,e,n=tile['bounds'];q=tile['offset']
 if w>hi[0] or e<lo[0] or s>hi[1] or n<lo[1]:continue
 b=pack[q:q+tile['bytes']];assert sha256(b).hexdigest()==tile['sha256']
 for ordinal,row in enumerate(json.loads(gzip.decompress(b))['features']):
  p=[project(*v) for v in row['footprint']]
  if len(p)<3 or not nearby(p):continue
  geom=poly(p)
  if not geom.IsValid():geom=geom.MakeValid()
  obstacles.append(geom.Buffer(2.))
  affected.append((tile['id'],ordinal))
assert ('q032001',132) in affected
walk=gzip.decompress((c/'public/world/pedestrian/odbl/v1/sidewalks.bin.gz').read_bytes())
assert sha256(walk).hexdigest()==d['protectedRosters']['walk']
spec=json.loads((c/'data/odbl/sidewalks/selection.json').read_text())
sdz=(c/'data/odbl/sidewalks/mapped-sidewalks.json.gz').read_bytes();sd=gzip.decompress(sdz)
assert sha256(sdz).hexdigest()==spec['odblDerivativeSha256']
for kind,width,_,path,_ in json.loads(sd)['fragmentsXZcm']:
 p=[(x*.01,z*.01) for x,z in path]
 if len(p)<2 or not nearby(p):continue
 line=ogr.Geometry(ogr.wkbLineString)
 for a1,a2 in p: line.AddPoint_2D(a1,a2)
 obstacles.append(line.Buffer(width*.005+2.))
def masks(polygons):
 b=np.zeros(a.shape,dtype=bool)
 for p in polygons:
  aa,bb,cc,dd=p.GetEnvelope()
  # Evaluate only physically bounded pixels; no coordinate buffers spilled.
  rr,ii=np.where((x>=aa)&(x<=bb)&(z>=cc)&(z<=dd)&~b)
  for i,j in zip(rr,ii):
   q=ogr.Geometry(ogr.wkbPoint);q.AddPoint_2D(float(x[i,j]),float(z[i,j]))
   if p.Intersects(q):b[i,j]=True
 return b
# Plan-view visual sandbox only, deliberately bounded inside the affected neighborhood.
west=masks([p.Buffer(7.0) for p in activeWest])&(x>=-45403)&(x<=-45353)&(z>=12027)&(z<=12114)
south=masks([p.Buffer(7.0) for p in activeSouth])&(x>=-45405)&(x<=-45306)&(z>=12077)&(z<=12144)
avoid=masks(obstacles)
# Conservatively refuse each cell unless all four native stock Cover samples
# indicate land. Do not imply same owner at another level of detail.
cover=gzip.decompress((c/'public/world/cover.bin.gz').read_bytes())
cm=json.loads((c/'public/world/cover.json').read_text())
assert sha256((c/'public/world/cover.bin.gz').read_bytes()).hexdigest()==d['protectedRosters']['cover']
W,H=cm['width'],cm['height']; [w,s,e,n]=cm['bounds']
left,top=project(w,n);right,bottom=project(e,s)
fx=np.floor((x-left)/(right-left)*W-.5).astype(int);fy=np.floor((z-top)/(bottom-top)*H-.5).astype(int)
cm=np.frombuffer(cover,np.uint8).reshape(H,W,2)
dry=np.minimum.reduce([cm[fy+j,fx+i,1] for i in range(2) for j in range(2)])>=129
allowed=(west|south)&~avoid&dry
(this/'FIT-ALLOW.u8').write_bytes(allowed.astype(np.uint8).tobytes())
j,i=np.indices(a.shape); reserve=np.zeros(a.shape,dtype=bool)
for _,e,n,*_ in d['rows']:
 reserve|=(2330384+i+.5-e)**2+(292000-j-.5-n)**2<=2.1**2
blind=((i//9)*73+(j//9)*47)%7==2
known=allowed&~reserve&~blind
assert np.all(np.isfinite(a[known]))
source=np.where(known,a-base,0)
weights=gaussian_filter(known.astype(float),sigma=2.5,truncate=3.2)
filtered=gaussian_filter(source,sigma=2.5,truncate=3.2)
raw=np.divide(filtered,weights,out=np.zeros_like(source),where=weights>=.15)
dedge=np.clip((distance_transform_edt(allowed)-.5)/7,0,1)
f=np.clip(raw,-.68,.68)*dedge*dedge*(3-2*dedge)
assert f[~allowed].max()==0 and f[~allowed].min()==0
fit=(this/'FIT-DISPLACEMENT.f32'); fit.write_bytes(f.astype('<f4').tobytes())
res={'allowedCells':int(np.sum(allowed)),'fitCells':int(np.sum(known)),'blindCells':int(np.sum(allowed&blind&~reserve)),
 'originalHeldExcluded':True,'cellLockedDisplacement':sha256(fit.read_bytes()).hexdigest(),'deltaBoundsM':[float(np.min(f)),float(np.max(f))],
 'maxAdjacentDeltaM':float(max(np.max(np.abs(np.diff(f,axis=ax))) for ax in [0,1])),
 'byView':{},'baselineMethod':'true reconstructed stock regular facet, raw 1m CGVD2013 DTM; plane masks diagnostic only; no native co-owner promise'}
# The candidate is already materialized and hashed; withheld values are read only here.
err0=base-a;err1=base+f-a
for name,scope in [('west',west),('south',south),('pooled',west|south)]:
 m=blind&~reserve&allowed&scope
 def stats(err):return [float(np.quantile(np.abs(err[m]),.9)),float(np.median(err[m]))]
 res['byView'][name]={'n':int(np.sum(m)),'stock':[None,None] if not np.any(m) else stats(err0),'fit':[None,None] if not np.any(m) else stats(err1)}
fixed=[]
for side,e,n,_,s,_,_ in d['rows']:
 u,v=int(e-2330384),int(292000-n)
 fixed.append((side,base[v,u]-s,base[v,u]+f[v,u]-s))
res['existing66Holdout']={}
for k in ['west','south','north','east','pooled']:
 v=np.array([[a,b] for side,a,b in fixed if k=='pooled' or side==k])
 res['existing66Holdout'][k]={'n':len(v),'originalP90M':float(np.quantile(np.abs(v[:,0]),.9)), 'candidateP90M':float(np.quantile(np.abs(v[:,1]),.9)),
 'candidateSignedMedianM':float(np.median(v[:,1]))}
res['result']='HOLD: coverage, survey-adjacent validity and native seating not established'
print(json.dumps(res,indent=2))
