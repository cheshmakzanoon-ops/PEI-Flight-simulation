"""CPU-only archive custody and HedgeStream geography, no asset network."""
from collections import Counter
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
from zlib import crc32
import gzip,json,math,struct,sys
P,O,X,N=map(Path,sys.argv[1:]);H=lambda b:sha256(b).hexdigest()
W='world/woodland/hedgerows-v1/'; paths=[('hedge-04.pack',493149,532821),('hedge-05.pack',0,12602)]
old=N.read_bytes(); assert H(old)=='d649d2a7cb2124e40c5174cde8b8864d2c2de85f4907653f06680f54b97a25e2'
q=json.loads(old); assert not q['pass'] and q['failure']=='foreign or body/candidate HTTP failure'
assert [i['choice']for i in q['cases']]==['preview','ordinary','launcher-original'] and all(c['pass']for c in q['cases'][:2])
assert q['cases'][2]['native']['events']==[] and not q['cases'][2]['native']['frames']
listed={(W+f,'bytes='+str(l)+'-'+str(r))for f,l,r in paths}
expect=listed|{('world/detail/index.json',None)}
old_fail=q['cases'][2]['requestFailures']
assert len(old_fail)==3 and {(j['path'],j['range'])for j in old_fail}==expect and all(j['why']=='net::ERR_ABORTED' for j in old_fail)
with ZipFile(X)as outer,ZipFile(O)as base,ZipFile(BytesIO(outer.read('assets-v5.zip'))) as upd:
 closure=json.loads(upd.read('ASSETS.json'))
 assert H(json.dumps(closure,sort_keys=True).encode())==q['approval']['closure']=='a91011720deb52df2dc7a9e8c3427146df5d3f47eba2f43e027e772fda00ad48'
 def asset(k):
  n='sim/'+k; data=(upd if n in upd.namelist()else base).read(n)
  assert H(data)==closure[k];return data
 idx=asset(W+'index.json');tiles=json.loads(idx)
 assert H(idx)=='601cb33036c694028dc1c04f0107263108d9d786218f69ace58fdb2798f09f2a'
 source=(P/'src/sim/hedge-stream.ts').read_bytes(); detail=(P/'src/render/detail.ts').read_bytes(); packs=(P/'src/sim/packed-bytes.ts').read_bytes()
 assert source.count(b'AbortSignal.timeout(8000)')==1 and detail.count(b'AbortSignal.timeout(6500)')==1 and b'prefetch=3600' in source and b'maxInflight=2' in source
 assert b'Damaged hedgerow support' in source and b'Hedgerow support checksum failure' in source
 # Reproduce nearest exact x/z signed catalogue rectangles with the custody
 # bounds. No pixels or physical previous household measurements are used.
 rad=math.pi/180.;phi=46.5*rad;t=1-6.69437999014e-3*math.sin(phi)**2
 mx=6378137*rad*math.cos(phi)/math.sqrt(t);mz=6378137*(1-6.69437999014e-3)*rad/t**1.5
 pr=lambda x,y:((x+63.2)*mx,(46.5-y)*mz)
 corner=pr(tiles['bounds'][0],tiles['bounds'][3]);end=pr(tiles['bounds'][2],tiles['bounds'][1])
 dx,dz=(end[0]-corner[0])/32,(end[1]-corner[1])/22; spot=pr(-63.210003053572606,46.2397464876677)
 def dist(r):
  i,j=map(int,r['id'].split('-')); lo=[corner[0]+i*dx,corner[1]+j*dz]
  return math.hypot(*[z-min(a+s,max(a,z)) for a,s,z in zip(lo,(dx,dz),spot)])
 ranked=sorted(tiles['tiles'],key=dist)
 rows=[]
 for f,l,r in paths:
  pack=int(f[6:8]);declared=tiles['packs'][pack]; b=asset(W+f)
  assert declared==dict(file=f,bytes=len(b),sha256=H(b))
  [(slot,desc)]=[(i,a)for i,a in enumerate(ranked)if a['pack']==pack and a['offset']==l and a['bytes']==r-l+1]
  encoded=b[l:r+1]; b0=gzip.decompress(encoded)
  CRC,ISIZE=struct.unpack('<II',encoded[-8:])
  assert H(b0)==desc['sha256'] and len(b0)==ISIZE==desc['count']*6 and CRC==crc32(b0)
  row=list(struct.iter_unpack('<HHBB',b0));keys=[x[1]*65536+x[0]for x in row]
  assert keys==sorted(set(keys)) and all(x<=math.floor(dx*8) and z<=math.floor(dz*8) and 8<=h<=64 and 1<=a<=3 for x,z,h,a in row)
  assert slot<9 and dist(desc)<=3600
  rows.append(dict(path=W+f,requestedRange=f'bytes={l}-{r}',HTTP206=f'bytes {l}-{r}/{len(b)}',
            tile=desc['id'],expectedStatus=206,spanBytes=len(encoded),compressedSHA=H(encoded),packSHA=H(b),
            gzipCRC32=f'{CRC:08x}',gzipDecodedBytes=ISIZE,count=desc['count'],decodedSHA=H(b0),
            exactDefaultTimeoutMs=8000,nearestStartingRankOne=slot+1,sourceApproxStartingTileDistanceM=dist(desc)))
 w=asset('world/detail/index.json');assert len(w)==41987 and H(w)=='a92bad71e77dfb72cf02c7e4934543a86f9ac528f0cee057ddcdb16c724e1207'
 info=dict(scope='Only these two exact clock-owned optional Cornwall hedgerow chunks and the known detail index; no essential payload, module, malformed range, network or unknown-failure relaxation. Earlier disabled control held before any trusted action or native sample.',
    acceptedPredecessorPreviewOrdinaryOnly=H(old),assetsClosure=q['approval']['closure'],qAuthenticRange=q['approval']['qRange'],qSHA=q['approval']['qSHA'],
    hedgeAtlasIndex=H(idx),flightOwnerSource=H(source),detailOwnerSource=H(detail),packedRangesSource=H(packs),rows=rows,
    detailIndex=dict(path='world/detail/index.json',byteLength=len(w),expectedStatus=200,sha256=H(w),timerMS=6500))
print(json.dumps(info,indent=2))
