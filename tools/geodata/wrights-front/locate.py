from pathlib import Path
from scipy.spatial import cKDTree
from laspy import CopcReader
from laspy.copc import Bounds
from pyproj import Transformer
import numpy as np
import sys, hashlib, json
d = Path(sys.argv[1])
tr = Transformer.from_crs(4326,2961,always_xy=True)
back = Transformer.from_crs(2961,4326,always_xy=True)
origin = np.array(tr.transform(-63.49675,46.20444444444445))
p = d/'361000_683000.copc.laz'
sha=hashlib.sha256(p.read_bytes()).hexdigest()
if sha!='7a0f8c55d646844358792383caeb1045d0bfa51e2202c1c14c04c740cd548f7e':
 raise ValueError('Wrong 2020 CanElevation source bytes')
print('sha',sha)
with CopcReader.open(p) as reader:
 print('native bounds',reader.header.mins.tolist(),reader.header.maxs.tolist())
 ret = reader.query(Bounds(origin-33,origin+33))
cls=np.asarray(ret.classification)
all=np.c_[ret.x,ret.y,ret.z]
valid=(~np.asarray(ret.withheld,dtype=bool)&~np.asarray(ret.synthetic,dtype=bool)&~np.isin(cls,[7,18]))
g=all[valid&(cls==2)]
is_first=valid&(ret.return_number==1)
x=all[is_first];q=cls[is_first];echo=np.asarray(ret.number_of_returns)[is_first];gps=np.asarray(ret.gps_time)[is_first]
tree=cKDTree(g[:,:2]);ds,ix=tree.query(x[:,:2],k=5)
wt=1/np.maximum(ds,.07)
h=x[:,2]-(g[ix,2]*wt).sum(1)/wt.sum(1)
fold=np.array([hashlib.blake2s(g.tobytes(),digest_size=2,key=b'pei-wrights-front-audition').digest()[1]%2 for g in gps])
data=np.column_stack((x,q,echo,h))
np.savez_compressed(d/'split.npz',author=data[fold==0],held=data[fold==1],ground=g,origin=origin)
def clusters(points):
 parent=list(range(len(points)))
 def find(a):
  while a!=parent[a]: parent[a]=parent[parent[a]];a=parent[a]
  return a
 for a,b in cKDTree(points[:,:2]).query_pairs(1.02):
  x,y=find(a),find(b);parent[x]=y
 groups={}
 for i in range(len(points)):groups.setdefault(find(i),[]).append(i)
 return [points[ix] for ix in groups.values() if len(ix)>=3]
near=np.linalg.norm((data[:,:2]-origin),axis=1)<30
w=data[(fold==0)&near&(h>1.45)]
out=[]
for f in clusters(w):
 xy=(f[:,:2]).mean(0)
 delta=(xy-origin)
 rec={'count':len(f),'center':xy.tolist(),'distance':float(np.linalg.norm(delta)),
  'delta':delta.tolist(),'lonlat':back.transform(*xy),
  'range':np.ptp(f[:,:2],axis=0).tolist(),'heightQ':np.percentile(f[:,5],[10,50,90,100]).tolist(),
  'ground':float(np.median(f[:,2]-f[:,5])),'class6':int((f[:,3]==6).sum()),'single':int((f[:,4]==1).sum())}
 out.append(rec)
out.sort(key=lambda a:a['distance'])
(d/'author-clusters.json').write_text(json.dumps(out,indent=2)+'\n')
print('source unique first pulse counts',len(data),len(set(gps)),int((fold==0).sum()),int((fold==1).sum()),'grounds',len(g))
for a in out[:18]:print(a)

# Freeze the chosen small close structure after reviewing the two independent
# publications/dated aerial locations. The broad first stage is not unique.
selected=out[0]
other=next((x for x in out[1:] if x['heightQ'][3]>2.5),None)
if not other or selected['count']!=25 or selected['distance']>=5 or min(other['range'])<4:
 raise ValueError('Chosen small plate or distinct wider alternative changed.')
high=data[(np.max(abs(data[:,:2]-selected['center']),axis=1)<1.6)&(data[:,2]>=8.70)&(fold==0)]
center=np.median(high[:,:2],0)
held=data[(np.max(abs(data[:,:2]-center),axis=1)<1.6)&(data[:,2]>=8.70)&(fold==1)]
if len(high)!=14 or len(held)!=25 or abs(np.median(high[:,2])-np.median(held[:,2]))>.02:
 raise ValueError('Held compact plateau failed.')
alt=np.array(tr.transform(-63.496,46.20479))
with CopcReader.open(p) as reader:
 r=reader.query(Bounds(alt-16.5,alt+16.5))
 cl=np.asarray(r.classification); ok=~np.asarray(r.withheld,dtype=bool)&~np.asarray(r.synthetic,dtype=bool)&~np.isin(cl,[7,18])
 xx=np.c_[r.x,r.y,r.z]; g1=xx[ok&(cl==2)];f1=xx[ok&(r.return_number==1)]
 td,it=cKDTree(g1[:,:2]).query(f1[:,:2],k=5)
 tw=1/np.maximum(td,.07);aa=f1[:,2]-(g1[it,2]*tw).sum(1)/tw.sum(1)
 within=np.linalg.norm(f1[:,:2]-alt,axis=1)<15
 altMax=float(aa[within].max())
if altMax>=2.5:raise ValueError('Alternate guide coordinate no longer ruled out by source.')

report={
 'dataSHA256':sha,
 'rawFrame':'NAD83(CSRS) / UTM zone 20N (EPSG 2961), LAS local vertical frame',
 'heldPlate':{'author':len(high),'held':len(held),'medianAuthorZ':float(np.median(high[:,2])),
              'medianHeldZ':float(np.median(held[:,2])),
              'independentHeldBoundsXY':np.ptp(held[:,:2],axis=0).tolist(),
              'provenance':'The chosen plate helps identify the site. It is not a modern survey of the rendered wall or cap height.'},
 'smallChosen':selected,
 'widerAlternate':other,
 'chosenCenterNative':center.tolist(),
 'chosenWGS84LonLat':back.transform(*center),
 'differentGuidePin':{'WGS84LonLat':[-63.496,46.20479],'firstPoints15m':int(within.sum()),'highestMAboveLocalGround':altMax}
}
(d/'wrights-source-evidence.json').write_text(json.dumps(report,indent=2)+'\n')
