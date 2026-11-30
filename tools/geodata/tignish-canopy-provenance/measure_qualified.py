"""Historical area-support comparison; does not identify or remove individual trees."""
from pathlib import Path
import argparse,hashlib,json
import numpy as np
from scipy.spatial import cKDTree,ConvexHull,QhullError
ROOT=Path(__file__).resolve().parent
CROP='506efd2ca76d81095b33d49db1683bb0ab8b2ecbb3d5d07fab06d7547ef74adc'
BOXES=(
 ('C0',421268.996,5200979.632,421284.169,5200985.595),
 ('C1',421271.913,5201001.201,421289.031,5201007.128),
 ('C2',421269.597,5200989.550,421291.093,5200997.098),
)
def quant(xs):
 q=np.asarray(xs,dtype=float);q=q[np.isfinite(q)]
 if not len(q):return None
 return {'count':len(q),'min':float(q.min()),'median':float(np.median(q)),'p90':float(np.quantile(q,.9)),'p95':float(np.quantile(q,.95)),'max':float(q.max())}
def supported_plane(e,n,points):
 offsets=points[:,:2]-[e,n]
 try:
  h=ConvexHull(offsets)
 except QhullError:return None,None
 if (h.equations[:,-1]>0).any():return None,None
 A=np.c_[offsets,np.ones(len(offsets))];z=points[:,2]
 b,*_=np.linalg.lstsq(A,z,rcond=None)
 resid=float(np.sqrt(np.mean((A@b-z)**2)))
 return (float(b[-1]),resid)if resid<=.3 else(None,resid)
