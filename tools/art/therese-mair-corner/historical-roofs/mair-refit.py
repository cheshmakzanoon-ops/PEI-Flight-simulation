from pathlib import Path
import gzip,hashlib,json,subprocess,sys
import numpy as np
from laspy import CopcReader
from laspy.copc import Bounds
D,C=map(Path,sys.argv[1:])
H=lambda d:hashlib.sha256(d).hexdigest()
raw=D/'source-436000-681000.copc.laz'
assert H(raw.read_bytes())=='9eccdbe1ab87cc26aff7be6c940dfd7ba11a343d360779ae63044c9721babbb1'
A=C/'public/world/buildings';index=json.loads((A/'index.json').read_bytes());tile=next(t for t in index['tiles'] if t['id']=='q11220')
wire=(A/index['file']).read_bytes()
assert H(wire)==index['sha256']
q=wire[tile['offset']:tile['offset']+tile['bytes']]
assert H(q)==tile['sha256']=='44a3bb73d0752c7c7416ced2240a7ec9d65756cbf1ec4cf1b988f02f2ca9a849'
old=json.loads(gzip.decompress(q))['features'][90]
modern=(D/'FOOTPRINTS.json').read_bytes()
assert H(modern)=='7f4a48aeb47e11719cfc2cfbe4a54e704c99ea3277f0489fa5764f5f1ceae176'
P=json.loads(modern)
rows={r['attributes']['OBJECTID_1']:r for r in P['features']}
assert P['spatialReference']['wkid']==4326
def project(items):
 text=''.join('%.14f %.14f\n'%(x,y) for x,y in items)
 out=subprocess.run(['gdaltransform','-s_srs','EPSG:4326','-t_srs','EPSG:2961'],input=text,stdout=subprocess.PIPE,check=True,text=True)
 a=np.loadtxt(out.stdout.splitlines(),ndmin=2)[:,:2];assert len(items)==len(a);return a
def polygon(row):
 R=rows[row]['geometry']['rings'];assert len(R)==1 and len(R[0])==5 and R[0][0]==R[0][-1]
 return project(R[0][:-1])
geometry={i:polygon(i) for i in (109783,109784)}
atlas=project(old['footprint'])
forest=np.concatenate([*geometry.values(),atlas])
with CopcReader.open(raw) as cp:
 hdr=next(v.string for v in cp.header.vlrs if v.__class__.__name__=='WktCoordinateSystemVlr')
 assert 'EPSG","2961' in hdr
 scene=cp.query(Bounds(forest.min(0)-3,forest.max(0)+3))
 xy=np.column_stack((np.asarray(scene.x),np.asarray(scene.y)))
 z=np.asarray(scene.z)
 valid=~(np.asarray(scene.withheld,dtype=bool)|np.asarray(scene.synthetic,dtype=bool)|np.asarray(scene.overlap,dtype=bool))
 roof=valid&(scene.classification==6)&(scene.return_number==1)
 floor=valid&(scene.classification==2)
def inside_and_dist(poly):
 x,y=xy.T;inside=np.zeros(x.shape,bool);distance=np.full(x.shape,np.inf)
 for a,b in zip(poly,np.roll(poly,-1,axis=0)):
  e=b-a;t=np.clip(((xy-a)@e)/np.dot(e,e),0,1)
  distance=np.minimum(distance,np.linalg.norm(xy-a-t[:,None]*e,axis=1))
  if e[1]:inside^=((a[1]>y)!=(b[1]>y))&(x<(y-a[1])*e[0]/e[1]+a[0])
 return inside,distance
def representative(use):
 ll=xy[use];ss=z[use];ident=np.floor(ll/.48).astype(int)
 _,idx=np.unique(ident,axis=0,return_inverse=True)
 return np.array([np.median(np.column_stack([ll[idx==i],ss[idx==i]]),axis=0) for i in range(int(idx.max())+1)])
def split(p):
 u,v=(p[:,:2]/.95).T;ix,iy=np.floor(u),np.floor(v)
 form=lambda a,b:(a*3+b*5)%7
 held=np.isin(form(ix,iy),(1,3))
 train=~held
 for a,b in ((1,0),(-1,0),(0,1),(0,-1)):
  d=np.where(u%1<.16/.95,a==-1,np.where(u%1>1-.16/.95,a==1,False)) if a else np.where(v%1<.16/.95,b==-1,np.where(v%1>1-.16/.95,b==1,False))
  train&=~(d&np.isin(form(ix+a,iy+b),(1,3)))
 assert not (train&held).any()
 return train,held
