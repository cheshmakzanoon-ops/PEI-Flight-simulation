#!/usr/bin/env python3
"""Wood Islands same-source terrain replay. Read-only stdout; no scenery change."""
import argparse
import gzip
import hashlib
import json
import math
import struct
from pathlib import Path

import numpy as np
import requests
from osgeo import gdal
from pyproj import Transformer

OGL = 'https://open.canada.ca/en/open-government-licence-canada'
RECORD = 'https://open.canada.ca/data/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b'
ORIGIN = 'https://canelevation-dem.s3.ca-central-1.amazonaws.com/'
SOURCE = {
    '2020': ('hrdem-lidar/PEI-Prince_Edward_Island_2020-1m-dtm.tif',
             '"9e5249deef1137ddcce504d6f4bca1a9-131"', 34973844421),
    'mosaic': ('hrdem-mosaic-1m/10_3-mosaic-1m-dtm.tif',
               '"eb6a8f985dbf26b24d503d1502ce589b-2727"', 731762494131),
}
# Exact predetermined byte range, hash, and purpose; no unlisted read.
RANGES = {
    '2020': [
        (0, 8192, 'cc460f169f0da291f44141df45e2ddda8098bdfa66db86f95895ef992f28fdd5', 'header'),
        (512320, 8, 'e3b611ff6b04ef65470e0686b0f748574eddb839c09ae6e618fd3e46327ac3f9', '63624 offset'),
        (915568, 4, '4f371077f7f9b0b342085d35905418dcc1ed5e716a86c73d8039751b4f58c9d8', '63624 length'),
        (33885694375, 928505, '90389d8277def33d36118189780d519f883e23d97ece6fdb5a4d05e75d1609bf', '63624 LZW'),
    ],
    'mosaic': [
        (0, 16384, '95b22c339c48fde5c107a8a37383cbf3f32ee2e7de96dcd818029e4361532e97', 'header'),
        (3254248, 8, '0b639d8977c891dd6537071917b8e23ed27dcfd214a865ff24ab943fc8f03815', '1m 406286 offset'),
        (9265336, 4, '7c7e47774c3b48357141afd7ef2726e500c26b7a2052f04a575e3b743aee3551', '1m 406286 length'),
        (370984517944, 1100784, '6f05154a4225b8c3c5821e7123884e54a0a0b2400951334f14031def8f892e4e', '1m 406286 LZW'),
        (15278912, 8, '564f558fd89a7cfde75020535204abaf56a3b9f59f615492152e4f20dc501cfb', '32m 397 offset'),
        (15285012, 4, '5b55aa6fef52655b97e10ffbcfae509853e39baf854145f1811b824f938dd2ce', '32m 397 length'),
        (417582142, 1151480, '66b4381b28b48f9be817f8f40d13ee696aa5b056b6edcbd58ba04200e2c84fef', '32m 397 LZW'),
        (15278920, 8, 'f8e9be3c001572977b8c141dc8d2a5638ad3547cdf2378ef10c68f59738dea42', '32m 398 offset'),
        (15285016, 4, '9824445b93d05f5e6895e9745490e9ea2d3eed4884ddb53d634bd3ac1715d668', '32m 398 length'),
        (418733630, 734144, '8a5cd5369ba8a2c26d1e75949480be604cd85d93405eec18fce68579aba1b9be', '32m 398 LZW'),
    ],
}
DTM = 'c190eff6b24e097e789f69ce38dd9210441e3a5891945d5e00787c02fc2bb609'
OVR = '289ece305454a0e1f818c7d26e65eeae0d4c777056abb2cb0e1dfcd950e21aa9'
P21 = 'a0d91d47736aae52d8b59170ae9c6d1485fcf4fb175a93dbffbe040d967365ed'
SOURCE_2020_CROP = [164296, 83983, 48, 48]
SOURCE_MOSAIC_CROP = [425917, 212613, 48, 48]
SOURCE_OVERVIEW_CROP = [13300, 6635, 20, 19]
SAMPLES = [2776, 2693, 7, 7]
NATIVE_CENTRES = [2425917.5, 287339.5, 2425964.5, 287386.5]
LOCATOR = [-62 - 44 / 60 - 46.1 / 3600, 45 + 56 / 60 + 59.5 / 3600]
HORIZONTAL = 'EPSG:3979'
VERTICAL = 'CGVD2013, orthometric metres; EPSG:6647 by product metadata'
MAX_WIRE = 4000000
WATER = -32768

def sha(b):
    return hashlib.sha256(b).hexdigest()

def require(ok, why):
    if not bool(ok):
        raise ValueError(why)