def main():
 p=argparse.ArgumentParser();p.add_argument('--source',type=Path,default=ROOT/'SMALL-FLAGGED.npz');p.add_argument('--grid',type=Path,default=ROOT/'QUALIFIED-1M-GRID.json');args=p.parse_args()
 assert hashlib.sha256(args.source.read_bytes()).hexdigest()==CROP
 points=np.load(args.source,allow_pickle=False)['points'];points=points[~np.any(points[:,7:]!=0,axis=1)]
 x0=421264;y0=5200975;x1=421296;y1=5201013
 small=points[(points[:,0]>=x0-7)&(points[:,0]<x1+7)&(points[:,1]>=y0-7)&(points[:,1]<y1+7)]
 ground=small[small[:,3]==2]
 classified=small[small[:,3]==6]
 assert len(ground)>200 and len(classified)>20
 floor=cKDTree(ground[:,:2]);roof=cKDTree(classified[:,:2]);allR=cKDTree(small[:,:2])
 xx,yy=np.meshgrid(np.arange(x0+.5,x1,1.),np.arange(y0+.5,y1,1.))
 grid=np.c_[xx.ravel(),yy.ravel()]
 groundDistance,ii=floor.query(grid,k=8)
 roofDistance,_=roof.query(grid,k=1)
 emptyDistance,_=allR.query(grid,k=1)
 roofOutside=roofDistance>1.5
 squares=np.floor(small[:,:2]).astype(int)
 cells={}
 for i,(x,y)in enumerate(squares):
  if x0<=x<x1 and y0<=y<y1:
   cells.setdefault((x,y),[]).append(i)
 allcells=[]
 def num(z):
  return float(z)if np.isfinite(z)else None
 for k,(e,n)in enumerate(grid):
  pts=small[np.asarray(cells.get((int(e),int(n)),[]),int)]
  dz,idx=groundDistance[k],ii[k]
  okay=dz[-1]<=3.
  gz=ground[idx,2]
  wg=1./(0.25+dz**2)
  base=float(np.average(gz,weights=wg))if okay else np.nan
  med=float(np.median(gz))if okay else np.nan
  plane,resid=supported_plane(e,n,ground[idx])if okay else(None,None)
  u=pts[(pts[:,3]==1)&(pts[:,4]==1)];n0=len(u);cl2=int((pts[:,3]==2).sum());cl6=int((pts[:,3]==6).sum())
  # Higher unclassified returns are kept distinct from identified vegetation.
  upper=u[:,2] if len(u)else np.empty(0)
  p95=float(np.quantile(upper,.95))if n0>=3 else np.nan
  allcells.append(dict(e=float(e),n=float(n),returns=len(pts),unclassified=n0,class2=cl2,class6=cl6,
     ground8Within3m=bool(okay),nearestReturnDistance=float(emptyDistance[k]),nearestClass6=float(roofDistance[k]),
     floorIDW=num(base),floorMedian=num(med),floorSupportedPlane=plane,floorRMS=resid,unclassifiedP95=num(p95),
     heightAboveGroundIDW=num(p95-base),heightAboveGroundMedian=num(p95-med),
     heightAboveSupportedPlane=num(p95-plane)if plane is not None else None,class6Excluded=bool(not roofOutside[k]),
     physicalSourceIDs=len(np.unique(pts[:,6]))))
 args.grid.write_text(json.dumps(dict(scope='Historical exact COPC neighbourhood. No tree identity or present-day vegetation removal authority. Height is relative to two local historical ground estimators.',
                              originGridEPSG2961=[x0,y0],size=[x1-x0,y1-y0],sourceCropSHA=CROP,cells=allcells),separators=(',',':'))+'\n')
 rows=[]
 for role,x,y,u,v in BOXES:
  # Include all cell centers in fixed rectangle. This is neither a 3D crown footprint nor a precise slant-line ray.
  these=[q for q in allcells if x<=q['e']<=u and y<=q['n']<=v]
  qguard=lambda q:q['heightAboveSupportedPlane'] is not None and not q['class6Excluded']
  guard=[q for q in these if qguard(q)]
  coefficients=[]
  for dd in (-1,0,1):
   for ee in (-1,0,1):
    z=[q for q in allcells if x+dd<=q['e']<=u+dd and y+ee<=q['n']<=v+ee]
    a0=np.array([q['heightAboveSupportedPlane']for q in z if qguard(q)])
    coefficients.append(dict(shiftEN=[dd,ee],sampleCells=len(z),qualified=len(a0),above6m=int((a0>=6).sum()),
                             above9m=int((a0>=9).sum()),above12m=int((a0>=12).sum())))

  support=[q['heightAboveGroundIDW']for q in guard];m=[q['heightAboveGroundMedian']for q in guard]
  heights=np.array([q['heightAboveSupportedPlane']for q in guard])
  rows.append(dict(role=role,axisRectangleEPSG2961=[x,y,u,v],areaSampleCells=len(these),
   groundQualified=sum(q['ground8Within3m']for q in these),nearClass6Excluded=sum(q['class6Excluded']for q in these),
   elevatedUnclassifiedValidCells=len(guard),returnsPerCell=quant([q['returns']for q in these]),
   relativeTopSupportedPlaneM=quant(heights),relativeTopHeightIDWM=quant(support),relativeTopHeightMedianM=quant(m),
   oneMeterRegistrationSensitivity=coefficients,
   twoGroundModelAgreementM=quant(np.abs(heights-np.array(m))),
   aboveThresholdM={str(t):int((heights>=t).sum())for t in (1,3,6,9,12,15,18)}))
 print(json.dumps(dict(scope='Accessible archived public 2020 COPC exact local area evidence. No vegetation class3–5 exists. Numeric upper heights are unclassified returns, cannot identify living crowns, update the old hold or make 2026 claims.',
  rootCrop=CROP,detailedGridSHA=hashlib.sha256(args.grid.read_bytes()).hexdigest(),
  projection='EPSG:2961 literal sampled horizontal CRS',
  plan='Use axis-aligned source-derived rectangles, not billboard raster resolution or precise slant-ray volume. Center by 1m; p95 of class1 first returns with ≥3; nearest 8 unflagged class2 ≤3m; local horizon support convex hull+ground plane RMS≤0.30m, IDW/median references; exclude within1.5m of class6; fixed ±1m e/n shifts; no assumption that unclassified=vegetation.',
  focusClassCounts={str(int(k)):int(v)for k,v in zip(*np.unique(small[:,3],return_counts=True),strict=True)},
  rows=rows),indent=2,allow_nan=False))
if __name__=='__main__':main()
