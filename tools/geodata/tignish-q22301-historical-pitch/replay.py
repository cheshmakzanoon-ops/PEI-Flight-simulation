import gzip,hashlib,json,subprocess,sys
from pathlib import Path
import numpy as np
from laspy import CopcReader
from laspy.copc import Bounds
if not __debug__:
    raise SystemExit('Source replay requires runtime integrity assertions; do not use Python -O.')
if len(sys.argv)!=4:
    raise SystemExit('usage: replay.py REPOSITORY COPC_DIRECTORY NEW_RESULTS_JSON')
repo,D,outfile=map(Path,sys.argv[1:])
spec=Path(__file__).resolve().parent
if outfile.exists():
    raise SystemExit('use a fresh output path; preserve earlier results')
H=lambda g:hashlib.sha256(g).hexdigest()
p=(spec/'LIDAR-PLAN-IDS.json').read_bytes();plan=json.loads(p); assert [r['ordinal'] for r in plan['rows']]==[48,90,237,262,354,371,573]
assert (spec/'LIDAR-SOURCE.sha256').read_text().splitlines()==[
 '09eda22dfaf066c630c39d268007f97fbc5ba6e962c93e35b71c800d7590b686  321000_767000.copc.laz',
 '410dece7c30209d5fd5931e0e8b0c988066b9812ec323ef0227fce242716197c  321000_768000.copc.laz']
for item in (spec/'LIDAR-SOURCE.sha256').read_text().splitlines():
 h,n=item.split('  ',1);assert H((D/n).read_bytes())==h
A=repo/'public/world/buildings';idx=json.loads((A/'index.json').read_bytes());blob=(A/idx['file']).read_bytes()
assert H(blob)==plan['sourceAtlas']==idx['sha256']
q=next(q for q in idx['tiles']if q['id']=='q22301')
part=blob[q['offset']:q['offset']+q['bytes']]
assert H(part)==plan['sourceTile']==q['sha256']
features=json.loads(gzip.decompress(part))['features']
assert len(features)==q['count']
def plane(ll):
 v=subprocess.run(['gdaltransform','-s_srs','EPSG:4326','-t_srs','EPSG:2961'],input=''.join('%.14f %.14f\n'%tuple(q)for q in ll),text=True,capture_output=True,check=True)
 return np.loadtxt(v.stdout.splitlines(),ndmin=2)[:,:2]
def before_points_tiles(tile,poly):
 with CopcReader.open(D/f'{tile}.copc.laz')as c:
  s=next(x.string for x in c.header.vlrs if x.__class__.__name__=='WktCoordinateSystemVlr')
  assert 'EPSG","2961' in s
  raw=c.query(Bounds(poly.min(0)-1.2,poly.max(0)+1.2))
  m=(np.asarray(raw.classification)==6)&(np.asarray(raw.return_number)==1)&~np.asarray(raw.withheld,dtype=bool)&~np.asarray(raw.overlap,dtype=bool)&~np.asarray(raw.synthetic,dtype=bool)
  return np.column_stack([np.asarray(x)[m]for x in (raw.x,raw.y,raw.z,raw.point_source_id)])
def eligible(raw,p):
 x,y=raw[:,:2].T;m=np.zeros(len(raw),bool);dist=np.full(len(raw),np.inf)
 for a,b in zip(p,np.roll(p,-1,axis=0)):
  e=b-a;t=np.clip(((raw[:,:2]-a)@e)/(e@e),0,1)
  dist=np.minimum(dist,np.linalg.norm(raw[:,:2]-a-t[:,None]*e,axis=1))
  if e[1]:m^=((a[1]>y)!=(b[1]>y))&(x<(y-a[1])*e[0]/e[1]+a[0])
 return raw[m&(dist>=.6)]
def grouper(data):
 bins=np.floor(data[:,:2]/.36).astype(int)
 key,idx=np.unique(bins,axis=0,return_inverse=True)
 return np.array([np.median(data[idx==i,:3],axis=0)for i in range(len(key))]).reshape((-1,3))
def split_raw(data):
 r=data[:,:2]/.85;f=np.floor(r);u=r-f
 fold=lambda f: (f[:,0]*3+f[:,1]*5)%7
 hold=np.isin(fold(f),(1,3));train=~hold
 for x in (-1,0,1):
  for y in (-1,0,1):
   j=np.array([x,y]);t=u-j
   d=np.linalg.norm(np.maximum(0,np.maximum(-t,t-1)),axis=1)
   train&=~((d<=.152/.85)&np.isin(fold(f+j),(1,3)))
 bins=np.floor(data[:,:2]/.36).astype(int)
 heldkeys={tuple(k)for k in bins[hold]}
 train&=np.array([tuple(k) not in heldkeys for k in bins])
 assert not np.any(train&hold)
 tar=grouper(data[train]);h=grouper(data[hold])
 return tar,h
