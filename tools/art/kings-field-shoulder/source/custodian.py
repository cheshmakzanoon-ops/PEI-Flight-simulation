"""Produce only prelocked author DTM sites. Never save raw COG data or any hold heights."""
from pathlib import Path
from hashlib import sha256
from struct import pack,unpack_from
from collections import defaultdict
import sys,json,math
import numpy as np
import requests
from osgeo import gdal
gdal.UseExceptions()
def sha(b):return sha256(b).hexdigest()
def need(x,label):
 if not x:raise ValueError(label)
d=Path(__file__).resolve().parent
prelock=(d/'prelock.json').read_bytes()
need(sha(prelock)=='5fcf1107c866e89c48ef1445164a8f78f373882369323f05a8444f0edf030f8d','unchanged prelock')
s=json.loads(prelock);source=s['DTMProject']
roster=Path(sys.argv[1]).read_bytes()
need(sha(roster)=='b54dc7623cbab0d2a2258450e52c4341c6da0622fb6d6fd61765e1080a8edd79','unchanged exact author-site roster')
p=json.loads(roster);coords=p['points']
need(len(coords)==1457 and p['passed']==len(coords) and p['candidateBeforeHoldRemoval']==2091,'exact roster count')
need(p['columns']==['originalRasterRow','originalRasterColumn'] and p['prelock']==sha(prelock),'row/column + prelock')
need(all(len(row)==2 and all(type(a) is int and a%4==0 for a in row) for row in coords) and coords==sorted(coords) and len({tuple(x)for x in coords})==len(coords),'original grid coordinates')
url,etag,object_length=(source[k] for k in ['url','etag','expectedBytes'])
cap=5_000_000; queried=[]; used=0
session=requests.Session()
def exact_get(start,length,attribute):
 global used
 end=start+length-1
 need(0<=start<=end<object_length and 0<length<=cap and used+length<=cap,'tight bounded authorized range')
 headers={'Range':f'bytes={start}-{end}','If-Match':etag,'Accept-Encoding':'identity'}
 with session.get(url,headers=headers,allow_redirects=False,timeout=(8,20),stream=True) as r:
  need(r.status_code==206 and r.headers.get('ETag')==etag and r.headers.get('Content-Length')==str(length)
   and r.headers.get('Content-Encoding','identity')=='identity' and r.headers.get('Content-Range')==f'bytes {start}-{end}/{object_length}',f'conditional immutable {attribute} transport')
  b=r.raw.read(length+1)
  need(len(b)==length,f'exact {attribute} body')
  queried.append({'start':start,'length':length,'role':attribute,'sha256':sha(b)})
  used+=length
  return b
b=exact_get(0,8192,'signed original BigTIFF metadata')
need(sha(b)==source['expectedFirst8192ByteSHA256'] and b[:8]==b'II+\x00\x08\x00\x00\x00','original 8192 bytes and LE TIFF64')
ifd=unpack_from('<Q',b,8)[0]
need(ifd==200 and unpack_from('<Q',b,ifd)[0]==19,'signed root IFD')
tags={}
for i in range(19):
 at=ifd+8+i*20;k,t,n,v=unpack_from('<HHQQ',b,at)
 need(k not in tags,'unique TIFF tag')
 tags[k]=(t,n,v,b[at+12:at+20])
def inttag(k,t,v):
 a,n,x,_=tags[k]
 need((a,n,x)==(t,1,v),'registered raster scalar '+str(k))
 return x
