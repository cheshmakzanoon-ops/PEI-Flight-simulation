"""Geometry-only lock: exact stock cohort, four roof spans, crop/split and metrics."""
import gzip,hashlib,json,sys,math
from pathlib import Path
import numpy as np
from osgeo import ogr,osr
ogr.UseExceptions()
C,W,B,R=map(Path,sys.argv[1:5])
H=lambda b:hashlib.sha256(b).hexdigest()
def pinned(p,h):
 q=p.read_bytes();assert H(q)==h,(p,H(q));return q
ATLAS='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'
INDEX='fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0'
WIRE='f85f4770827eb4dafbef690ce3b4bb6d47d59418676a09d6188f45bd4d187daa'
POS='c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf'
OWN='e6d3149d4459c220c26d840d89c931b735d258ba64b9bd20af896eca8d18ba99'
ROW='3f7caeb166ef84fbc8ab6006c852b00af7db6250f4a9d571e3f5190cdb29b083'
PORT='f7899d24ce55d16e45128022002d40e502b3d4b9603c1d1f4cc76375411909ec'
atlas=C/'public/world/buildings'
o=json.loads(pinned(B/'OWNER-PACKET.json',OWN))
w=json.loads(pinned(W/'ROWS.json',ROW))
r=json.loads(pinned(R/'receipt.json',PORT))['samePhysicalFrame']
p=np.frombuffer(pinned(W/'old.position',POS),'<f4').reshape(-1,3)
assert len(p)==28686
tiles=json.loads(pinned(atlas/'index.json',INDEX));row=next(x for x in tiles['tiles'] if x['id']=='q032122')
raw=pinned(atlas/'tiles.pack',ATLAS);selected=raw[row['offset']:row['offset']+row['bytes']]
assert H(selected)==row['sha256']==o['wire']==WIRE
cases=json.loads(gzip.decompress(selected))['features']
assert len(cases)==len(w['rows'])==528
def axis(e):
 s=osr.SpatialReference();s.ImportFromEPSG(e);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
geog=axis(4326);lambert=axis(3979)
transform=osr.CoordinateTransformation(geog,lambert)
inv=osr.CoordinateTransformation(lambert,geog)
# Literal authored simulation geo.ts WGS84 mapping: in metres, X east/Z south.
latMetres=111161.08375388647
lonMetres=76762.59317717304
orient=np.array(o['oldAnchor'])
def poly(q):
 r=ogr.Geometry(ogr.wkbLinearRing)
 for x,y in np.r_[q,q[:1]]:r.AddPoint_2D(float(x),float(y))
 b=ogr.Geometry(ogr.wkbPolygon);b.AddGeometry(r);assert b.IsValid();return b
def apXY(rng):
 return np.asarray([transform.TransformPoint(*v)[:2] for v in rng])
def apert(q):
 VP=np.array(r['projection']).reshape(4,4).T@np.array(r['inverse']).reshape(4,4).T
 screen=(VP@np.c_[q,np.ones(len(q))].T).T
 assert (screen[:,3]>1.).all()
 return (screen[:,:2]/screen[:,3,None]*[1,-1]+1)*[600,380]
def model_to_native(xyz):
 return apXY(zip(xyz[:,0]/lonMetres-63.2,46.5-xyz[:,2]/latMetres))

