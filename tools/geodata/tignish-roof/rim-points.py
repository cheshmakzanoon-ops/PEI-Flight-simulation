from pathlib import Path
import sys,hashlib,json
import numpy as np
from laspy import CopcReader
from laspy.copc import Bounds
from roof_model import roof,features
f,k=map(Path,sys.argv[1:3]);lock=json.loads((f/'RIM-LOCK.json').read_text());assert hashlib.sha256((f/'author-seal.json').read_bytes()).hexdigest()==lock['existingFit']
rid=lock['row'];m=json.loads((f/'author-seal.json').read_text())['res'][str(rid)];a=next(a for a in json.loads((f/'roster.json').read_text())['rows']if a['row']==rid);o=np.array(a['origin']);p=np.array(a['nativePlan']);v=m['roof']
protocol=json.loads((f/'LOCK.json').read_text())
native=k/'tignish-native-lidar.copc.laz'
if (f/'case.json').is_file():
 from case_files import Collection,validate_rim
 validate_rim(lock);native=Collection.read(f/'case.json',protocol).local_source(k)
assert hashlib.sha256(native.read_bytes()).hexdigest()==protocol['nativeCOPCSHA256']
with CopcReader.open(native) as reader:
 d=reader.query(Bounds(p.min(0)-5,p.max(0)+5));mask=(np.asarray(d.classification)==6)&(np.asarray(d.return_number)==1)&~np.asarray(d.synthetic,dtype=bool)&~np.asarray(d.withheld,dtype=bool);b=np.c_[np.asarray(d.x)[mask],np.asarray(d.y)[mask],np.asarray(d.z)[mask],np.asarray(d.gps_time)[mask]]
for cols in [slice(0,2),3]:
 _,iv,c=np.unique(b[:,cols],axis=0,return_inverse=True,return_counts=True);gg=c[iv.ravel()]==1
 if isinstance(cols,slice):good=gg
 else:good&=gg
b=b[good];xy=b[:,:2];z=b[:,2];v0=np.roll(p,-1,axis=0)-p;L=np.linalg.norm(v0,axis=1);N=np.ceil(L/2).astype(int);count=np.r_[0,np.cumsum(N)]
def shape(xy):
 x,y=xy.T;inn=np.zeros(len(x),dtype=bool);distance=[];ts=[]
 for (a,b),(dx,dy) in zip(p,v0):
  if dy!=0:inn^=((b>y)!=(b+dy>y))&(x<a+(y-b)*dx/dy)
  t=np.clip(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0.,1.);dist=np.hypot(x-a-t*dx,y-b-t*dy)
  distance.append(dist);ts.append(t)
 D=np.array(distance);idx=D.argmin(0);dd=D[idx,np.arange(len(x))];tt=np.array(ts)[idx,np.arange(len(x))];return inn,idx,dd,tt
inn,i,dist,t=shape(xy);cc,_,dd,_=shape(np.floor(xy)+.5)
take=inn&cc&(dist>=.25)&(dist<=1.2)&(dd<=.9);xy,z,i,t=xy[take],z[take],i[take],t[take]
res=roof(xy-o,v)-z;index=np.minimum((t*N[i]).astype(int),N[i]-1)+count[i];med=np.full(int(N.sum()),np.nan);co=np.bincount(index,minlength=len(med));ok=co>=3
for j in np.flatnonzero(ok):med[j]=np.median(res[index==j])
coherent=0
for sign in (-1,1):
 bad=np.tile((med*sign>.60)&ok,2);run=0
 for x in bad:
  run=run+1 if x else 0;coherent=max(coherent,run)
cov=[np.sum(ok[a:b])/int(b-a) for a,b in zip(count,count[1:])]
s,along=features(p-o,v[0],v[2]);ends=[p[i]+(p[(i+1)%len(p)]-p[i])*(s[i]/(s[i]-s[(i+1)%len(p)]))for i in range(len(p)) if (s[i]<0)!=(s[(i+1)%len(p)]<0)]
g=lock['rimGate'];wc=[float(np.linalg.norm(xy-q,axis=1).min()) for q in p];ex=[float(np.linalg.norm(xy-q,axis=1).min()) for q in ends];q=np.quantile(abs(med[ok]),[.5,.9,1]);
crit=dict(coverage=ok.mean()>=g['aggregateCoverageFractionAtLeast'],edge=all(x>=g['eachEdgeAtLeast6mFraction']or l<6 for x,l in zip(cov,L)),corner=max(wc)<=3,crest=len(ends)==2 and max(ex)<=3,absoluteMedian=q[0]<=.32,absoluteP90=q[1]<=.80,coherent=coherent<3,maximum=q[2]<=1.3)
out=dict(row=rid,points=len(z),coverage=ok.mean(),perEdgeCoverage=cov,edgeLengths=L.tolist(),corners=wc,crest=ex,binCount=len(med),supported=int(ok.sum()),perBinMedians=[None if not np.isfinite(a)else a for a in med],quantile=q.tolist(),coherent=coherent,checks={k:bool(x)for k,x in crit.items()},passed=all(crit.values()));(f/'rim-result.json').write_text(json.dumps(out,indent=1)+'\n')
print({k:v for k,v in out.items()if k not in ('perBinMedians','edgeLengths')})
