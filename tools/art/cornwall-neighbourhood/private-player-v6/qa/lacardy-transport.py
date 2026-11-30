# Exact browser-owned optional fallback attestation; never replace any app fetch.
from hashlib import sha256
from http.client import HTTPConnection
from pathlib import Path
from urllib.parse import urlsplit
import gzip,json,re,struct,time,zlib
ROOT=Path(__file__).resolve().parent
PINS_SHA='23943b7a11ae91f2b1d80adbf682421810db379f469d03d41ccda570ebb99d56'
raw_opt=(ROOT/'CORNWALL-OPTIONAL-SOURCE-PINS.json').read_bytes()
if sha256(raw_opt).hexdigest()!=PINS_SHA:raise ValueError('unverified Cornwall source-only optional policy')
opt_source=json.loads(raw_opt)
detail=opt_source['detailIndex']
HEDGES={(q['path'],q['requestedRange']):q for q in opt_source['rows']}
OPTIONAL={(detail['path'],None):(detail['timerMS'],detail['expectedStatus'],detail['byteLength'],None,detail['sha256'])}
OPTIONAL.update({k:(q['exactDefaultTimeoutMs'],q['expectedStatus'],q['spanBytes'],q['HTTP206'],q['compressedSHA'])for k,q in HEDGES.items()})


def digest(b):
 return sha256(b).hexdigest()

def req(v,why):
 if not v: raise ValueError(why)

def optional_wire(key, body):
 # Exact application-owned path/range and two separate checksum layers.
 req(key in OPTIONAL,'foreign optional transport')
 _,_,n,_,sha=OPTIONAL[key]
 req(len(body)==n and digest(body)==sha,'wrong exact optional wire')
 info=HEDGES.get(key)
 if not info:return {}
 raw=gzip.decompress(body)
 crc,l=struct.unpack('<II',body[-8:])
 req(len(raw)==l==info['gzipDecodedBytes']==6*info['count'] and
     f'{crc:08x}'==info['gzipCRC32'] and crc==zlib.crc32(raw) and
     digest(raw)==info['decodedSHA'],'wrong signed gzip content/' + info['tile'])
 return {'tile':info['tile'],'decodedSHA':info['decodedSHA'],'gzipCRC32':info['gzipCRC32']}

def certify_optionals(page, failures, completed, cdp_failed, allow_stock_fallback):
 # A physical finished response in the same browser; timer attribution from
 # the exact original AbortSignal passed into fetch, not an ERR_ABORTED guess.
 for x in failures:
  req((x['path'],x['range']) in OPTIONAL and x['why']=='net::ERR_ABORTED','foreign or body/candidate HTTP failure')
 cut=time.monotonic()+14.
 while any(not any(y[1]>x['tick'] for y in completed.get((x['path'],x['range']),[]))for x in failures):
  if time.monotonic()>=cut:
   req(allow_stock_fallback,'preview optional interruption had no later same-browser natural completion')
   break
  page.wait_for_timeout(160)
 marks=page.evaluate('window.__v4ExternalOptionalAudit?.()') or []
 if len(failures)>12: raise ValueError('excess optional interruptions')
 recovered=[]
 cursor={}
 for x in failures:
  path,rng=x['path'],x['range'];key=(path,rng);ms,status0,n,range0,sha=OPTIONAL[key]
  d=[q for q in cdp_failed if (q['path'],q['range'])==key]
  ix=cursor.get(key,0);cursor[key]=ix+1
  req(len(d)==sum((q['path'],q['range'])==key for q in failures),'not a one-to-one upstream canceled request trace')
  wb=d[ix];start=wb['start']
  req(wb['why']=='net::ERR_ABORTED' and wb['canceled'] and
      # Playwright's routed request clock can start several seconds after
      # the CDP event. Pair terminal callbacks on the same Linux monotonic clock;
      # JS signal creation versus actual CDP request start remains checked below.
      abs(x['tick']/1e9-wb['finish'])<.40,
      'browser request/transport abort disagreement')
  cand=[z for z in marks if (z['path'],z['range'])==(path,rng) and z['signalMS']==ms and
        z.get('abort',None) and z['abort']['name']=='TimeoutError' and
        z['abort']['at']>=z['start']+ms-10 and abs(z['start']-start)<90]
  req(len(cand)==1,'browser failed optional lacks exact source-owned timeout signal')
  good=[r.response() for(r,j)in completed.get((path,rng),[]) if j>x['tick'] and r.timing['startTime']>start]
  r=next((q for q in good if q is not None and q.status==status0),None)
  ex=dict(path=path,range=rng,ms=ms,signal=cand[0],browserCDP=wb)
  if r is None:
   req(allow_stock_fallback,'preview optional timeout not restored naturally')
   ex.update(mode='optional-stock-fallback-not-residency-proof',afterExternalReadNeeded=True)
  else:
   b=r.body()
   req(r.headers.get('content-range')==range0,'optional retry HTTP range not exact')
   extra=optional_wire(key,b)
   ex.update(mode='natural-recovery-before-Begin',status=r.status,sha=sha,bytes=n,laterRequestStart=r.request.timing['startTime'],**extra)
  recovered.append(ex)
 return recovered

def read_remaining_stock_optionals(u, evidence):
 marks=[x for x in evidence if x.get('afterExternalReadNeeded')]
 if not marks:return
 s=urlsplit(u);c=HTTPConnection(s.hostname,s.port,timeout=9)
 try:
  for x in marks:
   path,rng=x['path'],x['range'];_,status,n,rr,sha=OPTIONAL[path,rng]
   c.request('GET','/'+path,headers={} if rng is None else {'Range':rng})
   r=c.getresponse();b=r.read()
   req(r.status==status and r.getheader('Content-Range')==rr,'stock postflight optional body range discrepancy')
   extra=optional_wire((path,rng),b)
   x['afterExternalBody']={'status':status,'range':rr,'bytes':n,'sha':sha,**extra}
 finally:c.close()

def verify_source(A,files):
 for path,k in [('src/sim/hedge-stream.ts','flightOwnerSource'),('src/render/detail.ts','detailOwnerSource'),('src/sim/packed-bytes.ts','packedRangesSource')]:
  req(digest((A/path).read_bytes())==opt_source[k],'optional owner source drift: '+path)
 req(digest(files['world/woodland/hedgerows-v1/index.json'])==opt_source['hedgeAtlasIndex'],'optional hedge atlas drift')
 for (path,asked),r in HEDGES.items():
  req(digest(files[path])==r['packSHA'],'optional original pack drift')
  lo,hi=map(int,re.fullmatch(r'bytes=(\d+)-(\d+)',asked).groups())
  optional_wire((path,asked),files[path][lo:hi+1])
 optional_wire((detail['path'],None),files[detail['path']])