def fit(M,y):
 b=np.linalg.lstsq(M,y,rcond=None)[0]
 for _ in range(16):
  w=np.sqrt(np.minimum(1,.21/np.maximum(.000001,np.abs(y-M@b))))
  b=np.linalg.lstsq(M*w[:,None],y*w,rcond=None)[0]
 return b
def score(x):
 return [float(x)for x in np.percentile(np.abs(x),[50,90])]
def evaluate(p,data):
 n=len(data)
 if n<40:return {'status':'HOLD sparse original roof returns', 'eligibleRaw':n}
 a,b=split_raw(data);aLen,bLen=len(a),len(b)
 o={'eligibleRaw':n,'groundSeparatedSourceIds':{str(int(k)):int(v)for k,v in zip(*np.unique(data[:,3],return_counts=True))},'trainMedians':aLen,'heldMedians':bLen}
 if min(aLen,bLen)<18:return o|{'status':'HOLD insufficient raw-disjoint spatial support'}
 c=p.mean(0);a[:,:2]-=c;b[:,:2]-=c
 M=lambda t:np.column_stack([np.ones(len(t)),t[:,:2]])
 planeErr=score(M(b)@fit(M(a),a[:,2])-b[:,2])
 d=np.roll(p,-1,axis=0)-p;k=np.linalg.norm(d,axis=1);w=d[np.argmax(k)]/max(k);v=np.array([-w[1],w[0]])
 best=None
 for key,u,v in [('long',w,v),('cross',v,-w)]:
  cut_range=(p-c)@v
  for frac in np.arange(.2,.8001,.025):
   z=cut_range.min()+frac*(cut_range.max()-cut_range.min())
   pre=lambda d:np.column_stack([np.ones(len(d)),d[:,:2]@u,np.maximum(0,z-d[:,:2]@v),np.maximum(0,d[:,:2]@v-z)])
   M0=pre(a);f=fit(M0,a[:,2])
   if not (-1.4<f[2]<-.14 and -1.4<f[3]<-.14 and abs(f[1])<.2):continue
   sides=[int(np.count_nonzero(b[:,:2]@v<z)),int(np.count_nonzero(b[:,:2]@v>=z))]
   if min(sides)<6:continue
   train=score(M0@f-a[:,2]);k=(train[0]+.4*train[1],key,frac)
   if best is None or k<best[0]:
    held=score(pre(b)@f-b[:,2])
    best=(k,{'axisLabel':key,'ridgeFraction':float(frac),'fallSlopes':[float(-f[2]),float(-f[3])], 'detachedAlongGradient':float(f[1]), 'trainingRelativeRidgeOnly':0.0,
     'heldSideCounts':sides,'trainMedianP90M':train,'heldMedianP90M':held})
 out=o|{'singlePlaneHeldMedianP90M':planeErr,'pitch':None if best is None else best[1]}
 accepted=best is not None and best[1]['heldMedianP90M'][0]<=.15 and best[1]['heldMedianP90M'][1]<=.32 and planeErr[0]-best[1]['heldMedianP90M'][0]>=.12
 return out|{'passed':bool(accepted),'status':'bounded independent historical roof interior' if accepted else 'HOLD fixed historical roof interior screen'}
body={}
for row in plan['rows']:
 i=row['ordinal'];poly=plane(features[i]['footprint'])
 inputs=np.concatenate([before_points_tiles(t,poly)for t in row['boundingKilometreTiles']])
 inputs=np.unique(inputs,axis=0)
 body[str(i)]=evaluate(poly,eligible(inputs,poly))
out={'scope':'Seven exact signed original q22301 ordinary shape candidates; historic class6 interior only. No absolute heights, current form, or geometry installation.',
     'split':'raw assigned before grouping; no shared .36 keys actually retained, strict .152m reserve including diagonal corners',
     'sourcePlan':H(p),'prelock':H((spec/'HISTORICAL-PRELOCK.md').read_bytes()),
     'sourceLidarManifest':H((spec/'LIDAR-SOURCE.sha256').read_bytes()),'historical':body}
with outfile.open('x')as f:f.write(json.dumps(out,indent=2)+'\n')
print(json.dumps({i:{'n':x['eligibleRaw'],'held':x.get('heldMedians'),'pass':x.get('passed',False),
                     'prediction':x.get('pitch',{}).get('heldMedianP90M')if x.get('pitch')else None}for i,x in body.items()},indent=2))
