"""
Private one-shot package; only aggregate receipts, no held coordinates or elevations written.
Authenticate geometry/role/coverage and completed metadata before the first point-decoding call.
"""
from geometry import Geometry,D,sha,require
from laspy import CopcReader
from laspy.copc import Bounds
from collections import defaultdict,Counter
from pathlib import Path
from pyproj import Transformer
from hashlib import sha256
import importlib,json,sys
import numpy as np
packed=importlib.import_module('held-source')
SROOT='8d238a631138edd7e72a00e31a730691bb1fb1c3ddf1c0c568937b0b2880f4ff'
g=Geometry(Path(sys.argv[1]),sys.argv[2]);proof=g.guard();prelock=json.loads((D/'prelock.json').read_bytes());area=g.geographical_area(prelock)
require(g.collarOk and area['pass'],'HOLD geometry preflight before any unblind')
require(sys.argv[3]=='verified-once','explicit held-only custody approval')
res=D/'HELD-ONE-SHOT.json'
require(not res.exists(),'blind score already exists; do not repeat read')
ToRaw=Transformer.from_crs(3979,2961,always_xy=True)
ToGame=Transformer.from_crs(2961,4326,always_xy=True)
ToBook=Transformer.from_crs(2961,3979,always_xy=True)
r=packed.Ranges(SROOT);pin=r.meta
bins=defaultdict(list);seen=set();used=sha256();subtotal=[]
with CopcReader(r) as read:
 h=read.header
 require(h.point_format.id==6 and h.parse_crs().to_epsg()==2961 and pin['scaleXYZ']==h.scales.tolist() and pin['offsetXYZ']==h.offsets.tolist(),'replay authentic source CRS and exact scale/offsets')
 dims=set(h.point_format.dimension_names)
 require(dims.issuperset({'X','Y','Z','gps_time','classification','synthetic','withheld','overlap','return_number','number_of_returns'}),'all prelocked validity bits present')
 for index,rec in enumerate(prelock['partition']['rectangles']):
  W,S,E,N=rec['nativeBoxWestSouthEastNorth']
  A=np.linspace(W,E,33);B=np.linspace(S,N,33)
  U=np.concatenate([A,A,np.full(33,W),np.full(33,E)])
  V=np.concatenate([np.full(33,N),np.full(33,S),B,B])
  native=np.stack(ToRaw.transform(U,V),axis=1)
  lo=native.min(0)-.002;hi=native.max(0)+.002 # bounded 2-mm range pad for transform extrema only; exact half-open polygon is unchanged.
  p=read.query(Bounds(lo,hi))
  x=np.asarray(p.x);y=np.asarray(p.y);j,k=ToBook.transform(x,y)
  a=(j>=W)&(j<E)&(k>=S)&(k<N)
  c=np.asarray(p.classification);radius=np.asarray(p.overlap)
  returnNumber=np.asarray(p.return_number);returnCount=np.asarray(p.number_of_returns)
  valid=a&(c==2)&(returnNumber==1)&(returnCount==1)&~np.asarray(p.synthetic).astype(bool)&~np.asarray(p.withheld).astype(bool)&~radius.astype(bool)
  p=p[valid];x=x[valid];y=y[valid];j=j[valid];k=k[valid]
  z=np.asarray(p.z);gps=np.asarray(p.gps_time)
  require(np.isfinite(z).all()and np.isfinite(gps).all(),'all source flagged rows finite')
  geom=g.world(*ToGame.transform(x,y))
  o,b,w=g.calc(geom,cell=rec['parentCell'])
  require(np.isfinite(o).all()and np.isfinite(b).all(),'no points escape the frozen exact old + candidate triangles; do not select by error')
  ints=np.stack([p.X,p.Y,p.Z],axis=1);src=np.asarray(p.point_source_id)
  ro=o-g.dy-z;rn=b-g.dy-z
  keys=np.stack([np.floor(j),np.floor(k)],axis=1).astype(int);rawN=0;dups=0
  for i,(ev,nv) in enumerate(keys):
   xyz=tuple(map(int,ints[i]))
   sig=xyz+(float(gps[i]),1)
   if sig in seen:
    dups+=1
    continue
   seen.add(sig);used.update(np.asarray(xyz,dtype='<i4').tobytes());used.update(np.array([gps[i]],dtype='<f8').tobytes())
   bins[(ev,nv)].append((ro[i],rn[i],tuple(rec['parentCell']),index));rawN+=1
  subtotal.append({'window':index,'parentCell':rec['parentCell'],'envelopePointCount':int(len(a)),'insideOriginal12mRect':int(a.sum()),
    'insideClassesBeforeFlags':{str(int(n)):int((a&(c==n)).sum())for n in sorted(np.unique(c[a]))},
    'qualifyingGroundAfterDedup':rawN,'discardDuplicates':dups,'pointSourceIdsOfAdmitted':sorted(map(int,np.unique(src)))})