def bounded_source():
    total = sum(n for rows in RANGES.values() for _, n, _, _ in rows)
    require(total == 3939537 and total <= MAX_WIRE, 'request budget')
    data = {}
    with requests.Session() as http:
        for name, rows in RANGES.items():
            suffix, etag, object_bytes = SOURCE[name]
            data[name] = []
            for off, n, stamp, role in rows:
                end = off + n - 1
                require(0 <= off < end < object_bytes, 'range extent')
                with http.get(ORIGIN + suffix, stream=True, allow_redirects=False, timeout=(8, 20),
                              headers={'Range': f'bytes={off}-{end}', 'If-Match': etag,
                                       'Accept-Encoding': 'identity'}) as r:
                    require(r.status_code == 206 and r.headers.get('ETag') == etag and
                            r.headers.get('Content-Length') == str(n) and
                            r.headers.get('Content-Encoding', 'identity') == 'identity' and
                            r.headers.get('Content-Range') == f'bytes {off}-{end}/{object_bytes}',
                            f'{name} {role} transport')
                    b = r.raw.read(n + 1)
                    require(len(b) == n and sha(b) == stamp, f'{name} {role} digest')
                    data[name].append(b)
            require(data[name][0][:8] == b'II+\x00\x08\x00\x00\x00', f'{name} BigTIFF')
            for i in range(1, len(rows), 3):
                off, ln, b = data[name][i:i + 3]
                require(struct.unpack('<Q', off)[0] == rows[i+2][0] and
                        struct.unpack('<I', ln)[0] == len(b), f'{name} tile pointer')
    return data, total

def float_blocks(blocks, left, top, width, height):
    # An in-memory standard TIFF shell for unchanged LZW Float32 tile bytes.
    n = len(blocks)
    require(n in (1, 2), 'tile count')
    t = {256:(4,1,512*n), 257:(4,1,512), 258:(3,1,32), 259:(3,1,5),
         262:(3,1,1), 277:(3,1,1), 284:(3,1,1), 317:(3,1,1),
         322:(3,1,512), 323:(3,1,512), 339:(3,1,3)}
    head = 8 + 2 + 12 * (len(t) + 2) + 4
    at = head + (8 * n if n > 1 else 0)
    offsets = [at]
    for b in blocks[:-1]:
        offsets.append(offsets[-1] + len(b))
    t[324] = (4,n,head if n > 1 else at)
    t[325] = (4,n,head + 4*n if n > 1 else len(blocks[0]))
    table = struct.pack('<' + 'I'*(2*n), *offsets, *map(len, blocks)) if n > 1 else b''
    wire = b'II*\x00\x08\x00\x00\x00' + struct.pack('<H', len(t)) + b''.join(
        struct.pack('<HHII', k, *v) for k,v in sorted(t.items())) + b'\x00'*4
    name = '/vsimem/wood-terrain-read-only.tif'
    require(len(wire) == head, 'TIFF byte width')
    gdal.FileFromMemBuffer(name, wire + table + b''.join(blocks))
    try:
        ds = gdal.Open(name, gdal.GA_ReadOnly)
        require(ds.RasterCount == 1 and ds.GetRasterBand(1).DataType == gdal.GDT_Float32, 'Float32')
        a = ds.ReadAsArray(left, top, width, height)
        ds = None
        require(a.shape == (height, width) and np.isfinite(a).all(), 'decode extent')
        return a.astype('<f4', copy=False)
    finally:
        gdal.Unlink(name)

def loader(repo):
    p = repo / 'public/world'
    a,b = (p / 'terrain.json').read_bytes(), (p / 'cover.json').read_bytes()
    require(sha(a) == '77c9417c6bd4f4286ea4ca86a4625be30f779f33272dd7a8a4af13e001de7e98', 'shipped atlas manifest')
    require(sha(b) == '4834b7598fe4c34fc9a1ac1f3a13229d4fe483a19361b2e90250adbf874c68ab', 'shipped Cover manifest')
    terrain, cover = json.loads(a), json.loads(b)
    hx = gzip.decompress((p / terrain['file']).read_bytes())
    cz = (p / cover['file']).read_bytes()
    require(sha(hx) == terrain['sha256'] and sha(cz) == cover['compressedSha256'], 'shipped bytes')
    return terrain, cover, np.frombuffer(hx, '<i2').reshape(2720,4096), np.frombuffer(
        gzip.decompress(cz), 'u1').reshape(cover['height'],cover['width'],2)

