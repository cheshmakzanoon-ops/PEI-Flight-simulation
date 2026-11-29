"""Literal source-coordinate partition, no elevations read. Run using the stock.json beside this script."""
from pathlib import Path
from collections import Counter
import json,sys
import numpy as np
from pyproj import Transformer
s=json.loads(Path(sys.argv[1]).read_text())
G=s['geo'];lon0,lat0=G['origin']['lon'],G['origin']['lat']
P=Transformer.from_crs(4326,3979,always_xy=True)
def xy(e):
 x,z=np.asarray(e,dtype=float)[...,[0,2]].T
 return np.stack(P.transform(lon0+x/G['lonM'],lat0-z/G['latM']),axis=-1)
poly=np.stack([xy(r['xyz']) for r in s['rows']]);rim=np.stack([xy(r['xyz']) for r in s['rim']])
bmin=poly.min((0,1));bmax=poly.max((0,1))
boxes=np.array([[2430303,340448],[2430724,340866]])
bc=np.array([[boxes[0,0],boxes[0,1]],[boxes[0,0],boxes[1,1]],[boxes[1,0],boxes[1,1]],[boxes[1,0],boxes[0,1]]])
def cross(A,B):return A[...,0]*B[...,1]-A[...,1]*B[...,0]
def convex_contains(p,q):
 a=q[:,None,:];b=np.roll(q,-1,axis=0)[:,None,:]
 c=cross(b-a,np.asarray(p)[None,...]-a)
 return (c>=-5.e-9).all(0)|(c<=5.e-9).all(0)
def d2_seg(p,a,b):
 v=b-a; q=p-a
 t=np.clip(np.sum(q*v,axis=1)/np.dot(v,v),0,1)
 y=q-t[:,None]*v
 return (y*y).sum(1)
pitch,size,phase,moat,rim_min=26,12,0,6,10
j0,i0=np.floor(bmin/pitch).astype(int)[::-1];j1,i1=np.ceil(bmax/pitch).astype(int)[::-1]
rows=[]
for j in range(j0,j1+1):
 for i in range(i0,i1+1):
  x,z=i*pitch+phase,j*pitch+phase
  p=np.array([[x,z],[x+size,z],[x+size,z+size],[x,z+size]],dtype=float)
  ix=next((k for k,q in enumerate(poly) if convex_contains(p,q).all()),None)
  if ix is None:continue
  md2=float('inf')
  for a,b in rim:
   ds=d2_seg(p,a,b).min()
   vec2=np.array([[x,z],[x+size,z],[x+size,z+size],[x,z+size]],float)
   for u,v in zip(vec2,np.roll(vec2,-1,axis=0)):
    # By convex parent containment no proper intersection with external rim.
    ds=min(ds,d2_seg(np.stack([a,b]),u,v).min())
   md2=min(md2,ds)
  if md2<rim_min**2:continue
  rows.append({'nativeBoxWestSouthEastNorth':[x,z,x+size,z+size],'parentCell':s['rows'][ix]['cell'],'nearestRimMetres':round(md2**.5,6)})
T=Transformer.from_crs(3979,2954,always_xy=True)
def names(points):
 mm=1000
 e,n=np.array(T.transform(*np.asarray(points,dtype=float).reshape((-1,2)).T))
 E=np.arange(np.floor(e.min()/mm)*mm,np.floor(e.max()/mm)*mm+1,mm,dtype=int)
 N=np.arange(np.floor(n.min()/mm)*mm,np.floor(n.max()/mm)*mm+1,mm,dtype=int)
 return [f'pei_2020_{u}_{v}.copc.laz' for v in N.tolist() for u in E.tolist()]
corners=[]
for q in rows:
 a,b,c,d=q['nativeBoxWestSouthEastNorth'];corners.extend([[a,b],[c,b],[c,d],[a,d]])
per=Counter('%d,%d'%tuple(q['parentCell']) for q in rows)
Itot=len(rows)*size**2
assert len(per)>=6 and Itot>=2000,(len(rows),per)
J=[]
for LL in [(2430513.5,340657.)]:
 x,z=LL; inv=Transformer.from_crs(3979,4326,always_xy=True)
 m=np.asarray(inv.transform([x-.5,x+.5,x,x],[z,z,z-.5,z+.5]))
 d=(m[:,[1,3]]-m[:,[0,2]])*np.array([[G['lonM']],[-G['latM']]])
 J=d.tolist()
doc={'scope':'Coordinate-only prelock; no newly dated DTM, DSM, COPC elevation, intensity or imagery read.',
   'EPSG':3979,'vertical':{'name':'CGVD2013 orthometric metres','registry':'EPSG:6647 (declared DTM product metadata); reject point header/independently authoritative project manifest mismatch (do not infer datum from matching elevations)'},
   'DTMProject':{'record':'https://open.canada.ca/data/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b','license':'https://open.canada.ca/en/open-government-licence-canada','url':'https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/PEI-Prince_Edward_Island_2020-1m-dtm.tif','etag':'"9e5249deef1137ddcce504d6f4bca1a9-131"','expectedBytes':34973844421,'expectedFirst8192ByteSHA256':'cc460f169f0da291f44141df45e2ddda8098bdfa66db86f95895ef992f28fdd5','maximumRawRasterBoxWestNorthEastSouth':[2430303,340866,2430724,340448]},
   'originalPointSource':{'record':'https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947','root':'https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/','filenameTileNamingSRS':2954,'pointSRS':2961,'aabbFiles':names(bc),'requiredActualHoldFiles':names(corners),'bindHeadersRangesContentSHAAndMetadataBeforeUnblinding':True,'longitudeLatitudeAlwaysXY':True},
   'stockWorldToProduct':{'xy':G,'3979UnitJacobianToWorldXZAtCropCentre':J,'stockGroundRenderLiftSeparatedMetres':0.12,'stockComparison':'exact stock N112 indexed triangle per acquisition point, sample measured after remove original 0.12m render lift; no best-fit vertical shift'},
   'partition':{'nativePitch':pitch,'holdSideM':size,'holdOffsetM':phase,'select':'west=26i,south=26j; all four corners in one fixed actual r187 parent and >=10m from actual union boundary','excludeAuthorDTMCentresIfInsideChebyshevExpandedHoldBoxesByM':moat,'cornersMinimumDistanceToClosedOuterRimM':rim_min,'maximumSourceCellCentresInBlind':Itot,'bounds3979ExactCapture':np.stack([bmin,bmax]).tolist(),'fullWindowCountsByParent':dict(sorted(per.items())),'rectangles':rows},
   'blindFold':'Half-open 12x12 box; class2, return=1,totalReturns=1, !withheld, !synthetic, !overlap. Deduplicate (source raw EPSG2961 scaled integer XYZ, GPS pulse ID or time, returnIndex); if validity flags or XY/VCRS source proof missing, HOLD. For each EPSG3979 1m half-open cell floor(E),floor(N), use median residual of predictions at actual point XY, no centre/median height approximating tilted slopes or intensity gating. Equal weight per 1m cell; all finite effective receipts, nodata count explicit. Non-overlapping training area by private author grid masking; related survey only, not independently dated capture.'}
print(json.dumps(doc,indent=2,ensure_ascii=False))
