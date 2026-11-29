"""Bounded original DTM/DSM screening after frozen candidate identities; no image samples."""
from pathlib import Path
import argparse,hashlib,json
import numpy as np
from osgeo import gdal
from pyproj import Transformer

ap=argparse.ArgumentParser();ap.add_argument('packet',type=Path);ap.add_argument('receipt',type=Path);ap.add_argument('layer',type=Path);ap.add_argument('material_prelock',type=Path)
args=ap.parse_args();raw=args.packet.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='71dcd958e7c206253978f1c1fda2b1b792a9128383cc4e25bc6d4a52605d7e1e'
p=json.loads(raw);f=p['registeredCandidates']
assert len(f)==8
T=Transformer.from_crs(4326,3979,always_xy=True)
C=[(*T.transform(*x['lonLat']),x['surveySearchRadiusM']) for x in f]
rules=json.loads(args.material_prelock.read_text());basegeom=json.loads(args.layer.read_text())
geom=[x for x in basegeom['features'] if x['properties']['fieldid']==str(rules['source_field'])]
assert len(geom)==1 and geom[0]['geometry']['type']=='Polygon' and len(geom[0]['geometry']['coordinates'])==1
r=np.array([T.transform(*ll[:2]) for ll in geom[0]['geometry']['coordinates'][0]])
xmin,ymin=np.min(r,axis=0)-2
xmax,ymax=np.max(r,axis=0)+2
base='https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/PEI-Prince_Edward_Island_2020-1m'
urls=[f'{base}-{kind}.tif' for kind in ('dtm','dsm')]
opts={'GDAL_DISABLE_READDIR_ON_OPEN':'EMPTY_DIR','CPL_VSIL_CURL_ALLOWED_EXTENSIONS':'.tif',
      'GDAL_HTTP_TIMEOUT':'25','GDAL_HTTP_MAX_RETRY':'2','GDAL_HTTP_RETRY_DELAY':'1'}
for k,v in opts.items():gdal.SetConfigOption(k,v)
etags=['"9e5249deef1137ddcce504d6f4bca1a9-131"','"42e6d17ec9152bd7a5347d13d196dccd-133"']
gdal.UseExceptions()
def open_at(i):
 gdal.SetConfigOption('GDAL_HTTP_HEADERS','If-Match: '+etags[i])
 return gdal.Open('/vsicurl/'+urls[i],gdal.GA_ReadOnly)
d,s=[open_at(i)for i in range(2)]
gt=d.GetGeoTransform();sz=[d.RasterXSize,d.RasterYSize]
assert d.GetSpatialRef().GetAuthorityCode(None)==s.GetSpatialRef().GetAuthorityCode(None)=='3979'
assert s.GetGeoTransform()==gt and sz==[s.RasterXSize,s.RasterYSize]
assert gt[1:3]==(1.,0.) and gt[4:]==(0.,-1.)
r_saved=r.copy()
c=int(np.floor(xmin-gt[0]))-1;r=int(np.floor(gt[3]-ymax))-1
cc=int(np.ceil(xmax-gt[0]))+1;rr=int(np.ceil(gt[3]-ymin))+1
ring=r_saved
w,h=cc-c,rr-r;assert w<400 and h<400
u,v=np.meshgrid(c+.5+np.arange(w),r+.5+np.arange(h));x,y=gt[0]+u,gt[3]-v
samples=[];valid=[]
for i,a in enumerate((d,s)):
 gdal.SetConfigOption('GDAL_HTTP_HEADERS','If-Match: '+etags[i])
 b=a.GetRasterBand(1);z=b.ReadAsArray(c,r,w,h);nodata=b.GetNoDataValue()
 samples.append(z);valid.append(np.isfinite(z)&(z!=nodata if nodata is not None else True))
a,b=samples;good=valid[0]&valid[1]
inside=np.zeros_like(a,dtype=bool);edge=np.full(a.shape,np.inf)
for P,Q in zip(ring,ring[1:]):
 dx,dy=Q-P;L=dx*dx+dy*dy
 if dy:inside^=((P[1]>y)!=(Q[1]>y))&(x<P[0]+dx*(y-P[1])/dy)
 if L:
  t=np.clip(((x-P[0])*dx+(y-P[1])*dy)/L,0,1)
  edge=np.minimum(edge,np.hypot(x-P[0]-t*dx,y-P[1]-t*dy))
sx,sy=np.gradient(a)
m=(b-a<=rules['max_local_surface_over_ground_m'])&good
safe=np.zeros_like(m)
rad=rules['local_vegetation_cell_radius'];assert rad==1
for i in range(1,h-1):
 for j in range(1,w-1):safe[i,j]=m[i-1:i+2,j-1:j+2].all()
cells=inside&(edge>=rules['min_source_boundary_m'])&(a>=rules['min_geodetic_ground_m'])&(np.hypot(sx,sy)<=rules['max_ground_slope_m_per_m'])&safe
def components(mask):
 seen=mask.copy();out=[]
 for p,q in zip(*np.where(seen)):
  if not seen[p,q]:continue
  seen[p,q]=False
  course=[(p,q)];n=0
  while course:
   i,j=course.pop();n+=1
   for ii,jj in [(i-1,j),(i+1,j),(i,j-1),(i,j+1)]:
    if 0<=ii<h and 0<=jj<w and seen[ii,jj]:seen[ii,jj]=False;course.append((ii,jj))
  out.append(n)
 return sorted(out,reverse=True)
