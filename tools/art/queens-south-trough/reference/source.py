"""Evaluator-only strict exact-range reader; no command-line entry point and no network at import."""
from __future__ import annotations
import importlib.util, math, re, struct, uuid
from pathlib import Path

import numpy as np
from model import check, sha, preflight, native_tile, reference_shape, reference_xy, native_nodata, tile_side

URL='https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/PEI-Prince_Edward_Island_2020-1m-dtm.tif'
CATALOG='https://open.canada.ca/data/dataset/957782bf-847c-4644-a757-e383c0057995'
LICENCE='https://open.canada.ca/en/open-government-licence-canada'
TAG='"9e5249deef1137ddcce504d6f4bca1a9-131"'
SIZE=34973844421
HEADER=8192
HEAD_SHA='cc460f169f0da291f44141df45e2ddda8098bdfa66db86f95895ef992f28fdd5'
EXACT_TILES=(55803,55804)
MAX_WIRE=3_000_000
MAX_BLOCK=1_200_000
MAX_REQUESTS=7
OLD_READER='tools/art/cape-tryon-dry-crest/source/acquire_dated_chip.py'
OLD_READER_HASH='ecbc4cb18351bdbcd28a1881430ef1997319d8331843e5fc3774e158254e36e1'

def prior_parser(repo):
    """Pure existing primary BigTIFF parser from the exact archived repository; remote cap handled below."""
    src=Path(repo)/OLD_READER
    preflight(src,OLD_READER_HASH)
    spec=importlib.util.spec_from_file_location('locked_published_pei_header',src)
    check(spec and spec.loader,'old repository range reader available')
    p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
    check(p.URL==URL and p.TAG==TAG and p.SIZE==SIZE,'same archived exact NRCan object')
    return p.envelope

class Stream:
    """Production call site must own a separately authorized one-shot token. Injected session tests are private fixtures."""
    def __init__(self,session):
        self.session=session
        self.attempted=0
        self.count=0
        self.logs=[]
        self.intervals=set()
    def read(self,at,n,role):
        check(type(at)is int and type(n)is int and 0<=at<at+n<=SIZE
         and self.attempted+n<=MAX_WIRE and self.count<MAX_REQUESTS and (at,n)not in self.intervals,
         'immutable COG transport out of budget, repeated or outside object')
        self.intervals.add((at,n));self.attempted+=n;self.count+=1
        end=at+n-1; cr=f'bytes {at}-{end}/{SIZE}'
        with self.session.get(URL,stream=True,allow_redirects=False,timeout=(8,20),
             headers={'If-Match':TAG,'Range':f'bytes={at}-{end}','Accept-Encoding':'identity','Connection':'close'})as resp:
            check(resp.status_code==206 and resp.headers.get('ETag')==TAG and resp.headers.get('Content-Range')==cr
               and resp.headers.get('Content-Length')==str(n) and resp.headers.get('Content-Encoding','identity')=='identity'
               and resp.headers.get('Transfer-Encoding') is None,
               'original immutable conditional HTTP206 required; no redirects or full-file fallback')
            body=resp.raw.read(n,decode_content=False)
            check(type(body)is bytes and len(body)==n,'exact authorised source-range length')
        self.logs.append({'offset':at,'bytes':n,'role':role,'sha256':sha(body)})
        return body

class SignedHeader:
    def __init__(self,stream):self.stream=stream
    def read(self,at,n,role):
        check((at,n)==(0,HEADER),'only original primary header authorised at this phase')
        b=self.stream.read(at,n,role)
        check(sha(b)==HEAD_SHA,'signed primary IFD/GeoKeys header SHA')
        return b

def tile_ranges(tiles,d,stream):
    check(tuple(tiles)==EXACT_TILES,'only the two predetermined source tiles')
    intervals=[]
    for q in tiles:
        at=struct.unpack('<Q',stream.read(d[324][2]+8*q,8,f'primary tile {q} source address'))[0]
        n=struct.unpack('<I',stream.read(d[325][2]+4*q,4,f'primary tile {q} source length'))[0]
        check(1_000_000<=at<at+n<=SIZE and 0<n<=MAX_BLOCK,'exact original full-resolution range safe')
        intervals.append((q,at,n))
    si=sorted((a,a+n)for _,a,n in intervals)
    check(all(a>=b for (_,b),(a,_)in zip(si,si[1:])),'no overlapping source block ranges')
    check(stream.attempted+sum(n for _,_,n in intervals)<=MAX_WIRE,'reserve all payload bytes before any value-bearing range')
    return tuple(intervals)

