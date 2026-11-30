"""Local relative numeric tie to immutable native DTM; no held roof points are used."""
from pathlib import Path
import hashlib,json,subprocess,sys
import numpy as np
from laspy import CopcReader,DecompressionSelection as Sel
from laspy.copc import Bounds
P,src,qual,out=map(Path,sys.argv[1:]);assert not out.exists()
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(P.read_bytes())=='4a61f1b087fbd04b6601fb3d27396fc37137b14c8e3296342996add3f43edd44'
a=json.loads((src/'receipt.json').read_bytes());q=json.loads((qual/'receipt.json').read_bytes())
i,j,w,h=a['canadaGrid'];raw=(src/'dsm-dtm.f32le').read_bytes();assert sha(raw)==a['modelBytes']
D=np.frombuffer(raw,dtype='<f4').reshape(2,h,w)[1]
raw=(qual/'domain.bits').read_bytes();assert sha(raw)==q['outputBytes']['domain']
mask=np.unpackbits(np.frombuffer(raw,dtype='u1'))[:w*h].reshape(h,w).astype(bool)
west=2000000+i;north=500000-j
def transform(x,origin,target):
    b=subprocess.run(['gdaltransform','-s_srs','EPSG:'+str(origin),'-t_srs','EPSG:'+str(target)],
                      input=''.join('%.8f %.8f\n'%tuple(k) for k in x),check=True,text=True,capture_output=True)
    return np.loadtxt(b.stdout.splitlines(),ndmin=2)[:,:2]
native=np.array([[west,north],[west+w,north],[west,north-h],[west+w,north-h]])
foot=transform(native,3979,2961)
C=Sel.XY_RETURNS_CHANNEL|Sel.Z|Sel.CLASSIFICATION|Sel.FLAGS|Sel.POINT_SOURCE_ID
with CopcReader.open(P,decompression_selection=C)as c:
 pts=c.query(Bounds(foot.min(0)-1,foot.max(0)+1))
g=(pts.classification==2)&~np.asarray(pts.synthetic,bool)&~np.asarray(pts.withheld,bool)&~np.asarray(pts.overlap,bool)
X,Y,Z=[np.asarray(v)[g] for v in (pts.x,pts.y,pts.z)]
# stable deterministic sort and downsample, no selection by vertical residual
i0=np.lexsort((Y,X));choose=np.linspace(0,len(i0)-1,min(20000,len(i0)),dtype=int)
take=i0[choose];x,y=transform(np.column_stack((X[take],Y[take])),2961,3979).T
u=x-west-.5;v=north-y-.5
inside=(u>=0)&(v>=0)&(u<w-1)&(v<h-1)
u,v,z=u[inside],v[inside],Z[take][inside]
ix,jx=np.floor(u).astype(int),np.floor(v).astype(int)
k=np.logical_and.reduce([mask[jx+b,ix+a]for a in (0,1)for b in (0,1)])
base=np.zeros(len(u))
for a in (0,1):
 for b in (0,1):
  aa,bb=u-ix,v-jx
  base+=D[jx+b,ix+a]*(aa if a else 1-aa)*(bb if b else 1-bb)
delta=z[k]-base[k];assert len(delta)>=180
sites=len(np.unique(np.stack((ix[k]//8,jx[k]//8),axis=1),axis=0))
q={'scope':'Classification 2 ground only, source-vs-same-vintage co-registered DTM, no held roof heights. Godetic authority additionally from NRCan documentation.',
   'datum':'CGVD2013 (NRCan product declaration)','comparison':'raw LAS ground minus bilinear DTM, metres','count':len(delta),'occupied8mBlocks':sites,
   'median_m':float(np.median(delta)),'absoluteP90_m':float(np.quantile(abs(delta),.9)),
   'p05_p95_m':list(map(float,np.quantile(delta,[.05,.95]))),
   'localAgreementThresholds':{'absMedianMaxM':.12,'p90MaxM':.32,'minimum8mBlocks':25}}
q['passed']=abs(q['median_m'])<=.12 and q['absoluteP90_m']<=.32 and sites>=25
out.write_text(json.dumps(q,indent=2)+'\n');print(json.dumps(q,indent=2))