sp={}
used=[]
for f in o['owners']:
 i=f['id'];start,stop=f['roof'];rs,re=f['row'];t=p[start:stop].astype('d')+orient
 assert not f['row'][0] in o['reservedV3']
 assert [rs,re]==w['rows'][i]['range'] and stop==re
 assert len(cases[i]['footprint'])==len(f['ring']) and not cases[i].get('holes')
 assert not any(w['rows'][i][name] for name in ('home','farm','observed','namedStation'))
 assert len(np.unique(t[:,1]))==1
 original=p[rs:stop]
 eave=t[0,1];oldWorld=np.array(f['ring'])+orient
 footprint=apXY(cases[i]['footprint'])
 engine=model_to_native(oldWorld)
 assert np.linalg.norm(footprint-engine,axis=1).max()<.0007
 q0=poly(footprint);A=q0.Area()
 g=apert(t).reshape(-1,3,2)
 area=sum(poly(x).Area()for x in g)
 d=np.linalg.norm(t-r['eye'],axis=1)
 if len(t)%3:raise ValueError('nonindexed triangles only')
 xx=np.array(w['rows'][i]['rawPlan']);assert np.linalg.norm(oldWorld[:,[0,2]]-xx,axis=1).max()<.00008
 # Derived axes only: ridge-normal bearings from four longest original
 # sides (plus true orthogonal reciprocal), plus immutable 15deg bearings.
 sides=np.roll(footprint,-1,axis=0)-footprint
 lengths=np.linalg.norm(sides,axis=1)
 k=np.argsort(-lengths,kind='stable')[:4]
 angles=sorted(set(list(np.arange(0,180,15,dtype=float))+[
  round(float(a%180),9)for j in k for a in (math.degrees(math.atan2(*sides[j,::-1])),math.degrees(math.atan2(*sides[j,::-1]))+90)]))
 center=np.mean(footprint,axis=0)
 sp[i]={'id':i,'row':[rs,re],'roof':[start,stop],'ownedWallVertices':start-rs,'sourceFeatureSHA':f['feature'],
  'oldCapFloat32SHA':H(p[start:stop].tobytes()),'oldRoofY':float(eave),'toeRange':[float(min(oldWorld[:,1])),float(max(oldWorld[:,1]))],
  'oldPlanNative3979':footprint.tolist(),'ownerAxisNormalDegrees':angles,'nativeCenter':center.tolist(),
  'nativeAreaM2':float(A),'oldCapProjectedAreaPx2':float(area),'distanceToOriginalPortEyeM':[float(d.min()),float(d.max())],
  'oldRoofSceneBounds':np.column_stack([t.min(axis=0),t.max(axis=0)]).tolist(),
  'nearestSourceLocalFactsOnly':True}
 used.extend(footprint.tolist())
