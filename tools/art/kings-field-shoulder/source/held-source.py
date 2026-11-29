"""Narrow COPC custody; metadata-only cmd pin, or sealed scoring query (used by held-score.py)."""
from hashlib import sha256
from pathlib import Path
from io import RawIOBase
from urllib.request import Request,urlopen
from urllib.error import HTTPError,URLError
from time import sleep
from struct import unpack_from
import json,sys,re
from laspy import CopcReader
import pyproj
D=Path(__file__).resolve().parent
P=D/'prelock.json'; M=D/'held-source-pin.json'
S=sha256(P.read_bytes()).hexdigest()
assert S=='5fcf1107c866e89c48ef1445164a8f78f373882369323f05a8444f0edf030f8d'
p=json.loads(P.read_text());s=p['originalPointSource']
assert s['requiredActualHoldFiles']==['pei_2020_449000_699000.copc.laz']; FILE=s['requiredActualHoldFiles'][0];URL=s['root']+FILE
VCRS='https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/CanElevation-LiDARPointClouds_products_specs_EN.pdf'
def req(url,method,headers):
 assert url==URL
 for attempt,delay in enumerate((.6,1.4,3.0,0.0)):
  try:return urlopen(Request(url,method=method,headers={'Accept-Encoding':'identity',**headers}),timeout=28)
  except HTTPError as e:
   if e.code not in (429,502,503,504) or attempt==3:raise
   e.close()
  except (URLError,TimeoutError):
   if attempt==3:raise
  sleep(delay)
def take(at,n,p):
 t=at+n-1
 assert 0<=at<=t<p['sourceBytes'] and n<=2_000_000
 with req(URL,'GET',{'Range':f'bytes={at}-{t}','If-Match':p['sourceETag']})as r:
  h=r.headers
  assert r.status==206 and h.get('Content-Range')==f"bytes {at}-{t}/{p['sourceBytes']}" and h.get('ETag')==p['sourceETag']
  assert h.get('Content-Length')==str(n) and h.get('Content-Encoding','identity')=='identity'
  b=r.read(n+1);assert len(b)==n
  return b
def metadata(B):
 assert B[:4]==b'LASF' and B[24:26]==bytes([1,4])
 fmt=B[104]&63;hdr=unpack_from('<H',B,94)[0];off,nvlr=unpack_from('<II',B,96)
 assert fmt==6 and 375<=hdr<=4096 and 375<=off<=len(B) and 1<=nvlr<=20
 copc=None;wkt=None;ids=[]
 for i in range(nvlr):
  n=unpack_from('<H',B,hdr+20)[0]; ID=unpack_from('<H',B,hdr+18)[0];name=B[hdr+2:hdr+18].rstrip(b'\0').decode('ascii')
  payload=B[hdr+54:hdr+54+n];assert len(payload)==n
  if name=='copc' and ID==1:copc=payload
  if name=='LASF_Projection' and ID==2112:wkt=payload.rstrip(b'\0').decode()
  ids.append([name,ID]);hdr+=54+n
 assert copc is not None and wkt is not None and len(copc)==160 and (w:=pyproj.CRS.from_wkt(wkt)).to_epsg()==2961
 assert not w.is_compound and w.is_projected
 scale=unpack_from('<3d',B,131);offs=unpack_from('<3d',B,155)
 assert all(0<k<=.02 for k in scale)
 assert hdr==off
 return {'headerBLA':'LAS 1.4 COPC PDRF6','horizontalEPSG':2961,'pointDataOffset':off,'vlrs':ids,
   'scaleXYZ':scale,'offsetXYZ':offs,'headerAndVlrSHA256':sha256(B[:off]).hexdigest(),'metadataPinReadSHA256':sha256(B).hexdigest(),
   'reportedCreationDayYear':list(unpack_from('<HH',B,90)),
   'projectRecord':s['record'],'publisherVerticalProof':VCRS,'verticalClaim':'Publisher declares all CanElevation point cloud data CGVD2013 orthometric metres EPSG:6647; this particular LAS WKT certifies horizontal EPSG:2961 only. Do not infer vertical datum from residual agreement.'}
def pin():
 assert not M.exists(),'do not silently repin'
 with req(URL,'HEAD',{})as r:
  assert r.status==200 and r.geturl()==URL
  etag=r.headers.get('ETag');ln=int(r.headers.get('Content-Length','0'))
  assert re.fullmatch(r'"[0-9a-f]{32}(?:-[0-9]+)?"',etag) and 1_000_000<=ln<=120_000_000 and r.headers.get('Accept-Ranges','').lower()=='bytes'
  t={'scope':'Before unblinding metadata-only custody. Fixed original NRCan study point object, exact ranges only. No source elevations examined.',
   'sourceURL':URL,'sourceETag':etag,'sourceBytes':ln,'sourceLastModified':r.headers.get('Last-Modified'),'prelockSHA256':S}
 B=take(0,8192,t)
 t.update(metadata(B));M.write_text(json.dumps(t,indent=2)+'\n');print(json.dumps({'path':str(M),'sha256':sha256(M.read_bytes()).hexdigest(),'pointObjectETag':etag,'bytes':ln,'fmt':t['headerBLA']},indent=2))
class Ranges(RawIOBase):
 def __init__(self, receiptHash):
  b=M.read_bytes();assert sha256(b).hexdigest()==receiptHash
  self.meta=json.loads(b);assert self.meta['sourceURL']==URL and self.meta['prelockSHA256']==S
  self.logs={};self.cache={};self.pos=0;self.total=0;self.cap=7_000_000
  hdr=take(0,self.meta["pointDataOffset"],self.meta);assert metadata(hdr)["headerAndVlrSHA256"]==self.meta["headerAndVlrSHA256"]
  self.initial=hdr;self.total=len(hdr);self.logs[0]=[0,len(hdr),sha256(hdr).hexdigest(),'revalidate metadata only']
 def tell(self):return self.pos
 def seekable(self):return True
 def readable(self):return True
 def seek(self,n,whence=0):
  off=n if whence==0 else self.pos+n if whence==1 else self.meta['sourceBytes']+n
  assert 0<=off<=self.meta['sourceBytes'];self.pos=off;return off
 def readinto(self,out):
  b=self.read(len(out));out[:len(b)]=b;return len(b)
 def read(self,n=-1):
  assert n>=0 and n<=2_000_000,'no open-ended reads'
  if not n:return b''
  lo=self.pos;hi=min(lo+n,self.meta['sourceBytes'])
  if lo==hi:return b''
  if hi<=len(self.initial):self.pos=hi;return self.initial[lo:hi]
  a=[];width=65536
  for i in range(lo//width,(hi-1)//width+1):
   start=i*width;end=min(start+width,self.meta['sourceBytes'])
   if start not in self.cache:
    length=end-start
    assert self.total+length<=self.cap,'7MB safety range cap; do not fetch full object'
    part=take(start,length,self.meta)
    self.cache[start]=part;self.total+=length
    self.logs[start+len(self.initial) if start==0 else start]=[start,length,sha256(part).hexdigest(),'exact COPC stream range']
   a.append(self.cache[start][max(lo,start)-start:min(hi,end)-start])
  self.pos=hi;result=b''.join(a);assert len(result)==hi-lo
  return result
def reader(receiptHash):return CopcReader(Ranges(receiptHash))
if __name__=='__main__':
 assert sys.argv[1:]==['pin'];pin()
