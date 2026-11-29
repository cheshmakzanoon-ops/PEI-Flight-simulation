"""Souris q130333/39 bounded compressed evidence. No elevation decompression."""
from dataclasses import dataclass
from hashlib import sha256
from io import RawIOBase
from pathlib import Path
from struct import unpack_from
from collections import defaultdict
import argparse, json, os
import numpy as np

if not __debug__:raise RuntimeError('strict guard mode required')
SIZE=52_238_150
PRIOR_AUTHORITY_BYTES=1377
CAP=5_000_000-PRIOR_AUTHORITY_BYTES
ETAG='"cc873f421d8ba714d30ad623fb3be1a1-7"'
URL='https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_457000_701000.copc.laz'
WKT='6f15a566bdf98f65f06c99fc8877fe2a4b7fe4a2ebeb17238b8923a8ca673a40'
SPLIT='2220bff2bdfe8e43802b01561fb930a9179ce0460d921c8322f2681fdebc3025'
NATIVE='9694208c2f6a2e77f7bd78dccc32a3a6d5146f4d12b80bb34748ddb2fa0722b7'
INDEPENDENT='7e6e6a854c7ee08922a388db7889e7a741ee738db238232cccd4e1f5f2299fe0'
H=lambda p:sha256(p.read_bytes()if isinstance(p,Path)else p).hexdigest()
J=lambda p:json.loads(p.read_bytes())
def dumping(p,data,exclusive=True):
 q=p if exclusive else p.with_suffix('.tmp')
 with q.open('x' if exclusive else 'w')as f:f.write(json.dumps(data,indent=2,allow_nan=False)+'\n')
 if q!=p:q.replace(p)

@dataclass(frozen=True)
class Node:
 offset:int
 byte_size:int
 point_count:int
def node_fields(n):return n.offset,n.byte_size,n.point_count
def proper(n,ds):
 return ds<=n.offset<n.offset+n.byte_size<=SIZE and n.point_count>0
class ByteWindow(RawIOBase):
 def __init__(self,dir,active,scope):
  self.dir=dir;self.c={};self.pos=0;self.asked=[];self.actual=0;self.s=None;self.scope=scope
  if active:
   assert not (dir/'attempts.json').exists()
   import requests
   self.s=requests.Session()
  else:
   j=J(dir/'TRANSPORT.private.json');assert j['officialSize']==SIZE and j['exactETag']==ETAG and j['exactScope']==self.scope and j['target']==URL and j['combinedCap']==CAP
   assert j['actualWireBody']==j['reservedWireBody']<=CAP and j['reservedWireBody']==sum(v['length']for v in j['attempts'])
   for x in j['attempts']:
    a,b=x['a'],x['bExclusive'];p=dir/f'{a}-{b}.bin';b0=p.read_bytes()
    assert 0<=a<b<=SIZE and b-a==x['length'] and len(b0)==b-a and H(b0)==x['sha256'] and x['state']=='complete'
    self.c[a,b]=b0
 def seekable(self):return True
 def readable(self):return True
 def tell(self):return self.pos
 def seek(self,a,whence=0):
  assert whence in (0,1,2)
  p=a+(0,self.pos,SIZE)[whence];assert 0<=p<=SIZE
  self.pos=p;return p
 def readinto(self,b):
  v=self.read(len(b));b[:len(v)]=v;return len(v)
 def ledger(self):
  x={'target':URL,'officialSize':SIZE,'exactETag':ETAG,'exactScope':self.scope,'combinedCap':CAP,
   'reservedWireBody':sum(v['length']for v in self.asked),'actualWireBody':self.actual,'attempts':self.asked,'singleRunNoRetries':True}
  dumping(self.dir/'attempts.json',x,exclusive=False);return x
 def get(self,a,b):
  n=b-a;assert self.s is not None and 0<=a<b<=SIZE and 0<n<=1_000_000 and b-a<SIZE
  assert sum(v['length']for v in self.asked)+n<=CAP
  row={'a':a,'bExclusive':b,'length':n,'state':'reserved'};self.asked.append(row);self.ledger()
  with self.s.get(URL,headers={'If-Match':ETAG,'Range':f'bytes={a}-{b-1}','Accept-Encoding':'identity'},
                  stream=True,allow_redirects=False,timeout=(8,35))as q:
   row['status']=q.status_code;self.ledger()
   assert q.url==URL and q.status_code==206 and (q.headers.get('ETag'),q.headers.get('Content-Length'))==(ETAG,str(n))
   assert q.headers.get('Content-Range')==f'bytes {a}-{b-1}/{SIZE}' and q.headers.get('Content-Encoding','identity')=='identity'
   out=bytearray()
   while len(out)<n:
    v=q.raw.read(min(n-len(out),65_536),decode_content=False)
    if not v:break
    self.actual+=len(v);out.extend(v)
   assert len(out)==n
  b0=bytes(out)
  with (self.dir/f'{a}-{b}.bin').open('xb') as f:f.write(b0)
  row['sha256']=H(b0);row['state']='complete';self.c[a,b]=b0;self.ledger();return b0
 def missing(self,a,b):
  at=a;d=0
  for l,h in sorted(self.c):
   if h<=at or l>=b:continue
   d+=max(0,l-at);at=min(b,max(at,h))
   if at==b:break
  return d+b-at
 def read(self,n=-1):
  assert 0<=n<=CAP
  a=self.pos;b=min(SIZE,a+n);out=[]
  while a<b:
   rs=[(l,r)for l,r in self.c if l<=a<r]
   if rs:
    l,r=max(rs,key=lambda v:v[1]);e=min(b,r);out.append(self.c[l,r][a-l:e-l]);a=e
   else:
    e=min(a+1_000_000,b,min((l for l,h in self.c if l>a),default=b))
    out.append(self.get(a,e));a=e
  self.pos=b;return b''.join(out)