unique=[]
for Q in sorted(bins):
 a=bins[Q]
 require(len({(q[2],q[3])for q in a})==1,'one cell in one fixed rectangle/fold')
 m=np.asarray([[u,v]for u,v,_,_ in a]);unique.append([float(np.median(m[:,0])),float(np.median(m[:,1])),a[0][2],a[0][3]])
R=np.asarray([[u,v]for u,v,_,_ in unique]);parents=Counter(q[2]for q in unique);testCells=len(R)
def stats(X):
 if len(X)==0:return None
 labels=['P0','P50','P90','P95','P100']
 return {'abs':dict(zip(labels,map(float,np.quantile(np.abs(X),[0,.5,.9,.95,1])))),
    'signedMedianM':float(np.median(X))}
assert len(subtotal)==15
old=stats(R[:,0])if testCells else None;new=stats(R[:,1])if testCells else None
if testCells:
 for i,n in enumerate(subtotal):
  x=np.array([[u,v]for u,v,_,ix in unique if ix==i],float)
  n.update({'distinct1mBlindedResidualMedians':int(len(x)),'stock':stats(x[:,0])if len(x)else None,'candidate':stats(x[:,1])if len(x)else None})
eligible_parents=sum(x>=32 for x in parents.values())
checks={'gte1000Unique':testCells>=1000,'gte6OriginalParentsWith32Each':eligible_parents>=6,'oldP90Gte1m':bool(old and old['abs']['P90']>=1.),
 'newP90Lte30cm':bool(new and new['abs']['P90']<=.30),'contiguousCorrectedAreaAtLeast4000m2':area['pass'],'exactOldRimAndContinuous2mStockCollar':g.collarOk}
terminal='PASS numerical and geometry custody only; normal optics, route and contact not tested' if all(checks.values()) else 'HOLD by preregistered evidence; no native-visual promotion'
docs={'scope':'Only 15 predeclared half-open EPSG:3979 rectangles, full-resolution NRCan 2020 original class-2 single-return bare earth, per-cell median residual of exact old/new triangle heights at actual held point XY. Author raster masked before read; same 2020 regional survey may feed both products. No raw elevations/coordinates in this receipt.',
 'decision':terminal,'candidateManifestSHA256':g.m,'independentStockPositionSHA256':g.s['pins']['position']['sha256'],'candidateMeshSHA256':sha((Path(sys.argv[1])/'mesh.json').read_bytes()),'heldSourcePinSHA256':SROOT,'prelockSHA256':packed.S,
 'actualWireRanges':list(sorted(r.logs.values())),'actualWireBytes':r.total,'objects':[pin['sourceURL']],'geo':proof,'area':area,
 'heldPointsQualifiedDistinct':len(seen),'heldUnique1mCells':testCells,'parentsWith32OrMoreMedians':eligible_parents,
 'allHeldCellCountsByParent':{','.join(map(str,k)):v for k,v in sorted(parents.items())},'heldRawStreamIntegerXYZGpsSHA256':used.hexdigest(),
 'stock':old,'candidate':new,'thresholds':checks,'perWindow':subtotal}
res.write_text(json.dumps(docs,indent=2)+'\n')
print(json.dumps({k:docs[k]for k in ['decision','heldPointsQualifiedDistinct','heldUnique1mCells','parentsWith32OrMoreMedians','allHeldCellCountsByParent','stock','candidate','thresholds','actualWireBytes']},indent=2))
