"""Conservative atlas support for a prospective dated dry-slope receiver. No rendered adoption."""
import gzip,hashlib,itertools,json,math,sys
from pathlib import Path
import numpy as np
from osgeo import gdal,osr
gdal.UseExceptions();osr.UseExceptions()
out,repo,native,ras=map(Path,sys.argv[1:5]);addressPath=Path(sys.argv[5]) if len(sys.argv)==6 else None;cfg=json.loads((out/'DOMAIN-PRELOCK.json').read_bytes());pin=json.loads((ras/'PROFILE-SCORE.json').read_bytes())
h=lambda b:hashlib.sha256(b).hexdigest()
raw=(native/(cfg['f32ReceiverP']+'.typed')).read_bytes();assert h(raw)==cfg['f32ReceiverP']
pos=np.frombuffer(raw,'<f4').reshape((-1,3));assert pos.shape==(1338,3)
cover=repo/'public/world';meta=json.loads((cover/'cover.json').read_bytes());cm=(cover/'cover.bin.gz').read_bytes()
assert h(cm)==meta['compressedSha256']=='46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863'
b=gzip.decompress(cm);assert h(b)==cfg['coverDecodedSha256'];w,hh=meta['width'],meta['height'];atlas=np.frombuffer(b,np.uint8).reshape(hh,w,2)[:,:,1]
assert (w,hh)==(4096,2720) and meta['bounds']==[-64.47,45.94,-61.93,47.1]
rad=math.pi/180;e2=6.69437999014e-3;b0=1-e2*math.sin(46.5*rad)**2
kx=6378137*rad*math.cos(46.5*rad)/math.sqrt(b0);kz=6378137*(1-e2)*rad/b0**1.5
west,south,east,north=meta['bounds'];x0=(west+63.2)*kx;z0=(46.5-north)*kz;sx=(east-west)*kx;sz=(north-south)*kz
uv=lambda X,Z:((X-x0)/sx*w-.5,(Z-z0)/sz*hh-.5)
def val(u,v):
 i,j=int(math.floor(u)),int(math.floor(v));fx,fy=u-i,v-j;assert 0<=i<w-1 and 0<=j<hh-1
 a,b,c,d=float(atlas[j,i]),float(atlas[j,i+1]),float(atlas[j+1,i]),float(atlas[j+1,i+1])
 return 2*((1-fy)*((1-fx)*a+fx*b)+fy*((1-fx)*c+fx*d)-128)
def bounds(points):
 # AABB of actual packed final XY/ground Z vertices. Split on all texel-centre
 # breakpoints so each subrectangle has one bilinear polynomial. A rectangular
 # bilinear interpolant takes its extrema at a corner (linear in each axis).
 uu,vv=uv(points[:,0],points[:,1]);l,r=uu.min(),uu.max();t,b=vv.min(),vv.max()
 xs=[l,*range(math.ceil(l),math.floor(r)+1),r];zs=[t,*range(math.ceil(t),math.floor(b)+1),b]
 ds=[val(u,v)for u,v in itertools.product(xs,zs)]
 return min(ds),max(ds)
# Pin the ordinary linked old **site** fragments; runtime execution remains a future gate.
lf='5cb1e15225e1b99203c997412b72aea8543f59701f8497c502f802f0ca9936ed'
wf='2065e51baeebaf9d3672da272e759e414d14ed787f3ba84925b245a80341e2cb'
for dig,pattern in [(lf,b'if(coast<0.)discard;'),(wf,b'if(shore>=0.)')]:
 src=(native/(dig+'.linked.glsl')).read_bytes();assert h(src)==dig and pattern in src