z=components(cells)
receipt={'scope':'Source-only historical candidate footprint. Colour not tuned, no actual renderer or green proof yet.',
 'prelockSHA256':hashlib.sha256(args.material_prelock.read_bytes()).hexdigest(),'affine':list(gt),'window':[c,r,w,h],
 'sourceAttributePolygonPixels':int(inside.sum()),'sourceSupportedDryOpenCandidatePixels':int(cells.sum()),
 'largestSourceComponentsM2':z[:15],'passesAreaOnly':bool(z and z[0]>=rules['four_connected_minimum_m2'])}
args.receipt.write_text(json.dumps(receipt,indent=2)+'\n')
print(receipt)

# Derivative mask only, no source elevations or photograph pixmaps.
from scipy.ndimage import label,distance_transform_edt
lab,count=label(cells)
n=np.bincount(lab.ravel());n[0]=0
source=lab==int(np.argmax(n));assert source.sum()==2237
inside=distance_transform_edt(source)
low=np.clip((inside-1.5)/3.,0,1)
low=low*low*(3-2*low)
proj=Transformer.from_crs(3979,4326,always_xy=True)
good_y,good_x=np.where(source)
lon,lat=proj.transform(x[good_y,good_x],y[good_y,good_x])
import math
phi=math.radians(46.5);e=.00669437999014;aa=6378137*math.pi/180;t=1-e*math.sin(phi)**2
L=aa*math.cos(phi)/math.sqrt(t);M=aa*(1-e)/t**1.5
X,Z=(lon+63.2)*L,(46.5-lat)*M
loX,loZ=int(np.floor(X.min()))-5,int(np.floor(Z.min()))-5
hiX,hiZ=int(np.ceil(X.max()))+5,int(np.ceil(Z.max()))+5
u,v=np.meshgrid(np.arange(loX,hiX)+.5,np.arange(loZ,hiZ)+.5)
rx,ry=T.transform(u/L-63.2,46.5-v/M)
ix=np.floor(rx-gt[0]+0.).astype(int)-c
iy=np.floor(gt[3]-ry+0.).astype(int)-r
assert (ix>=0).all() and (iy>=0).all() and (ix<w).all() and (iy<h).all()
from osgeo import ogr
import math
# Exact cells from the authorized source constitute an area; no raw source
# image/elevation is output. Polygonize the largest connected binary cohort.
mem=gdal.GetDriverByName('MEM').Create('',w,h,1,gdal.GDT_Byte)
mem.SetGeoTransform((gt[0]+c,1.,0.,gt[3]-r,0.,-1.))
b=mem.GetRasterBand(1);b.WriteArray(source.astype('u1'))
vec=ogr.GetDriverByName('Memory').CreateDataSource('scope')
lyr=vec.CreateLayer('support',geom_type=ogr.wkbPolygon)
lyr.CreateField(ogr.FieldDefn('is_source',ogr.OFTInteger))
gdal.Polygonize(b,b,lyr,0,[])
shapes=[f.GetGeometryRef().Clone() for f in lyr if f.GetField(0)==1]
assert len(shapes)==1
sourceUnion=shapes[0].MakeValid()
safe=sourceUnion.Buffer(-1.53,64)
assert not safe.IsEmpty() and safe.GetArea()>1200
turf=np.zeros(u.shape,dtype=bool)
worst=10.0
for j,i in zip(*np.where(source[iy,ix])):
 mx,mz=u[j,i],v[j,i]
 # Full bilinear footprint, not the one square represented by this texel.
 dx=np.array([mx-1,mx+1,mx+1,mx-1]);dz=np.array([mz-1,mz-1,mz+1,mz+1])
 xx,yy=T.transform(dx/L-63.2,46.5-dz/M)
 ring=ogr.Geometry(ogr.wkbLinearRing)
 for x2,y2 in zip(xx,yy):ring.AddPoint_2D(float(x2),float(y2))
 ring.CloseRings();polygon=ogr.Geometry(ogr.wkbPolygon);polygon.AddGeometry(ring)
 if safe.Contains(polygon):
  turf[j,i]=True
  worst=min(worst,sourceUnion.Boundary().Distance(polygon))
assert worst>=1.51
steps=distance_transform_edt(turf)
fade=np.clip((steps-.25)/3,0,1)
data=np.round(fade*fade*(3-2*fade)*255).astype('u1')
if np.count_nonzero(data)<1000:raise RuntimeError('too few source-authorized interior texels')
assert not data[[0,-1]].any() and not data[:,[0,-1]].any()
receipt['mask']={'groundOrder':'Game metres, minimum X column and minimum Z row first. Grid values are weights only.',
 'bounds':[loX,loZ,hiX,hiZ],'size':[hiX-loX,hiZ-loZ],'selectedTexels':int(np.count_nonzero(data)),
 'sha256':hashlib.sha256(data.tobytes()).hexdigest(),'minExactContinuousDistanceToOriginalSourceEdge':worst,'amplitude':'every complete rotated 2m bilinear support square inside a 1.53m eroded original connected admitted source area; 3m visual taper entirely inside the safe texel sample set'}
args.receipt.with_suffix('.u8').write_bytes(data.tobytes())
args.receipt.write_text(json.dumps(receipt,indent=2)+'\n')
print(receipt['mask'])
