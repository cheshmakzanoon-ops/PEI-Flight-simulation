"""Tie literal drawn bank positions to dated source pixels; no water classification."""
from pathlib import Path
import math,sys,json,hashlib,gzip
from osgeo import osr,gdal
import numpy as np
gdal.UseExceptions();osr.UseExceptions()
here=Path(__file__).resolve().parent
w,repo=map(Path,sys.argv[1:]);cfg=json.loads((here/'window-prelock.json').read_text())
sha=lambda x:hashlib.sha256(x).hexdigest()
raw=(here/'old-curtain-200-202.f32').read_bytes();assert sha(raw)=='406183a6265c12315adcb6641408bab81d783ba6f22f0f71942e2e30e40d8e20'
p=np.frombuffer(raw,dtype='<f4').reshape(-1,3);assert len(p)==18
assets={}
for kind,key in [('dtm','93c9b02cf30096650c252e8299b3b0c4672aa8dcf48837bbd0985cffbb3d616b'),
 ('dsm','a8b4d66c00fe586f3b13b41ed6718de3ef43dddf6c3307e4b04c144db833f7dd')]:
 assert sha((w/(kind+'.head')).read_bytes())==key
 s=gdal.Open(str(w/(kind+'.tif')));assert s.GetSpatialRef().GetAuthorityCode(None)=='3979'
 assert s.GetGeoTransform()==(2425820.,1.,0,287420.,0,-1.)
 a=s.ReadAsArray().astype('<f4');assert a.shape==(165,310)
 assets[kind]=(a,s.GetRasterBand(1).GetNoDataValue())
U,V=osr.SpatialReference(),osr.SpatialReference()
for s,k in [(U,4326),(V,3979)]:s.ImportFromEPSG(k);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
t=osr.CoordinateTransformation(U,V)
R=math.pi/180;E=6.69437999014e-3;H=6378137;v=1-E*math.sin(46.5*R)**2
kx=H*R*math.cos(46.5*R)/math.sqrt(v);kz=H*(1-E)*R/(v**1.5)
web=repo/'public/world';c=json.loads((web/'cover.json').read_text())
cb=(web/c['file']).read_bytes();assert sha(cb)==c['compressedSha256']
cover=np.frombuffer(gzip.decompress(cb),dtype=np.uint8).reshape(c['height'],c['width'],2)[:,:,1].astype(float)
a0,b0,c0,d0=c['bounds'];lx,rx=(a0+63.2)*kx,(c0+63.2)*kx;tz,bz=(46.5-d0)*kz,(46.5-b0)*kz
def signed(x,z):
 ax=(x-lx)/(rx-lx)*c['width']-.5;az=(z-tz)/(bz-tz)*c['height']-.5
 i,j=math.floor(ax),math.floor(az);u,v=ax-i,az-j
 a,b=cover[j,i:i+2];c1,d=cover[j+1,i:i+2]
 return float(2*((1-v)*((1-u)*a+u*b)+v*((1-u)*c1+u*d)-128))
def val(data,x,z):
 a,nodata=data
 e,n,*_=t.TransformPoint(-63.2+x/kx,46.5-z/kz)
 s,h=e-2425820-.5,287420-n-.5;i,j=math.floor(s),math.floor(h)
 if i<0 or j<0 or i>=a.shape[1]-1 or j>=a.shape[0]-1:return None
 b=a[j:j+2,i:i+2].astype(float);u,v=s-i,h-j
 if not np.isfinite(b).all() or np.any(b==nodata):return None
 return float((1-v)*((1-u)*b[0,0]+u*b[0,1])+v*((1-u)*b[1,0]+u*b[1,1]))
def statistics(x):
 a=sorted(v for v in x if v is not None)
 return {'n':len(a),'quantiles0_10_50_90_100':np.quantile(a,[0,.1,.5,.9,1]).tolist() if a else None}
Rout=[]
for f,l in cfg['spans']:
 a=np.unique(p[f-1200:l-1200],axis=0);xs=np.unique(a[:,[0,2]],axis=0).astype(float);assert len(a)==4 and len(xs)==2
 vector=xs[1]-xs[0];d=math.hypot(*vector);towardsLand=np.array([vector[1],-vector[0]])/d
 assert towardsLand[1]<-.9
 upper=[float(np.max(a[(a[:,0]==x)&(a[:,2]==z),1])) for x,z in xs]
 ts=np.linspace(.05,.95,19);profiles={}
 for n in range(-16,25):
  xy=xs[0]+ts[:,None]*vector+n*towardsLand
  dt=[val(assets['dtm'],*r) for r in xy];ds=[val(assets['dsm'],*r) for r in xy]
  profiles[str(n)]={'bare':dt,'surface':ds,'signed':[signed(*r) for r in xy]}
 e=np.array(upper);old=e[0]+(e[1]-e[0])*ts-.72
 on=profiles['0']['bare']
 count={}
 for n in range(-16,25):
  g=profiles[str(n)]; pairs=[(a,b) for a,b in zip(g['bare'],g['signed']) if a is not None]
  count[str(n)]={'stockPositive':sum(b>=0 for _,b in pairs),'knownHistoricOverSeaPlusQuarter':sum(a>.195 for a,_ in pairs),
   'stockPositiveHistoricalAtOrBelowGameSea':sum(b>=0 and a<=-.055 for a,b in pairs)}
 Rout.append({'classificationContrast':count,'quad':f//6,'lengthM':d,'visualTopEndpointsM':upper,'datedSourceMinusStockTerrainYAfterCurtainLift':statistics([y-x if y is not None else None for x,y in zip(old,on)]),
 'profiles':{str(n):{'bare':statistics(s['bare']),'surfaceMinusBare':statistics([b-a if a is not None and b is not None else None for a,b in zip(s['bare'],s['surface'])])} for n,s in [(int(k),v) for k,v in profiles.items()]},
 'landwardHistoricalGradientMPerM':statistics([(b-a)/16 if a is not None and b is not None else None for a,b in zip(profiles['4']['bare'],profiles['20']['bare'])])})
print(json.dumps({'scope':cfg['purpose'],'sourceExcerptSHA':sha(raw),'originalFullP':cfg['receiverPositionSHA'],'rawLE':{k:sha(a.tobytes()) for k,(a,_) in assets.items()},'quads':Rout},indent=2))
