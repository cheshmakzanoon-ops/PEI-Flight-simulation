"""Source-first ocean-plane veto. Reads a signed project/camera capture, never samples a physical hydro surface or changes scenery."""
from pathlib import Path
import hashlib,json,sys,math,collections,tempfile,subprocess,os,argparse
import numpy as np
from osgeo import ogr
p=argparse.ArgumentParser();p.add_argument('repository',type=Path);p.add_argument('original_raw',type=Path);p.add_argument('original_2021_vector',type=Path);p.add_argument('--output',type=Path,help='Optional fresh JSON, without touching the checked-out receipt');a=p.parse_args()
out_path=a.output;H=a.repository.resolve();stockVec=a.original_2021_vector.resolve();D=H/'docs/qa/seacow-sky-gap';tools=Path(__file__).resolve().parent;td=tempfile.TemporaryDirectory();R=Path(td.name);raw=R/'raw';raw.symlink_to(a.original_raw.resolve(),target_is_directory=True);ray=R/'ray';ray.mkdir()
def run(*x,**kw):return subprocess.run([str(v) for v in x],check=True,**kw)
with open(ray/'pins.json','w') as f:run('node','--experimental-transform-types','--disable-warning=ExperimentalWarning',tools/'emit.mjs',H,ray,stdout=f)
run(os.getenv('PEI_NUMPY_PYTHON',sys.executable),tools/'sky-rays.py',R,H,stdout=subprocess.DEVNULL)

def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
lock=json.load(open(D/'ocean-plane-preregistered-question.json'));q=lock['frozenInputs'];m=json.load(open(H/'public/world/cover.json'));assert sha(stockVec)==m['shorelineSourceSha256']==q['stockVectorHashFromCoverManifest']
assert sha(raw/'receipt.json')==q['originalCompleteCapture'] and sha(ray/'sky-rim-score.json')==q['oldRayAudit']
j=json.load(open(raw/'receipt.json'));b=np.fromfile(ray/'bank-P.bin','<f4').reshape(-1,6,3);assert len(b)==1395 and sha(ray/'bank-P.bin')=='044ec5bd8e06296167344e6b40498b7fd7c9189c2df7a5eb0b56fe848165550a'
a,bend,c=b[1236,1,[0,2]].astype(float),b[1236,0,[0,2]].astype(float),b[1221,0,[0,2]].astype(float);assert np.array_equal(bend,b[1221,1,[0,2]])
axis=(c-a)/np.linalg.norm(c-a);extent=np.linalg.norm(c-a);arc=np.linalg.norm(bend-a)+np.linalg.norm(c-bend);assert abs(arc-105.4284603829)<1e-6
srad=math.pi/180;lat=46.5*srad;e2=6.69437999014e-3;dlat=6378137*(1-e2)*srad/(1-e2*math.sin(lat)**2)**1.5;dlon=76762.59317717305
def geo(p):return np.asarray(p)*np.array([1/dlon,-1/dlat])+[-63.2,46.5]
def game(p):return (np.asarray(p)-[-63.2,46.5])*np.array([dlon,-dlat])
def polygon(rings):
 p=ogr.Geometry(ogr.wkbPolygon)
 for ring in rings:
  r=ogr.Geometry(ogr.wkbLinearRing)
  for x,y in ring:r.AddPoint_2D(float(x),float(y))
  r.CloseRings();p.AddGeometry(r)
 return p
def point(xz):
 p=ogr.Geometry(ogr.wkbPoint);p.AddPoint_2D(*map(float,xz));return p
vec=json.load(open(stockVec));assert len(vec['features'])==1 and vec['features'][0]['properties']['PRUID']=='11';real=vec['features'][0]['geometry'];assert real['type']=='MultiPolygon'
# Compute actual archived pixel quadrilaterals and broad extents BEFORE decoding the original outline; no later source or manual choice of ray.
pts=[]
for i,f in enumerate(j['frames']):
 old=json.load(open(ray/f'samples-{i}.json'));p=np.array(f['projection']).reshape(4,4,order='F');v=np.array(f['view']).reshape(4,4,order='F');eye=np.array(f['eye']);w,h=1080,640;vp=p@v;inv=np.linalg.inv(vp)
 def cast(x,y):
  s=np.linalg.inv(p)@[2*x/w-1,1-2*y/h,0,1];d=np.linalg.solve(v[:3,:3],s[:3]/s[3]);assert d[1]<0 and np.max(abs(np.linalg.inv(v)[:3,3]-eye))<1e-10;tt=(q['authenticOceanPlaneY']-eye[1])/d[1];assert tt>0;z=eye+tt*d;clip=vp@[*z,1];rt=clip[:2]/clip[3]*[w*.5,-h*.5]+[w*.5,h*.5];assert abs(z[1]+.055)<1e-10 and np.max(abs(rt-[x,y]))<1e-8 and max(abs(z[[0,2]]))<325000 and clip[3]>0 and abs(clip[2])<=clip[3];return z[[0,2]]
 aa=[]
 for x,y,tag,wit in old:
  pt=cast(x+.5,y+.5);quad=np.array([cast(x,y),cast(x+1,y),cast(x+1,y+1),cast(x,y+1)]);quadO=polygon([quad]);assert quadO.IsValid() and quadO.GetArea()>0 and quadO.Contains(point(pt))
  k,u=(wit['atRim'][:2] if wit['atRim'] is not None else [None,None]);aa.append(dict(px=[x,y],center=pt,corners=quad,quad=quadO,stable=tag=='negative',key=k,u=u,oldSigner=wit['sea']))
 pts.append(aa)