D=gdal.Open(str(ras/'dtm.tif'));S=gdal.Open(str(ras/'dsm.tif'));assert D.GetGeoTransform()==S.GetGeoTransform()==(2425820.,1.,0.,287420.,0.,-1.)
assert D.GetSpatialRef().GetAuthorityCode(None)==S.GetSpatialRef().GetAuthorityCode(None)=='3979'
dt=D.ReadAsArray().astype('<f4');ds=S.ReadAsArray().astype('<f4');assert dt.shape==ds.shape==(165,310)
assert h(dt.tobytes())==pin['rawLE']['dtm']=='f8cfb7f221a2b5465cfd427d9c9f4643ca969eee60214c845e57551ef85a96b8'
assert h(ds.tobytes())==pin['rawLE']['dsm']=='e2a856feb8af922bcc8a8409e263c7bff4650a2ea827fc526f6827c8eb7cdbe9'
valid=np.isfinite(dt)&np.isfinite(ds)&(dt!=D.GetRasterBand(1).GetNoDataValue())&(ds!=S.GetRasterBand(1).GetNoDataValue())
src,dst=osr.SpatialReference(),osr.SpatialReference()
for a,v in [(src,3979),(dst,4326)]:a.ImportFromEPSG(v);a.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
transform=osr.CoordinateTransformation(src,dst)
j,i=np.indices(dt.shape);en=np.stack([2425820.5+i,287419.5-j],-1)
ll=np.array(transform.TransformPoints(en.reshape(-1,2)))[:,:2].reshape((*dt.shape,2));xz=np.stack([(ll[:,:,0]+63.2)*kx,(46.5-ll[:,:,1])*kz],axis=-1).astype('<f4').astype(np.float64)
assert np.isfinite(xz).all()
def ql(v):return dict(zip(['min','p10','median','p90','max'],np.quantile(v,[0,.1,.5,.9,1]).tolist())) if len(v) else None
corners=np.stack([xz[:-1,:-1],xz[:-1,1:],xz[1:,1:],xz[1:,:-1]],2)
n=min(corners.shape[:2]);rows=[];sealed=[];qcandidates={}
for idx in cfg['quads']:
 seg=pos[6*idx:6*idx+6];xs=np.unique(seg[:,[0,2]],axis=0).astype(float);assert len(xs)==2
 edge=xs[1]-xs[0];length=np.linalg.norm(edge);u=edge/length;vp=np.array([u[1],-u[0]]);assert vp[1]<-.9
 st=np.linspace(.05,.95,19);mat=xs[0]+st[:,None]*edge
 sections=[]
 for along in cfg['candidateParallelOffsetsM']:
  sample=mat+along*vp
  vals=[val(*uv(*e))for e in sample];sections.append({'landwardOffsetM':along,'sourceMetric':ql(vals),'dryVsWetPointCounts':[sum(x>=0 for x in vals),sum(x<0 for x in vals)]})
 bands=[]
 for lo,hi in cfg['innerMetricBandsM']:
  vv=[]
  for k in range(len(mat)-1):vv.append(bounds(np.stack([mat[k]+lo*vp,mat[k+1]+lo*vp,mat[k+1]+hi*vp,mat[k]+hi*vp]).astype('<f4').astype(float)))
  bands.append({'depths':[lo,hi],'sourceOnlyMetricLowerAndUpperOnWholeAABBs':[min(z[0]for z in vv),max(z[1]for z in vv)],'piecesOverStrictGuard':sum(z[0]>=cfg['signedGuard'] for z in vv),'totalPieces':len(vv)})
 rel=corners-xs[0];along=rel@u/length;normal=rel@vp
 accepted=(along.min(2)>=.05)&(along.max(2)<=.95)&(normal.min(2)>=4)&(normal.max(2)<=20)
 y,x=np.nonzero(accepted);filtered=[];nodata=0;metric=[]
 for row,col in zip(y,x):
  if row<1 or col<1 or row+2>=dt.shape[0]or col+2>=dt.shape[1]or not valid[row-1:row+3,col-1:col+3].all():
   nodata+=1;continue
  low,high=bounds(corners[row,col]);metric.append(low)
  if low>=cfg['signedGuard']:
   vals=dt[row:row+2,col:col+2]
   filtered.append([int(row),int(col),float(vals.min()),float(vals.max()),low,high])
   sealed.append((int(row),int(col),idx))
 qcandidates[idx]=filtered
 rows.append({'oldSourceQuad':idx,'wholeLine':{'xz':xs.tolist(),'lengthM':length},'pointProfiles':sections,'oldCoverStripAABBChecks':bands,
  'fourCornerNativeDTMCellsEntirelyWithinDesignStrip':len(y),'sourceNoDataOrBrokenTapCollar':nodata,'strictlyDryAtAllPointsAndAllTapsValidCount':len(filtered),
  'rejectedByCoverGuardAfterTapTest':len(metric)-len(filtered),'admittedMinimumCoverMargin':min((f[4]for f in filtered),default=None),'admittedDTMVertexRange':[min((f[2]for f in filtered),default=None),max((f[3]for f in filtered),default=None)],
  'retainedCellsWithAtLeastOneNegativeDTMDatumSample':sum(f[2]<0 for f in filtered),
  'retainedCellsInNativeWindowSHA256':h(b''.join(np.array(z[:2],dtype='<u2').tobytes()for z in filtered))})