def rehouse(wire):
    """Same original standard TIFF LZW Float32 bytes under a minimal one-tile virtual envelope, no warp/averaging."""
    tags={256:(4,1,512),257:(4,1,512),258:(3,1,32),259:(3,1,5),262:(3,1,1),
          277:(3,1,1),284:(3,1,1),317:(3,1,1),322:(4,1,512),323:(4,1,512),339:(3,1,3)}
    start=8+2+12*(len(tags)+2)+4
    tags[324]=(4,1,start);tags[325]=(4,1,len(wire))
    p=b'II*\x00\x08\x00\x00\x00'+struct.pack('<H',len(tags))+b''.join(
        struct.pack('<HHII',k,*v)for k,v in sorted(tags.items()))+b'\x00'*4
    check(len(p)==start and len(wire)<=MAX_BLOCK,'safe standard LZW memory envelope')
    return p+wire

def exact_selected_pixels(wire,pixels):
    # GDAL must decompress the contributing native block internally, but Python only asks for selected original 1x1 words.
    from osgeo import gdal
    gdal.UseExceptions()
    name='/vsimem/queens-original-word-only-'+uuid.uuid4().hex+'.tif'
    check(pixels and len(set(pixels))==len(pixels) and all(0<=r<512 and 0<=c<512 for r,c in pixels),'selected original block cells only')
    gdal.FileFromMemBuffer(name,rehouse(wire))
    try:
        d=gdal.OpenEx(name,gdal.OF_RASTER|gdal.OF_READONLY,allowed_drivers=['GTiff'])
        check(d is not None and [d.RasterXSize,d.RasterYSize,d.RasterCount]==[512,512,1],'actual native Float32 COG block')
        band=d.GetRasterBand(1)
        check(band.DataType==gdal.GDT_Float32 and band.GetOverviewCount()==0,'no generated overview or type change')
        b=bytearray(4*len(pixels));width=4
        import sys
        for i,(r,c) in enumerate(pixels):
            word=band.ReadRaster(c,r,1,1,1,1,buf_type=gdal.GDT_Float32)
            check(len(word)==4,'one original float word')
            b[width*i:width*i+width]=word if sys.byteorder=='little' else word[::-1]
        band=None;d=None
    finally:gdal.Unlink(name)
    return b

def values_in_scope(plan,stream,archived_parser):
    check(tuple(plan['compressedBlockOrdinals'])==EXACT_TILES,'immutable exact two-tile forecast')
    block={q:[]for q in EXACT_TILES}
    claimed=set()
    for k,(r,c,_,_,_) in enumerate(plan['rows']):
        check((r,c)not in claimed and 0<=r<reference_shape[0] and 0<=c<reference_shape[1],'original raster bounds and unique exact source word')
        claimed.add((r,c))
        block[native_tile(r,c)].append((k,r%512,c%512))
    tags=archived_parser(SignedHeader(stream))
    expected_table_rows=math.ceil(reference_shape[0]/512)*math.ceil(reference_shape[1]/512)
    check(tags[324]==(16,expected_table_rows,3328) and tags[325]==(4,expected_table_rows,661072),'reference header through actual archived parser')
    ranges=tile_ranges(EXACT_TILES,tags,stream)
    allvalues=np.full(len(plan['rows']),np.nan,dtype='<f4')
    for q,at,n in ranges:
        body=stream.read(at,n,f'primary tile {q} original LZW (evaluator only)')
        positions=block[q];check(bool(positions),'no request for an empty signed block')
        words=exact_selected_pixels(body,[(r,c)for _,r,c in positions])
        del body
        orig=np.frombuffer(words,dtype='<f4')
        allvalues[[i for i,_,_ in positions]]=orig
        del orig,words
    check(np.isfinite(allvalues).all() and stream.count==MAX_REQUESTS,'all requested original native slots remained available one time')
    return allvalues

def custody(stream):
    return {'scope':'Same-acquisition finer product consistency, not a raw-return or independent acquisition validation.',
        'publisher':'Natural Resources Canada CanElevation, Prince Edward Island 2020 named project 1 m DTM',
        'source':{'sourceProductCatalogue':CATALOG,'license':LICENCE,'url':URL,'strongETag':TAG,'objectBytes':SIZE,
                  'first8192SHA256':HEAD_SHA,'horizontalCRS':'EPSG:3979','axisOrder':'Easting/Northing',
                  'verticalDatum':'CGVD2013 orthometric metre as specified for the original project product; GeoTIFF projected keys are horizontal',
                  'rasterRowsColumns':list(reference_shape),'unresampledPixelAreaNorthwestCornerEastingNorthing':list(reference_xy),
                  'nativeNoData':native_nodata,'nativeTileSide':tile_side,'primaryFullResolutionTiles':list(EXACT_TILES)},
        'attemptedBytes':stream.attempted,'completeExactRanges':stream.logs,'requestCountIncludingRefused':stream.count,
        'transportCaps':{'requestCount':MAX_REQUESTS,'bodyBytes':MAX_WIRE},
        'note':'Native decompression of the two unavoidable contributing tiles in memory; only authorized one-pixel readbacks enter paired scores. No height, image, reference word, probe-location array, or raw staging artifacts exported.'}