allCorner=np.concatenate([r['corners']for aa in pts for r in aa]);mi=allCorner.min(0)-1000;ma=allCorner.max(0)+1000;near=polygon([[mi, [ma[0],mi[1]],ma,[mi[0],ma[1]]]])
# Clip outline/bank separately: the artificial rectangle edges can never be mistaken for shoreline when calculating distance.
land=ogr.Geometry(ogr.wkbMultiPolygon);edge=ogr.Geometry(ogr.wkbMultiLineString)
for rawp in real['coordinates']:
 rings=[game(np.array(rr)[:,:2]) for rr in rawp];lo=rings[0].min(0);hi=rings[0].max(0)
 if any(lo>ma) or any(hi<mi):continue
 pp=polygon(rings)
 if pp.Intersects(near):
  lp=pp.Intersection(near);land=land.Union(lp)
  ee=pp.Boundary().Intersection(near);edge=edge.Union(ee)
assert not land.IsEmpty() and not edge.IsEmpty() and land.IsValid()
def bounds(x):
 x=np.array(x);lo=x.min(0);hi=x.max(0);ll=geo(x);return {'gameXZ':[*map(float,lo),*map(float,hi)],'wgs84LonLat':[*map(float,ll.min(0)),*map(float,ll.max(0))]}
def describe(aa):
 if not aa:return {'n':0}
 cc=np.stack([r['center'] for r in aa]);quad=np.concatenate([r['corners']for r in aa]);ds=np.array([r['nativeCoast'] for r in aa]);qq=np.array([r['quadClearance']for r in aa]);stats=lambda z:dict(min=float(min(z)),median=float(np.median(z)),max=float(max(z)))
 return {'n':len(aa),'centerBounds':bounds(cc),'fullClosedPixelBounds':bounds(quad),'gameDistanceToOriginalVectorLandPositive':stats(ds),'oldSignedRasterGameDistance':stats([r['oldSigner']for r in aa]),'fullPixelMinDistanceToAppropriateOriginalBoundaryMetres':stats(qq),'centerInsideVectorLand':int(sum(ds>0)),'fullPixelStrictInsideLand':int(sum(r['fullLand'] for r in aa)),'touchesAnyOriginalLand':int(sum(r['touches']for r in aa)),'insideTwoSegmentLongitudinalSlab':int(sum(r['inSlab']for r in aa)),'qualifiesOriginalVectorWetMargin':int(sum((not r['touches'])and r['quadClearance']>=1 for r in aa)),'firstCrossingHistogram':dict(collections.Counter(str(r['key'])for r in aa))}
groups=[]
for i,aa in enumerate(pts):
 for r in aa:
  cxy=point(r['center']);r['nativeCoast']=cxy.Distance(edge)*(1 if land.Contains(cxy) else -1);r['touches']=land.Intersects(r['quad']);r['fullLand']=land.Contains(r['quad']);r['quadClearance']=r['quad'].Distance(edge);ors=(r['corners']-a)@axis;r['inSlab']=ors.min()>=0 and ors.max()<=extent
  r['eligible']=r['stable'] and r['key'] in (1236,1221) and not r['touches'] and r['quadClearance']>=1 and r['inSlab']
 groups.append({'elapsed':j['frames'][i]['pose']['t'],'all':describe(aa),'twoOldQuadsAll':describe([r for r in aa if r['key'] in(1236,1221)]),'robustAllOldRoles':describe([r for r in aa if r['stable']]),'robustTwoOldQuads':describe([r for r in aa if r['stable']and r['key']in(1236,1221)]),'eligible':describe([r for r in aa if r['eligible']])})
window=[]
for aa in pts:
 u=ogr.Geometry(ogr.wkbMultiPolygon)
 for r in aa:
  if r['eligible']:u=u.Union(r['quad'])
 window.append(u)
over=window[0].Intersection(window[1]);overArea=0 if over.IsEmpty()else over.GetArea()
result={'provenance':{'lock':sha(D/'ocean-plane-preregistered-question.json'),'twoActualOldFrames':q['originalCompleteCapture'],'rayCensus':q['oldRayAudit'],'originalStatsCan2021PRUID11':sha(stockVec),'horizontalCoordinates':'Local WGS84 simulator metric projection, full pixel four corners from inverse native homography to original OCEAN_Y; native plane roundoff below 1e-9m here. Full original polygon, actual 111 components and their enclosed holes; no new acquisition. Nominal game metres, not a physical bank position. Candidate witnesses must clear original cartography, not just its 47m raster.'},'geometry':{'twoSubjectSegments':[[float(z)for z in a],[float(z)for z in bend],[float(z)for z in c]],'lengthAlong':float(arc),'chord':float(extent),'allFullFootprintsUnionAABB':bounds(allCorner)},'poses':groups,'trueIntersectionOfEligibleFrameFootprintUnionsM2':overArea,'nomination':False,'researchResult':'HOLD: fixed geometry screen; no physical source opened, no wet claim, no shader/geometry/permission to render.'}
assert sum(len(aa) for aa in pts)==221 and [len(x)for x in pts]==[80,141]
if groups[0]['eligible']['n']>=3 and groups[1]['eligible']['n']>=3 and overArea>0:raise SystemExit('Geometry screen could nominate; record connected component and constraints explicitly before deciding, no survey fetch.')
b=(json.dumps(result,indent=2)+'\n').encode()
assert b==(D/'ocean-plane-original-vector.json').read_bytes(),'Numerical provenance or result changed'
if out_path:out_path.write_bytes(b)
for x in groups: print(x['elapsed'],json.dumps({k:[x[k]['n'],x[k].get('centerInsideVectorLand'),x[k].get('fullPixelStrictInsideLand'),x[k].get('gameDistanceToOriginalVectorLandPositive')]for k in ['all','robustTwoOldQuads','eligible']}))