def surface(terrain, cover, a, vv, native):
    mx,mz=76762.59317717304,111161.08375388647
    W,S,E,N=terrain['bounds']
    L,R=(W+63.2)*mx,(E+63.2)*mx
    T,B=(46.5-N)*mz,(46.5-S)*mz
    w,d=(R-L)/32,(B-T)/22
    x0,z0=L+21*w,T+21*d
    kx=(np.arange(113)*(w/112)-w/2).astype('<f4')
    kz=(np.arange(113)*(d/112)-d/2).astype('<f4')
    X,Z=np.meshgrid(kx.astype(float)+x0+w/2,kz.astype(float)+z0+d/2)
    u=np.clip((X-L)/(R-L)*4096-.5,0,4095)
    v=np.clip((Z-T)/(B-T)*2720-.5,0,2719)
    i,j=np.floor(u).astype(int),np.floor(v).astype(int)
    fu,fv=u-i,v-j
    val,wt=np.zeros_like(X),np.zeros_like(X)
    for dy in (0,1):
        for dx in (0,1):
            z=a[np.minimum(j+dy,2719),np.minimum(i+dx,4095)]
            g=(fu if dx else 1-fu)*(fv if dy else 1-fv)
            val+=np.where(z!=WATER,z*g,0);wt+=np.where(z!=WATER,g,0)
    Y=(np.maximum(0,np.divide(val,wt,out=np.zeros_like(val),where=wt>0))+.12).astype('<f4')
    G=np.empty((113,113,3),'<f4')
    G[:,:,0]=kx[None,:];G[:,:,1]=Y;G[:,:,2]=kz[:,None]
    require(sha(G.tobytes())==P21,'exact stock CPU P, no fallback')
    x,z=kx+np.float32(x0+w/2),kz+np.float32(z0+d/2)
    # Padded World box, fixed prospectively, larger than the projected whole native-centre hull.
    west,south,east,north=Transformer.from_crs(3979,4326,always_xy=True).transform_bounds(
        *NATIVE_CENTRES,densify_pts=21)
    box=[(west+63.2)*mx-.25,(46.5-north)*mz-.25,(east+63.2)*mx+.25,(46.5-south)*mz+.25]
    a0,a1=np.searchsorted(x.astype(float),[box[0],box[2]],side='right')-1
    b0,b1=np.searchsorted(z.astype(float),[box[1],box[3]],side='right')-1
    require((a0,b0,a1,b1)==(79,90,80,91),'native local source projection')
    yr=Y[b0:b1+2,a0:a1+2]
    u0,u1=[(box[k]-L)/(R-L)*cover['width']-.5 for k in [0,2]]
    v0,v1=[(box[k]-T)/(B-T)*cover['height']-.5 for k in [1,3]]
    def cuts(a,b):
        return [a,*range(math.floor(a)+1,math.ceil(b)),b]
    def coast(u,v):
        i,j=math.floor(u),math.floor(v)
        s,t=u-i,v-j
        return 2*((vv[j,i,1]*(1-s)+vv[j,i+1,1]*s)*(1-t)+
                  (vv[j+1,i,1]*(1-s)+vv[j+1,i+1,1]*s)*t-128)
    cv=[coast(u,v)for v in cuts(v0,v1)for u in cuts(u0,u1)]
    cats=np.unique(vv[math.floor(v0+.5):math.floor(v1+.5)+1,
                      math.floor(u0+.5):math.floor(u1+.5)+1,0]).tolist()
    lo,hi=float(np.min(native)),float(np.max(yr))
    reserve=.01
    residual=lo-hi-reserve
    require(min(cv)>20 and cats==[30] and residual>.20,'scope changed')
    return {'nativeCentreHull':NATIVE_CENTRES,'paddedWorldMetresXZ':box,
            'stockCpuPositionSHA256':P21,'intersectingStockCells':[79,90,80,91],
            'stockCoverDistanceM':[min(cv),max(cv)],'nearestOriginalCoverClasses':cats,
            'minimumNativeDTMM':lo,'maximumStockVisualM':hi,
            'nativeMinusStockMAtLeast':lo-hi,'additionalVisualReserveM':reserve,
            'residualLowerAfterReserveM':residual,
            'closedMeasuredJoin':'HOLD: no stock visual tie within 0.20 m anywhere in the known native centre hull'}

def bilinear(a,u,v):
    i,j=math.floor(u),math.floor(v)
    s,t=u-i,v-j
    return float((a[j,i]*(1-s)+a[j,i+1]*s)*(1-t)+(a[j+1,i]*(1-s)+a[j+1,i+1]*s)*t)

