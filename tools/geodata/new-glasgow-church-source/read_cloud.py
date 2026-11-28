import io,urllib.request,json,sys
from pathlib import Path
from hashlib import sha256
from laspy import CopcReader
from laspy.copc import Bounds
import numpy as np
p=Path(sys.argv[1])
oracle=json.loads((p/'copc-prelock.json').read_text())
u='https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/'+oracle['tile']+'.copc.laz'
total=oracle['wireBytes']; tag='"'+oracle['etag']+'"'; cap=oracle['readCap']
assert sha256((p/'copc.head').read_bytes()).hexdigest()==oracle['first4096']
class Refuse(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
opener=urllib.request.build_opener(Refuse())
class Bounded(io.RawIOBase):
 def __init__(self):
  super().__init__();self.i=0;self.r=[];self.bytes=0;self.pref=(p/'copc.head').read_bytes()
 def seekable(self):return True
 def readable(self):return True
 def tell(self):return self.i
 def seek(self,k,which=0):
  self.i=([0,self.i,total][which]+k)
  assert 0<=self.i<=total;return self.i
 def readinto(self,dst):
  b=self.read(len(dst));dst[:len(b)]=b;return len(b)
 def read(self,n=-1):
  assert n>=0 and self.i+n<=total
  if n==0:return b''
  a=self.i;end=a+n-1;self.i+=n
  if end<len(self.pref):return self.pref[a:end+1]
  assert self.bytes+n<=cap
  q=urllib.request.Request(u,headers={'Range':f'bytes={a}-{end}','Accept-Encoding':'identity','If-Match':tag})
  with opener.open(q,timeout=13) as r:
   assert r.status==206 and r.headers['ETag']==tag and r.headers['Content-Range']==f'bytes {a}-{end}/{total}' and int(r.headers['Content-Length'])==n
   assert r.headers.get('Content-Encoding','identity')=='identity'
   b=r.read(n+1)
  assert len(b)==n;self.bytes+=len(b);self.r.append({'byteRange':[a,end],'sha':sha256(b).hexdigest()})
  return b
bounds=json.loads((p/'native-bounds.json').read_text())
b=Bounds(np.asarray(bounds[0]),np.asarray(bounds[1]))
wire=Bounded()
with CopcReader.open(wire) as reader:
 crs=reader.header.vlrs.get('WktCoordinateSystemVlr');assert len(crs)==1
 (p/'native-projection.wkt').write_text(crs[0].string)
 z=reader.query(bounds=b)
 print('queried',len(z),'downloaded',wire.bytes,file=sys.stderr)
 np.savez_compressed(p/'eligible-native-returns.private.npz',x=np.asarray(z.x),y=np.asarray(z.y),z=np.asarray(z.z),withheld=np.asarray(z.withheld),
   classification=np.asarray(z.classification),return_number=np.asarray(z.return_number))
(p/'wire-ranges.json').write_text(json.dumps({'receivedRemoteBytes':wire.bytes,'remoteRanges':wire.r})+'\n')