w=inttag(256,4,197442);h=inttag(257,4,108635)
for k,t,v in [(258,3,32),(259,3,5),(262,3,1),(277,3,1),(284,3,1),(317,3,1),(322,3,512),(323,3,512),(339,3,3)]:inttag(k,t,v)
need(tags[33550][:3]==(12,3,616) and unpack_from('<3d',b,616)==(1.,1.,0.),'metre pixel')
need(tags[33922][:3]==(12,6,640),'known tiepoint tag')
a1,a2,a3,e,n,a6=unpack_from('<6d',b,640)
need((a1,a2,a3,e,n,a6)==(0.,0.,0.,2261621.,371370.,0.),'EPSG3979 registered tiepoint')
need(tags[34735][:3]==(3,32,688),'GeoKeys')
gg=unpack_from('<32H',b,688);need(gg[:4]==(1,1,0,7),'known GeoKeys version')
m={gg[i]:gg[i+1:i+4] for i in range(4,len(gg),4)}
need(m[1025]==(0,1,1) and m[3072]==(0,1,3979) and m[3076]==(0,1,9001),'pixel-is-area + EPSG3979 + metre')
need(tags[42113][3]==b'-32767\0\0' and tags[306][:3]==(2,20,596) and b[596:616]==b'2020:09:15 12:00:00\0','known nodata sentinel and TIFF date tag')
tile_columns=math.ceil(w/512);tile_rows=math.ceil(h/512)
need(tags[324][:3]==(16,tile_columns*tile_rows,3328) and tags[325][:3]==(4,tile_columns*tile_rows,661072),'known exact 512 Float32 tiles and array bases')
west,north,east,south=source['maximumRawRasterBoxWestNorthEastSouth']
rects=[r['nativeBoxWestSouthEastNorth'] for r in s['partition']['rectangles']]
need(len(rects)==15,'fifteen sealed hold rectangles')
bytile=defaultdict(list)
for i,(row,col) in enumerate(coords):
 x=e+col+.5;y=n-row-.5
 need(west+.5<=x<=east-.5 and south+.5<=y<=north-.5 and 0<=row<h and 0<=col<w,'bounded registered original pixel square')
 # Reject any +6m expanded hold square intersecting the original physical +/- .5m source pixel.
 need(all(x<l-6.5 or x>r+6.5 or y<bot-6.5 or y>top+6.5 for l,bot,r,top in rects),'sealed blind moat excludes entire author pixel')
 k=(row//512)*tile_columns+col//512
 bytile[k].append((i,row%512,col%512))
need(set(bytile).issubset({23103,23104,23489,23490}),'authorized 2x2 COG blocks')
vals=np.full(len(coords),np.nan,dtype='<f4')
tilecounts={};decompressed=0
for q,order in sorted(bytile.items()):
 at=unpack_from('<Q',exact_get(tags[324][2]+8*q,8,f'{q} tile address'))[0]
 length=unpack_from('<I',exact_get(tags[325][2]+4*q,4,f'{q} tile length'))[0]
 need(200000<length<=1_200_000 and at>=1_000_000,'individual bounded range')
 wire=exact_get(at,length,f'{q} original LZW-linked block')
 # Use GDAL with an in-memory classic little endian TIFF wrapper; no resampling.
 A={256:(4,1,512),257:(4,1,512),258:(3,1,32),259:(3,1,5),262:(3,1,1),
    277:(3,1,1),284:(3,1,1),317:(3,1,1),322:(3,1,512),323:(3,1,512),339:(3,1,3)}
 addr=8+2+12*(len(A)+2)+4;A[324]=(4,1,addr);A[325]=(4,1,len(wire))
 prefix=b'II*\x00\x08\x00\x00\x00'+pack('<H',len(A))+b''.join(pack('<HHII',k,*v)for k,v in sorted(A.items()))+b'\x00'*4
 need(len(prefix)==addr,'wrapper')
 name=f'/vsimem/kings-auth-dtm-{q}.tif'
 gdal.FileFromMemBuffer(name,prefix+wire)
 try:
  ds=gdal.Open(name,gdal.GA_ReadOnly)
  need(ds.RasterCount==1 and ds.RasterXSize==ds.RasterYSize==512 and ds.GetRasterBand(1).DataType==gdal.GDT_Float32,'exact tile decode')
  tile=ds.ReadAsArray()
  rows=np.asarray(order)
  vals[rows[:,0]]=tile[rows[:,1],rows[:,2]]
  ds=None
 finally:
  gdal.Unlink(name)
 del tile,wire
 tilecounts[str(q)]=len(order)
 decompressed+=262144
valid=np.isfinite(vals)&(vals!=-32767.)
need(valid.all(),'one or more predeclared author rows unavailable; HOLD rather than borrowing hidden pixels')
values=[[r,c,float(z)] for (r,c),z in zip(coords,vals)]
readable=(json.dumps({'scope':'Only 1457 prelocked TIFF author samples, no held rows, no full grid. Elevations exact original Float32 at pixel centres.','columns':['originalRasterRow','originalRasterColumn','originalCGVD2013Float32Metres'],'sourcePixelTiepoint':[e,n],'rows':values},separators=(',',':'))+'\n').encode()
r={'scope':'Authenticated official COG conditional ranges; original selected AUTHOR rows only. Native compressed 512px blocks unavoidable; binned author export has no held or moat values, no raw source persisted. No COPC read.',
   'publisher':'Natural Resources Canada CanElevation PEI-2020 project DTM',
   'projectRecord':source['record'],'license':source['license'],'original':{'url':url,'ETag':etag,'bytes':object_length,'shape':[h,w],'tiepoint':[e,n],'pixelIsArea':True,'1m':True,'horizontalEPSG':3979,'verticalClaim':'CGVD2013 metres as declared in original project/product metadata; GeoTIFF tags independently pin horizontal only','tiffDocumentDateTag':'2020:09:15 12:00:00; not per-return time','nodata':-32767},
   'ranges':queried,'wireBytes':used,'countsByOriginal512Block':tilecounts,'includedAuthorRows':len(coords),'noDataAuthorRows':int((~valid).sum()),'holdRectCount':len(rects),
   'sourceRosterSHA256':sha(roster),'prelockSHA256':sha(prelock),'originalSelectedValuesF32SHA256':sha(vals.tobytes()),'authorRowsJSONSHA256':sha(readable)}
out=Path(sys.argv[2]);need(out.is_dir(),'existing output folder')
(out/'author-dtm.json').write_bytes(readable)
(out/'author-custody.json').write_text(json.dumps(r,indent=2)+'\n')
print(json.dumps({'rows':len(coords),'httpRequests':len(queried),'used':used,'tileCounts':tilecounts,'masked_SHA256':sha(readable),'receiptSha256':sha((out/'author-custody.json').read_bytes())},indent=2))
