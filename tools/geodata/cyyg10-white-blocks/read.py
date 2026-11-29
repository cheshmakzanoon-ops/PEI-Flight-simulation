"""Read only authenticated source ranges, storing original output laser observations compactly."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen,Request
import hashlib,json,re,sys,time,io
import numpy as np
from laspy import CopcReader
from laspy.copc import Bounds
d=Path(sys.argv[1]); expected={r['tile']:r for r in json.loads((d/'study-ranges.json').read_text())}
meta=json.loads((d/'tiles.json').read_text());names={r['name']:r for r in meta['study']}
dtype=[('X','<i4'),('Y','<i4'),('Z','<i4'),('gps','<f8'),('intensity','<u2'),('cls','u1'),('id','<u2'),('angle','<i2'),('n','u1'),('s','<f4'),('w','<f4')]
def fet(u,method,hd):
 for it in range(3):
  try:
   with urlopen(Request(u,method=method,headers={'Accept-Encoding':'identity',**hd}),timeout=22)as a:return a.status,a.headers,a.read()
  except Exception:
   if it==2:raise
   time.sleep(.6+it)
class Stream:
 def __init__(self,u):
  self.u=u;self.pos=0;self.cache={};self.logs={};s,h,y=fet(u,'HEAD',{});self.tag=h['ETag'];self.n=int(h['Content-Length']);assert s==200 and 1e6<self.n<180e6 and re.fullmatch(r'"[0-9a-f]{32}(?:-\d+)?"',self.tag);self.limit=20_000_000; old=expected[u.rsplit('/',1)[-1].removesuffix('.copc.laz')];assert self.tag==old['etag'] and self.n==old['size'],'unrecognized source object';self.signed={a[0]:a for a in old['ranges']}
 def tell(self):return self.pos
 def seek(self,n,whence=0):
  self.pos=n if whence==0 else self.pos+n if whence==1 else self.n+n;assert 0<=self.pos<=self.n;return self.pos
 def read(self,n):
  if n==0:return b''
  lo=self.pos;hi=min(self.n,lo+n);assert 0<=n and lo<=hi
  a=[];B=131072
  for i in range(lo//B,(hi-1)//B+1):
   p=i*B;q=min(self.n,(i+1)*B)-1
   if i not in self.cache:
    s,h,z=fet(self.u,'GET',{'Range':f'bytes={p}-{q}','If-Match':self.tag});assert s==206 and h['Content-Range']==f'bytes {p}-{q}/{self.n}'and h['ETag']==self.tag and len(z)==q-p+1,(s,dict(h),p,q);self.logs[p]=[p,q,hashlib.sha256(z).hexdigest()];assert self.logs[p]==self.signed.get(p),'unknown or corrupt source range';self.cache[i]=z;assert sum(len(x)for x in self.cache.values())<=self.limit,'bounded per-source study cap'
   a.append(self.cache[i][max(0,lo-p):min(hi,q+1)-p])
  self.pos=hi;return b''.join(a)
 def close(self):pass
def work(item):
 key,m=item; st=Stream(m['url']);out={};params={}
 print('HEAD',key,st.tag,st.n,flush=True)
 with CopcReader(st,close_fd=False)as r:
  wkt=next(v.string for v in r.header.vlrs if v.record_id==2112);assert '2961' in wkt
  params={'scale':list(r.header.scales),'offset':list(r.header.offsets),'wkt':wkt,'globalGps':str(r.header.global_encoding.gps_time_type)}
  for name,c in names.items():
   if key not in c['tiles']:continue
   anchor=np.array(c['sourceOrigin']);a=np.array(c['sourceAlongPerM']);b=np.array(c['sourceAcrossPerM']);inv=np.linalg.inv(np.column_stack([a,b]));W=c['width']*.5
   parts=[]
   for s0 in range(160,567,52):
    s1=min(567,s0+52);box=anchor+np.array([a*s+b*w for s in [s0-1,s1+1] for w in [-W-1,W+1]])
    lo=np.maximum(r.header.mins[:2],box.min(0));hi=np.minimum(r.header.maxs[:2],box.max(0))
    if not (hi>lo).all():continue
    p=r.query(Bounds(lo,hi));X=np.c_[p.x,p.y];sw=(X-anchor)@inv.T; ok=(sw[:,0]>=s0)&(sw[:,0]<s1)&(abs(sw[:,1])<=W)&~np.asarray(p.withheld,dtype=bool)&~np.asarray(p.synthetic,dtype=bool)&(p.return_number==1)&~np.isin(p.classification,[3,4,5,6,7,9,18])
    if not ok.any():continue
    n=int(ok.sum());v=np.empty(n,dtype);sw=sw[ok];p=p[ok]
    for k in ['X','Y','Z','intensity']:v[k]=getattr(p,k)
    v['gps']=p.gps_time;v['cls']=p.classification;v['id']=p.point_source_id;v['angle']=p.scan_angle;v['n']=p.number_of_returns;v['s']=sw[:,0];v['w']=sw[:,1];parts.append(v)
   n=sum(len(p) for p in parts);out[name]=n
   if n: np.savez_compressed(d/(key+'-'+name+'.npz'),p=np.concatenate(parts))
  outsrc={'tile':key,'url':m['url'],'etag':st.tag,'size':st.n,'rangeSha256':[st.logs[k]for k in sorted(st.logs)],'native':params,'output':out}
  (d/(key+'.json')).write_text(json.dumps(outsrc,indent=1)+'\n');print('DONE',key,out,'download',sum(z[1]-z[0]+1 for z in st.logs.values()),flush=True)
if __name__=='__main__':
 with ThreadPoolExecutor(max_workers=4)as ex:list(ex.map(work,meta['source'].items()))