def robust(M,y):
 b=np.linalg.lstsq(M,y,rcond=None)[0]
 for _ in range(16):
  w=np.minimum(1,.21/np.maximum(1e-6,np.abs(M@b-y)))
  b=np.linalg.lstsq(M*np.sqrt(w[:,None]),y*np.sqrt(w),rcond=None)[0]
 return b
def score(p):
 v=np.abs(p);return {k:float(np.percentile(v,t)) for k,t in [('p50',50),('p90',90),('p99',99)]}
def test(poly, rid):
 inside,dist=inside_and_dist(poly); use=roof&inside&(dist>=.65)
 if use.sum()<85:return {'status':'HOLD fewer than 85 actual original points','points':int(use.sum())}
 points=representative(use); train,held=split(points)
 if min(train.sum(),held.sum())<18:return {'status':'HOLD insufficient held spatial support','points':int(use.sum()),'train':int(train.sum()),'held':int(held.sum())}
 center=poly.mean(0); q=points[:,:2]-center; y=points[:,2]
 e=np.roll(poly,-1,axis=0)-poly; lens=np.linalg.norm(e,axis=1); long=e[np.argmax(lens)]/max(lens);short=np.array([-long[1],long[0]])
 m=np.column_stack([np.ones(len(q)),q]);flat=robust(m[train],y[train]); plane=score(m[held]@flat-y[held])
 best=None
 for label,along,cross in (('long',long,short),('short',short,-long)):
  u=q@along;v=q@cross;a,b=np.min((poly-center)@cross),np.max((poly-center)@cross)
  for frac in np.arange(.2,.8001,.025):
   cut=a+frac*(b-a);m=np.column_stack([np.ones(len(q)),u,np.maximum(0,cut-v),np.maximum(0,v-cut)])
   w=robust(m[train],y[train]);rate=score(m[train]@w-y[train])
   if not (-1.4<w[2]<-.14 and -1.4<w[3]<-.14 and abs(w[1])<.20):continue
   own=(held&(v<cut),held&(v>=cut))
   if min(x.sum() for x in own)<6:continue
   k=(rate['p50']+.4*rate['p90'],label,frac)
   if best is None or k<best[0]:
    best=(k,{'ridgeAxis':label,'relAxisDegrees':float(np.degrees(np.arctan2(along[0],along[1]))%180),
      'cutRelativeFraction':float(frac),'modeledRidgeElevationAtCenter':float(w[0]),'alongSlope':float(w[1]),
      'twoDownslopes':[float(-w[2]),float(-w[3])],'train':rate,
      'selectedTrainSupport':int(train.sum()),'heldCount':int(held.sum()),'heldSideCount':[int(x.sum()) for x in own],
      'held':score(m[held]@w-y[held]),'sideError':[score(m[x]@w-y[x])for x in own]})
 ready=None
 if best is not None:
  ready=best[1]; res=ready['held'];ready['pass']=res['p50']<=.15 and res['p90']<=.35 and plane['p50']-res['p50']>=.12
 other=geometry[109784 if rid==109783 else 109783]
 ii,jj=inside_and_dist(other)
 overlap=int(np.count_nonzero(use&ii))
 g=floor&~inside&~ii&(dist<=2.6)&(dist>=.35)
 return {'status':'historical pitched study passes fixed screen' if ready and ready['pass'] else 'HOLD historical pitched screen',
   'originalPoints':int(use.sum()),'groupedSpatial':len(points),'longShortPlanEdgeApprox':[float(max(lens)),float(min(lens))],
   'publicFootprintProjectedRing':len(poly),'planeHeld':plane,'pitch':ready,
   'crossOwnerInteriorRoofPoints':overlap,'groundNearSeparateFlatOnly':{'count':int(g.sum()),'median':float(np.median(z[g])) if g.sum() else None},
   'pointSourceIds':{str(int(k)):int(v) for k,v in zip(*np.unique(scene.point_source_id[use],return_counts=True))}}
results={i:test(p,i) for i,p in geometry.items()}
output={'scope':'Predeclared historical support only; no current geometry, seat or game outputs',
'prelock':H((D/'MAIR-HISTORICAL-ROOF-PRELOCK.md').read_bytes()),'rawSource':H(raw.read_bytes()),'modernPlanSource':H((D/'FOOTPRINTS.json').read_bytes()),
 'old':tile['sha256'],'results':results}
f=D/'MAIR-HISTORICAL-ROOF-FIRST.json'
with f.open('x') as o:o.write(json.dumps(output,indent=2)+'\n')
print(json.dumps(output,indent=2));print(H(f.read_bytes()))
