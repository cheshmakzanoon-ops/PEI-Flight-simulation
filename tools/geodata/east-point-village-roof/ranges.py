"""Read only authenticated source ranges, storing original output laser observations compactly."""
from urllib.request import urlopen,Request
import hashlib,re,time
from laspy import CopcReader
from laspy.copc import Bounds
def fet(u,method,hd):
 for it in range(3):
  try:
   with urlopen(Request(u,method=method,headers={'Accept-Encoding':'identity',**hd}),timeout=22)as a:return a.status,a.headers,a.read()
  except Exception:
   if it==2:raise
   time.sleep(.6+it)
class Stream:
 def __init__(self,u):
  self.u=u;self.pos=0;self.cache={};self.logs={};s,h,y=fet(u,'HEAD',{});self.tag=h['ETag'];self.n=int(h['Content-Length']);assert s==200 and 1e6<self.n<180e6 and re.fullmatch(r'"[0-9a-f]{32}(?:-\d+)?"',self.tag);self.limit=20_000_000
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
    s,h,z=fet(self.u,'GET',{'Range':f'bytes={p}-{q}','If-Match':self.tag});assert s==206 and h['Content-Range']==f'bytes {p}-{q}/{self.n}'and h['ETag']==self.tag and len(z)==q-p+1,(s,dict(h),p,q);self.cache[i]=z;self.logs[p]=[p,q,hashlib.sha256(z).hexdigest()];assert sum(len(x)for x in self.cache.values())<=self.limit,'bounded per-source study cap'
   a.append(self.cache[i][max(0,lo-p):min(hi,q+1)-p])
  self.pos=hi;return b''.join(a)
 def close(self):pass