groups={}
for r,c,k in sealed:groups.setdefault((r,c),[]).append(k)
duplicates={key:ks for key,ks in groups.items() if len(ks)>1}
assert duplicates,'intended replay of the preserved initial non-overlap refusal'
teardown={'initialDecision':'HOLD due to proposed dry native cell receiving multiple old primitive claims; no mesh or runtime change. Preserve this full failure when making the stricter non-overlapping test.','overlapBeforeAnyAdoption':len(duplicates),'duplicateSourceQuads':sorted({tuple(ks)for ks in duplicates.values()}),'firstOverlappingNativeRowsCols':[list(x)for x in sorted(duplicates)[:12]],'rawQ2SHA256':h((native/'receipt.json').read_bytes())}
print(json.dumps(teardown,indent=2),file=sys.stderr)
# Explicit stronger policy: every multiply claimed cell is withheld, not assigned
# to either neighbour. No seam fill or smoothing may traverse removed addresses.
for f in rows:
 k=f['oldSourceQuad'];orig=qcandidates[k];clean=[z for z in orig if tuple(z[:2])not in duplicates]
 f['beforeOverlaps']=f['strictlyDryAtAllPointsAndAllTapsValidCount'];f['withheldMultiplyClaimed']=len(orig)-len(clean)
 f['strictlyDryAtAllPointsAndAllTapsValidCount']=len(clean);f['admittedMinimumCoverMargin']=min((z[4]for z in clean),default=None)
 f['admittedDTMVertexRange']=[min((z[2]for z in clean),default=None),max((z[3]for z in clean),default=None)]
 f['retainedCellsWithAtLeastOneNegativeDTMDatumSample']=sum(z[2]<0 for z in clean)
 f['retainedCellsInNativeWindowSHA256']=h(b''.join(np.array(z[:2],dtype='<u2').tobytes()for z in clean))
sealed=[(r,c,k)for r,c,k in sealed if (r,c) not in duplicates];assert len(set((r,c)for r,c,k in sealed))==len(sealed)
import struct
archive=b'WDD1'+struct.pack('<HHI',1,6,len(sealed))+np.asarray(sealed,dtype='<u2').tobytes()
if addressPath:
 with addressPath.open('xb') as dest:dest.write(archive)
print(json.dumps({'status':'SOURCE-DOMAIN CANDIDATES ONLY; NO RENDER, GEOGRAPHY CHANGE OR ADOPTION','rule':cfg,'schema':1,'coverSHA256':meta['compressedSha256'],'oldGPUPrograms':{'ground':lf,'water':wf},'trueDatumInputs':pin['rawLE'],'geometry':'1-m source pixel-centre quads inside each 5–95% along and +4..+20m landward mask. All four final Float32 XZ corners prove membership of convex strip; split each conservative axis-aligned envelope at atlas knots for whole-domain old bilinear bound. Require 4x4 surrounding official DTM and DSM taps all valid. No magic absolute-zero wet test.',
 'cellAddressEncoding':'sha256 per listed sorted row-major native-window (uint16 little-endian row,column) addresses. Cells cannot be double-admitted across the 3 segments.',
 'candidateBinary':{'format':'WDD1 followed by u16LE version=1, u16LE stride=6, u32LE row count, then row,column,sourceQuad as three u16LE values; diagnostic only, not a mesh.', 'sha256':h(archive),'bytes':len(archive)},'priorNonOverlapHold':teardown,'addendumSHA256':h((out/'DOMAIN-NO-OVERLAP-ADDENDUM.json').read_bytes()),'acceptedDistinctCells':len(sealed),'byQuad':rows},indent=2,default=lambda o:o.item() if isinstance(o,np.generic) else str(o)))