def grade():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('checkout',type=Path)
    p.add_argument('--fetch-exact-ranges',action='store_true',
                   help='read only 14 known authenticated public HTTP byte ranges and emit stdout')
    q=p.parse_args()
    require(q.fetch_exact_ranges,'Explicit --fetch-exact-ranges required; no requests made.')
    terrain,cover,atlas,c=loader(q.checkout)
    require(terrain['verticalDatum']=='CGVD2013' and terrain['unit']=='metre','orthometric stock axes')
    gdal.UseExceptions()
    gdal.SetCacheMax(6*1024*1024)
    data,body=bounded_source()
    primary=float_blocks([data['2020'][3]],456,15,48,48)
    mosaic=float_blocks([data['mosaic'][3]],445,133,48,48)
    ovr=float_blocks([data['mosaic'][6],data['mosaic'][9]],500,491,20,19)
    require(sha(primary.tobytes())==sha(mosaic.tobytes())==DTM and np.array_equal(primary,mosaic) and
            (mosaic>-30000).all() and sha(ovr.tobytes())==OVR,'native named crop')
    loc=Transformer.from_crs(4326,3979,always_xy=True).transform(*LOCATOR)
    native_at=bilinear(mosaic,loc[0]-2425917.5,287386.5-loc[1])
    overview_at=bilinear(ovr,(loc[0]-2425600)/32-.5,(287680-loc[1])/32-.5)
    mem=gdal.GetDriverByName('MEM').Create('',20,19,1,gdal.GDT_Float32)
    mem.SetGeoTransform((2425600,32,0,287680,0,-32));mem.SetProjection(HORIZONTAL)
    mem.GetRasterBand(1).SetNoDataValue(-32767);mem.GetRasterBand(1).WriteArray(ovr)
    W,S,E,N=terrain['bounds'];w,h=(E-W)/4096,(N-S)/2720
    old=atlas[2693:2700,2776:2783];check=old!=WATER
    o=gdal.Warp('',mem,format='MEM',outputBounds=[
        W+2776*w,N-2700*h,W+2783*w,N-2693*h],width=7,height=7,dstSRS='EPSG:4326',
        errorThreshold=0,overviewLevel='NONE',resampleAlg='bilinear',
        dstNodata=WATER,outputType=gdal.GDT_Float32).ReadAsArray()
    matches=int(np.count_nonzero(np.rint(o[check])==old[check]))
    i0=(LOCATOR[0]-W)/w-.5-2776;j0=(N-LOCATOR[1])/h-.5-2693
    report={'scope':'Read-only numerical stock comparison, no approved grade, contact, building pose, wet change, or rebuild.',
            'publisher':'Natural Resources Canada CanElevation; PEI 2020 acquisition-project DTM and same-source historical HRDEM Mosaic',
            'record':RECORD,'licence':OGL,'horizontal':HORIZONTAL,'vertical':VERTICAL,
            'requests':sum(map(len,RANGES.values())),'responseBodyBytes':body,
            'sources':{k:{'URL':ORIGIN+SOURCE[k][0],'ETag':SOURCE[k][1],'originalBytes':SOURCE[k][2],
                'ranges':[{'offset':a,'length':n,'sha256':s,'role':p}for a,n,s,p in ranges]}
                for k,ranges in RANGES.items()},
            'nativeWindows':{'PEI2020':SOURCE_2020_CROP,'mosaic':SOURCE_MOSAIC_CROP,
                   'sameBaseFloat32SHA256':DTM,'sampleCount':int(mosaic.size),
                   'mosaic32m':SOURCE_OVERVIEW_CROP,'overviewFloat32SHA256':OVR},
            'locator':{'publicLonLat':LOCATOR,'EPSG3979':loc,'nativeUnliftedM':native_at,
                       'overviewUnliftedM':overview_at,'local47mBilinearBeforeRoundM':bilinear(o,i0,j0),
                       'legacyCurrentContactIncluding012MLiftM':bilinear(old,i0,j0)+.12,
                       'stockContactTapsM':old[3:5,3:5].tolist(),'localWarpFloatTapsM':o[3:5,3:5].tolist()},
            'oldAtlas':{'offsetSize':SAMPLES,'fourCornerRelevantStockRowsInt16LE':old.tolist(),
                        'gdal':gdal.VersionInfo(),'matchAfterRound':matches,'knownStockLand':int(check.sum()),
                        'maximumInt16DifferenceM':int(np.max(abs(np.rint(o[check])-old[check]))),
                        'limit':'Local GDAL warp, not reproduction of legacy chunk transform, land-mask build or whole-atlas bytes.'},
            'dryBound':surface(terrain,cover,atlas,c,mosaic)}
    print(json.dumps(report,indent=2,allow_nan=False))

if __name__=='__main__':
    grade()
