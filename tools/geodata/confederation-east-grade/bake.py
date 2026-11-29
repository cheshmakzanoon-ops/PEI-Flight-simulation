"""Independently reopen original public 2020 ALS, retaining only flight-visible road centre surface."""
import json,hashlib,sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from laspy import CopcReader
from laspy.copc import Bounds
D=Path(sys.argv[1]);meta=json.loads((D/'native-control.json').read_text());s0=np.array(meta['d']);xy=np.array(meta['native']);tree=cKDTree(xy);allc=[];orig=json.loads((D/'input-seal.json').read_text());seen=[]
def oldFit(a):return int.from_bytes(hashlib.sha256(b'PEI-render-decorative-lamp-v1:'+str(a).encode()).digest()[:4],'little')%5<3
for k in orig:
 path=D/(k['key']+'.copc.laz')
 with path.open('rb')as f:assert hashlib.file_digest(f,'sha256').hexdigest()==k['sha256'];f.seek(0)
 with CopcReader.open(path) as R:
  wkt=next(v.string for v in R.header.vlrs if v.record_id==2112);assert '2961' in wkt and 'NAD83(CSRS)' in wkt
  lower,upper=R.header.mins[:2],R.header.maxs[:2];old=len(allc)
  for t in range(-2230,0,85):
   v=xy[(s0>=t-3)&(s0<=min(0,t+88))];lo=np.maximum(v.min(0)-5,lower);hi=np.minimum(v.max(0)+5,upper)
   if (lo>=hi).any():continue
   a=R.query(Bounds(lo,hi))
   use=(np.asarray(a.return_number)==1)&~np.asarray(a.withheld,dtype=bool)&~np.asarray(a.synthetic,dtype=bool)&~np.isin(np.asarray(a.classification),[7,18])
   P=np.c_[np.asarray(a.x)[use],np.asarray(a.y)[use],np.asarray(a.z)[use],np.asarray(a.gps_time)[use],np.asarray(a.classification)[use],np.asarray(a.point_source_id)[use]]
   if not len(P):continue
   dist,ix=tree.query(P[:,:2]);N=xy[np.minimum(len(xy)-1,ix+1)]-xy[np.maximum(0,ix-1)];N/=np.linalg.norm(N,axis=1)[:,None];V=P[:,:2]-xy[ix]
   s=s0[ix]+np.sum(V*N,axis=1);w=V[:,1]*N[:,0]-V[:,0]*N[:,1];keep=(s>=-2230)&(s<=0)&(abs(w)<=1.8)
   if keep.any():allc.append(np.c_[s[keep],w[keep],P[keep]])
  seen.append(k['key']);print(k['key'],'bounded batches',len(allc)-old,flush=True)
arr=np.concatenate(allc);_,unique=np.unique(arr[:,2:],axis=0,return_index=True);p=arr[unique]
ss,ws,zz,gps=p[:,0],p[:,1],p[:,4],np.rint(p[:,5]*1e6).astype(np.int64)
group=np.floor((ss+2250)/50).astype(int);rem=(ss+2250)-50*group;blind=np.isin(group%5,[1,3]);eligible=(rem>=4)&(rem<=46)
old=(ss>=-920)&(ss<=-145)&(~blind)&eligible;keepfit=np.ones(len(p),dtype=bool)
uid=np.unique(gps[old]);prev={v:oldFit(v)for v in uid};keepfit[old]=[prev[k]for k in gps[old]]
train=(~blind)&eligible&keepfit;hold=blind&eligible
shared=np.intersect1d(gps[train],gps[hold]);sharedCount=len(shared)
if sharedCount:drop=np.isin(gps,shared);train&=~drop;hold&=~drop
assert not np.intersect1d(gps[train],gps[hold]).size
cell=np.floor(ss/2).astype(int)*2+1
def out(mask):
 rows=[];rej=[];qids=np.unique(cell[mask])
 for c in qids:
  ii=mask&(cell==c);z=zz[ii];ids=gps[ii];w=ws[ii];ct=len(np.unique(ids));m=np.median(z);scatter=float(np.percentile(abs(z-m),80))
  if ct<12 or scatter>.15:rej.append([int(c),ct,round(scatter,4)]);continue
  def level(q):return round(float(np.median(z[q])),5) if q.sum()>=4 else None
  rows.append([int(c),round(float(m),5),ct,round(scatter,5),level(w<-.25),level(w>.25),list(map(int,np.unique(p[ii,6]))),list(map(int,np.unique(p[ii,7])))])
 return {'rows':rows,'rejected':rej}
# Fresh rows are in the discarded boundary gaps and also exclude every pulse
# previously shown to the separate decorative study in its exploration area.
outside=(ss>=-920)&(ss<=-145)&~eligible;gapKeep=~eligible
freshPrior={v:oldFit(v) for v in np.unique(gps[outside])};gapKeep[outside]=[not freshPrior[v] for v in gps[outside]]
past=np.unique(gps[eligible]);gapKeep[gapKeep]=~np.isin(gps[gapKeep],past);assert not np.intersect1d(gps[gapKeep],past).size
for name,mask in [('author',train),('blind',hold),('seam-gap',gapKeep)]:
 data=out(mask);(D/(name+'-road.json')).write_text(json.dumps(data,separators=(',',':'))+'\n');print(name,'cells',len(data['rows']),'reject',len(data['rejected']),'source pulses',len(np.unique(gps[mask])),flush=True)
sel={'name':'eastern-visible-roadway-als-2020-v1','objects':seen,'rawBoundedFirstPoints':len(p),'uniqueBoundedPulses':len(np.unique(gps)),'discardedSharedFoldPulseIds':sharedCount,'finalFoldPulseOverlap':0,'prestudyReservedPulsesNotAllowedIntoTraining':int(sum(not j for j in prev.values())),'discardedSpatialGapPoints':int((~eligible).sum())};(D/'intake.json').write_text(json.dumps(sel,indent=1)+'\n')