assert list(sp)==[64,206,59,5]
xy=np.asarray(used);origin=(2261621,371370)
lo=np.floor(xy.min(axis=0)).astype(int)-7;hi=np.ceil(xy.max(axis=0)).astype(int)+7
x,y,wid,hei=map(int,[lo[0]-origin[0],origin[1]-hi[1],hi[0]-lo[0],hi[1]-lo[1]])
BLOB=(w,h)=(197442,108635)
assert 0<=x<x+wid<=w and 0<=y<y+hei<=h and wid<180 and hei<180
blockIds=[j*386+i for j in range(y//512,(y+hei-1)//512+1) for i in range(x//512,(x+wid-1)//512+1)]
assert len(blockIds)<=4
X,Y=np.meshgrid(origin[0]+np.arange(x,x+wid)+.5,origin[1]-np.arange(y,y+hei)-.5)
# No random or height-based split. One quarter of separated 2 m squares
# held before input is opened. Chebyshev 1 m buffer excludes adjacent
# one-metre author centers (including diagonal). All negative cells kept
# in support denominators; no per-case iteration over alternate splits.
F=np.mod(np.floor(X/2).astype('int64')+3*np.floor(Y/2).astype('int64'),4)
PX=lambda T:np.column_stack([X[T],Y[T]])
def polygonCells(g):
 d=g.GetEnvelope()
 sel=(X>=d[0])&(X<=d[1])&(Y>=d[2])&(Y<=d[3])
 ans=np.zeros_like(sel)
 for a,b in np.argwhere(sel):ans[a,b]=bool(g.Contains(ogr.CreateGeometryFromWkt(f'POINT ({X[a,b]} {Y[a,b]})')))
 return ans
lock={}
from scipy.ndimage import maximum_filter
for i,b in sp.items():
 g=poly(np.array(b['oldPlanNative3979']))
 low=g.Buffer(-1.25,24)
 inside=polygonCells(g)
 safe=polygonCells(low) if not low.IsEmpty() else np.zeros_like(inside)
 h=safe & (F==1)
 train=safe & (F!=1) & (~maximum_filter(h,3,mode='constant'))
 otherCuts=[poly(apXY(k['footprint']))for j,k in enumerate(cases)if j!=i and not k.get('holes') and any((lo[0]-4<q[0]<hi[0]+4 and lo[1]-4<q[1]<hi[1]+4)for q in apXY(k['footprint']))]
 # Take no DSM as open ground unless outside every other signed local
 # stock plan by >2m, beyond the target by >1.5m and within 5.5m.
 G=g.Buffer(5.5,16).Difference(g.Buffer(1.5,16))
 for p2 in otherCuts:G=G.Difference(p2.Buffer(2,16))
 ground=polygonCells(G)
 # Fixed exterior contrast/horizontal/vertical near-edge consistency is not a
 # mount/eave proof. Whole-perimeter seam demands held edge landmarks.
 inedge=inside & (~safe) & (F==3)
 def cells(on):return np.column_stack(np.nonzero(on)).tolist()
 b['counts']={'strict':int(safe.sum()),'trainPreHeight':int(train.sum()),'heldPreHeight':int(h.sum()),'groundExterior':int(ground.sum()),'seamHeldReserved':int(inedge.sum())}
 lock[i]={**b,'train':cells(train),'held':cells(h),'ground':cells(ground),'seamHeldRestrictedNoFit':cells(inedge)}
cat=Path('CATALOG.json').read_bytes();head=json.loads(cat)
assert head['id']=='PEI-Prince_Edward_Island_2020-1m'
assert head['properties']['datetime']=='2020-09-15T12:00:00Z'
originURL='https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/'+head['id']
assert all(head['assets'][k]['href']==originURL+'-'+k+'.tif' for k in ('dtm','dsm'))
def cap(q):return {'lanes':POS,'wire':WIRE,'atlas':ATLAS,'index':INDEX,'ownerPacket':OWN,'builtRows':ROW,'archivedPort':PORT}
out={'scope':'Fixed exact original Kensington Port cohort. Pre-height geometry, physical seats and non-retunable numerical gate.',
 'sourceBindings':cap(o),'catalogSHA':H(cat),'namedCanElevationItem':head['id'],'nominalAcquisition':head['properties']['datetime'],
 'license':'Open Government Licence - Canada','nativeCRS':3979,'verticalDatum':'CGVD2013 stated product/source, never translated to pass',
 'tiffNativeGrid':[origin[0],1,0,origin[1],0,-1],'cropXYWH':[x,y,wid,hei],'nativeBlockIDs':blockIds,
 'maxTransferBytes':5*1024*1024,'maxRequests':26,'noFallbackMosaic':True,
 'roleIDs':[64,206,59,5],'nativeHAGValidM':[2.2,18.0],
 'metrics':{
  'modeledInteriorOnly':{'reserveToExactOldPlanM':1.25,'minimumTrain':24,'minimumHeld':14,'minTrainSide':7,'minHeldSide':4,
   'minimumHeldSpatialBlocks':6,'minimumPerSideHeldBlockCount':3,'heldSideSeparationM':.65,'minModelSlopeBoth':.14,'maxModelSlopeBoth':1.15,
   'maxAxisSlope':.09,'maxAbsoluteHeldP90M':.45,'maxHeldSideAbsMedianM':.28,'maxAbsHeldBiasM':.22,
   'minimumOldP90ImproveM':.30,'maximumFractionOldP90':.65,
   'minimumFlatAndSinglePlaneP90ImproveM':.20,'maximumFractionFlatAndPlaneP90':.76,
   'minRidgeAboveEvaluatedBothSideSamplePlaneM':.55,'minPixelDisplacementAtPort':3.0,'minInsideCoreM2':16.0},
  'unchangedWorldMountNotAutoAuthorized':{'wholeSupportActualEaveIndependentRequired':True,'maxOldWallTopSeamHeightGapM':.35,
   'oldGameToeVsExteriorGroundEvidentlyConsistentBeforeAnyPositionTrial':True,
   'minOpenGroundControls':20,'maxGroundMedianAbsResidualM':.30, 'maxGroundAbsP90M':.60,
   'noRoofZRecenterOrPlanExpansion':True}},
 'allRoofSpans':lock,
 'oldPortCamera':{x:r[x]for x in ('d','time','eye','projection','inverse')},
 'splitRule':'Safe stock polygon buffer(-1.25m). Hold F=(floor(E/2)+3floor(N/2))%4 == 1; author every other safe cell outside a 1-cell Chebyshev moat; withheld geometry only before author freeze. Fixed exterior seam F==3 outside eroded interior is never fit.'}
print(json.dumps(out,indent=2))
