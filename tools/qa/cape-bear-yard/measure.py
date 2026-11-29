"""Bounded original DTM/DSM screening after frozen candidate identities; no image samples."""
from pathlib import Path
import argparse,hashlib,json
import numpy as np
from osgeo import gdal
from pyproj import Transformer

ap=argparse.ArgumentParser();ap.add_argument('packet',type=Path);ap.add_argument('receipt',type=Path)
args=ap.parse_args();raw=args.packet.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='71dcd958e7c206253978f1c1fda2b1b792a9128383cc4e25bc6d4a52605d7e1e'
p=json.loads(raw);f=p['registeredCandidates']
assert len(f)==8
T=Transformer.from_crs(4326,3979,always_xy=True)
C=[(*T.transform(*x['lonLat']),x['surveySearchRadiusM']) for x in f]
xmin=min(x-r for x,y,r in C)-1;xmax=max(x+r for x,y,r in C)+1
ymin=min(y-r for x,y,r in C)-1;ymax=max(y+r for x,y,r in C)+1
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
c=int(np.floor(xmin-gt[0]))-1;r=int(np.floor(gt[3]-ymax))-1
cc=int(np.ceil(xmax-gt[0]))+1;rr=int(np.ceil(gt[3]-ymin))+1
w,h=cc-c,rr-r;assert w<250 and h<150
u,v=np.meshgrid(c+.5+np.arange(w),r+.5+np.arange(h));x,y=gt[0]+u,gt[3]-v
samples=[];valid=[]
for i,a in enumerate((d,s)):
 gdal.SetConfigOption('GDAL_HTTP_HEADERS','If-Match: '+etags[i])
 b=a.GetRasterBand(1);z=b.ReadAsArray(c,r,w,h);nodata=b.GetNoDataValue()
 samples.append(z);valid.append(np.isfinite(z)&(z!=nodata if nodata is not None else True))
a,b=samples;good=valid[0]&valid[1]
marks=[]
for (cx,cy,rad),id in zip(C,f):
 selected=(x-cx)**2+(y-cy)**2<=rad**2
 eligible=selected&good
 area=int(selected.sum());n=int(eligible.sum());v=(b[eligible]-a[eligible]).astype(np.float64)
 Y=a[eligible]
 res={**id,'EPSG3979XY':[cx,cy],'pixels':area,'valid':n,'lowGroundM':float(Y.min()) if n else None,
      'medianHeightM':float(np.median(v)) if n else None,'p90M':float(np.percentile(v,90)) if n else None,
      'maxM':float(v.max()) if n else None}
 res['qualifiedNumericalOnly']=bool(n and n/area>=.98 and res['lowGroundM']>1 and res['p90M']<=.40 and res['maxM']<=1.25)
 marks.append(res)
manifest={'window':[c,r,w,h],'datasetAffine':list(gt),'dimensions':sz,
         'sourceEPSG':3979,'sourceURLs':urls,'explicitSourceETags':etags,'verticalDatum':'CGVD2013 from paired NRCan metadata; same 2020 epoch.'}
reply={'scope':'Private DTM/DSM differential check; no claim of present vegetation or permission to remove land-cover or change modeled roots yet.',
       'prelockSHA256':hashlib.sha256(raw).hexdigest(),'survey':manifest,'results':marks}
args.receipt.write_text(json.dumps(reply,indent=2)+'\n')
for x in marks:print(x['x'],x['z'],x['valid'],x['p90M'],x['maxM'],x['qualifiedNumericalOnly'])