def selection(z):
 from laspy import DecompressionSelection
 q=DecompressionSelection.base().decompress_classification().decompress_flags().decompress_point_source_id().decompress_gps_time()
 return q.decompress_z() if z else q
def auth_header(rd):
 rd.seek(0);h=rd.read(375);assert h[:4]==b'LASF' and h[24:26]==b'\x01\x04' and h[104]&63==6
 offset=unpack_from('<I',h,96)[0];assert 375<offset<=8192
 rd.seek(0);b=rd.read(offset);p=unpack_from('<H',b,94)[0];n=unpack_from('<I',b,100)[0]
 assert 0<n<=40 and 375<=p<=offset
 out={}
 for _ in range(n):
  assert p+54<=offset
  uid=b[p+2:p+18].rstrip(b'\x00');tag,z=unpack_from('<HH',b,p+18)
  assert p+54+z<=offset and (uid,tag)not in out
  out[uid,tag]=b[p+54:p+54+z];p+=54+z
 assert p==offset and len(out[b'copc',1])==160 and len(out[b'laszip encoded',22204])
 assert H(out[b'LASF_Projection',2112].rstrip(b'\x00'))==WKT
 return {'name':'LAS 1.4 PDRF 6 COPC','xyNativeEPSG':2961,'vertical':'CGVD2013 orthometric metres per original project specification',
         'knownProjectWKT':WKT,'dataStart':offset,'headerVlrSHA256':H(b)}
def enumerate_ranges(window,c,domains,meta):
 from laspy.copc import Bounds,load_octree_for_query
 seen={}
 for x,z,X,Z in domains:
  lo,hi=np.array([x,z]),np.array([X,Z])
  assert np.all(lo>=c.header.mins[:2]) and np.all(hi<=c.header.maxs[:2])
  bounds=Bounds(lo,hi).ensure_3d(c.header.mins,c.header.maxs)
  for n in load_octree_for_query(window,c.copc_info,c.root_page,query_bounds=bounds,level_range=None):
   if n.point_count:
    assert proper(n,meta['dataStart']);seen[node_fields(n)]=n
 out=[seen[k] for k in sorted(seen)]
 assert out and all(a.offset+a.byte_size<=b.offset for a,b in zip(out,out[1:]))
 return out

def select(split,native,ind):
 assert H(split)==SPLIT and H(native)==NATIVE and H(ind)==INDEPENDENT
 g,n=J(split),J(native);assert g['target']=='q130333/39' and n['complete'] and n['everyApertureVisible'] and not n['errors']
 assert all(x['tile']=='q130333' and x['ordinal']==39 for x in n['frames'])
 xs=g['gridHalfMetres'];assert [len(xs[k])for k in ('author','held0','held1','held2')]==[36,34,34,34]
 by_y=defaultdict(list);seen=set()
 for role in ('author','held0','held1','held2'):
  for x,y in xs[role]:
   assert (x,y) not in seen;seen.add((x,y));by_y[y].append(x)
 def runs(a):
  a=sorted(a);lo=hi=a[0]
  for v in a[1:]:
   if v==hi+1:hi=v
   else:yield lo,hi;lo=hi=v
  yield lo,hi
 boxes=[[lo*.5,y*.5,(hi+1)*.5,(y+1)*.5]for y,a in sorted(by_y.items())for lo,hi in runs(a)]
 return boxes
def capture(a):
 from laspy.copc import CopcReader
 boxes=select(a.split,a.native,a.independent)
 assert a.immutable_collection=='souris-39-pei2020-compressed-only'
 os.umask(0o077);a.out.mkdir()
 with ByteWindow(a.out,True,SPLIT)as raw:
  try:
   auth=auth_header(raw);raw.seek(0)
   with CopcReader(raw,close_fd=False,http_num_threads=1,decompression_selection=selection(False))as c:
    assert H(c.header.vlrs.get('WktCoordinateSystemVlr')[0].string.rstrip('\x00').encode())==WKT
    assert np.all(np.isfinite(c.header.scales)) and np.min(c.header.scales)>0 and max(c.header.scales[:2])<=.02
    leaves=enumerate_ranges(raw,c,boxes,auth)
    assert sum(raw.missing(q.offset,q.offset+q.byte_size)for q in leaves)+sum(v['length']for v in raw.asked)<=CAP
    for q in leaves:
     raw.seek(q.offset);assert len(raw.read(q.byte_size))==q.byte_size
   s=raw.ledger();assert s['actualWireBody']==s['reservedWireBody']<=CAP
   s.update({'subject':'q130333/39 only','sourceMetadata':auth,'priorAuthorityBytes':PRIOR_AUTHORITY_BYTES,
    'combinedIncludingPrior':s['actualWireBody']+PRIOR_AUTHORITY_BYTES,'originalCompressedLeavesOnly':[node_fields(q)for q in leaves],
    'selection':SPLIT,'independentStock':INDEPENDENT,'openedElevations':False,'heldValuesRead':False})
   dumping(a.out/'TRANSPORT.private.json',s)
   print(json.dumps({'receivedIncludingEarlierMetadata':s['combinedIncludingPrior'],'rangeCount':len(s['attempts']),
    'compressedLeaves':len(leaves),'receiptSHA256':H(a.out/'TRANSPORT.private.json')}))
  finally:
   if raw.s:raw.s.close()
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('split',type=Path);p.add_argument('native',type=Path);p.add_argument('independent',type=Path);p.add_argument('--out',type=Path);p.add_argument('--immutable-collection')
 a=p.parse_args()
 if a.out:capture(a)
 else:print('Exact closed allowed boxes:',len(select(a.split,a.native,a.independent)))
