#!/usr/bin/env python3
"""Independent exact-download V5 acceptance. Runs only with separately matched approval."""
from argparse import ArgumentParser
from contextlib import contextmanager
from hashlib import sha256
from http.client import HTTPConnection
from io import BytesIO
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zipfile import ZipFile
import gzip, json, math, re, select, struct, subprocess, sys, time, zlib

ROOT = Path(__file__).resolve().parent
BASE = '18619ff8b4b51b9c821408604c5c49c3b355060323f00b528bcb563c6168c105'
WIRE = 'd715f8aada1b4d59e2ae90f36dd32ee0fc7c5ba13771f02f93d9b7933d9ecfa2'
QPACK = 'world/buildings/tiles.pack'
QRANGE = 'bytes=544167-567821'
PINS_SHA='23943b7a11ae91f2b1d80adbf682421810db379f469d03d41ccda570ebb99d56'
HOLD_SHA='d649d2a7cb2124e40c5174cde8b8864d2c2de85f4907653f06680f54b97a25e2'
raw_opt=(ROOT/'CORNWALL-OPTIONAL-SOURCE-PINS.json').read_bytes()
if sha256(raw_opt).hexdigest()!=PINS_SHA:raise ValueError('unverified Cornwall source-only optional policy')
opt_source=json.loads(raw_opt)
detail=opt_source['detailIndex']
HEDGES={(q['path'],q['requestedRange']):q for q in opt_source['rows']}
OPTIONAL={(detail['path'],None):(detail['timerMS'],detail['expectedStatus'],detail['byteLength'],None,detail['sha256'])}
OPTIONAL.update({k:(q['exactDefaultTimeoutMs'],q['expectedStatus'],q['spanBytes'],q['HTTP206'],q['compressedSHA'])for k,q in HEDGES.items()})


F = ('cornwallFitWitness','cornwallStockWitness','readCornwallNative','cornRoofPeerBegin','cornRoofPeerEnd',
     'kensingtonLookoutState','islandAirKensingtonPilot','islandAirDiagnostics')
QUERY = 'departure=cornwall-roof-low&cornwallRoof={}&sceneryObserver'
DENY = ('CORNWALL-ROOF-INDEPENDENT-GO','CORNWALL-STOCK-SEALED','cornwallRoof404Finish',
        'cornwallFitWitness','cornwallStockWitness','readCornwallNative','cornRoofPeerBegin','cornRoofPeerEnd',
        '__externalCornwallV5Native','__v4ExternalOptionalAudit')
ORIGIN_LAT, ORIGIN_LON = 46.5, -63.2
RAD=math.pi/180
sc=1-6.69437999014e-3 * math.sin(ORIGIN_LAT*RAD)**2
OX=(-63.210003053572606-ORIGIN_LON)*6378137*RAD*math.cos(ORIGIN_LAT*RAD)/math.sqrt(sc)
OZ=(ORIGIN_LAT-46.2397464876677)*6378137*(1-6.69437999014e-3)*RAD/sc**1.5
FX,FZ=math.sin(248.97391439894218*RAD),-math.cos(248.97391439894218*RAD)
# Exact unchanged source: flightConditions(..., east +1.9, north -.35);
# world positive Z is south, therefore +.35. Neutral flight CPU-forecast
# speeds ~52m/s; signed reserve [45,60] spans every prelocked schedule.
WX,WZ=1.9,.35
W_FWD=WX*FX+WZ*FZ
W_CROSS=-WX*FZ+WZ*FX
W_RATIO=sorted(W_CROSS/(v+W_FWD) for v in (45.,60.))

def digest(b):
 return sha256(b).hexdigest()

def file_sha(f):
 with f.open('rb') as a:return __import__('hashlib').file_digest(a,'sha256').hexdigest()

def req(v,why):
 if not v: raise ValueError(why)

def json_bytes(x):
 return json.dumps(x,sort_keys=True).encode()

def unique_files(z):
 n=z.namelist()
 req(len(n)==len(set(n)),'duplicate ZIP path')
 for p in n:
  q=PurePosixPath(p)
  req(bool(p) and not q.is_absolute() and not any(s in ('..','.','') for s in p.split('/')) and '\\' not in p,
      'foreign ZIP member '+p)
  req((z.getinfo(p).external_attr>>16)&0o170000 not in (0o120000,0o060000,0o020000),'ZIP non-file '+p)
 return set(n)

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

def prior_cases(path, pin, browser):
 req(path is not None and file_sha(path)==HOLD_SHA,'required exact 1280 partial predecessor absent')
 s=json.loads(path.read_bytes()); prior=s.get('approval',{})
 req(all(prior.get(k)==pin[k]for k in ('archive','closure','original','roofChunkSHA','qRange','qSHA','qFullLength')) and prior['viewport']==[1280,720,1] and prior['browser']==browser,

     'predecessor package/raster differs')
 req(prior['runner']=='5a1bf40ecb19720c78532b2cee764984846583a3af57a86ea5f56f4fbdb126f9' and
     prior['probe']=='0da5fa231f0530fc205f1bcf62f45b33feedaafc3b67f2d763f6676a8c892caf',
     'predecessor verifier differs')
 req(not s['pass'] and s['failure']=='foreign or body/candidate HTTP failure' and
     [c['choice']for c in s['cases']]==['preview','ordinary','launcher-original'],
     'predecessor scope/hold differs')
 for row in s['cases'][:2]:
  req(row['pass'] and row['pageErrors']==row['requestFailures']==[] and row['roofRequests']==1,
      'earlier signed complete first cases missing')
  req(row['actualQ']=={'status':206,'range':f"bytes 544167-567821/{pin['qFullLength']}",'sha':WIRE} and
      row['check']==summarize(row['native'],row['choice']),'predecessor native/transport parity missing')
 x=s['cases'][2]
 req(not x['native']['events'] and not x['native']['frames'] and not x.get('pass') and
     len(x['requestFailures'])==3 and {(v['path'],v['range']) for v in x['requestFailures']}==set(OPTIONAL) and
     all(v['why']=='net::ERR_ABORTED'for v in x['requestFailures']),'predecessor real endpoint is not the expected before-Start technical hold')
 return {'receiptSHA256':HOLD_SHA,'passes':['preview','ordinary'],'heldChoice':'launcher-original'}

def asset_check(update,original,archive,closure):
 req(file_sha(update)==archive and file_sha(original)==BASE,'wrong physical V5 download or original')
 with ZipFile(update) as u,ZipFile(original) as base:
  req(unique_files(u)=={'START-HERE.txt','assets-v5.zip','play-v5.py'},'wrong outer package')
  bset=unique_files(base)
  payload={k:u.read(k) for k in u.namelist()};compile(payload['play-v5.py'],'play-v5.py','exec')
  with ZipFile(BytesIO(payload['assets-v5.zip'])) as v:
   changed=unique_files(v);a=json.loads(v.read('ASSETS.json'))
   req(isinstance(a,dict) and len(a)==369 and len(changed)==55 and digest(json_bytes(a))==closure,'wrong served closure/membership')
   req(changed-{'ASSETS.json'}<=set('sim/'+k for k in a),'unexpected changed asset')
   chunks=[];qdata=None
   for k,sha in a.items():
    name='sim/'+k
    req('/'.join(PurePosixPath(k).parts)==k and not k.startswith('/') and '..' not in k.split('/') and
        not re.search(r'(^|/)(?:src|tools|node_modules|receipts|authorized-[^/]+|audit|review)(?:/|$)|\.(?:ts|tsx|map|md|py)(?:$|\.)',k,re.I),
        'unexpected served runtime member '+k)
    req(name in changed or name in bset,'missing physical asset '+k)
    req('.rgba' not in k or (name not in changed and name in bset),'new raw RGBA member '+k)
    data=(v if name in changed else base).read(name);req(digest(data)==sha,'wrong physical asset '+k)
    req(not any(s.encode() in data for s in DENY),'review or authority leaked in '+k)
    if k.endswith('.js'):
     req(b'sourceMappingURL=' not in data,'source map in '+k)
     if b'cwRoofMark'in data and b'cwRoofGain'in data:chunks.append(k)
    if k=='world/woodland/hedgerows-v1/index.json':
     req(digest(data)==opt_source['hedgeAtlasIndex'],'wrong physical signed hedgerow index')
     hedges=json.loads(data)
     for item in HEDGES.values():
      part=int(item['path'][-7:-5]); match=[u for u in hedges['tiles']if u['id']==item['tile']]
      rng=re.fullmatch(r'bytes=(\d+)-(\d+)',item['requestedRange'])
      req(len(match)==1 and match[0]['pack']==part and match[0]['offset']==int(rng[1]) and
          match[0]['sha256']==item['decodedSHA'] and match[0]['count']==item['count'] and
          match[0]['bytes']==item['spanBytes'] and hedges['packs'][part]['sha256']==item['packSHA'],'wrong enrolled optional index participant')
    for (path,rng),_ in OPTIONAL.items():
     if k!=path:continue
     key=(path,rng)
     if rng is None:body=data
     else:
      u=re.fullmatch(r'bytes=(\d+)-(\d+)',rng);lo,hi=map(int,u.groups())
      req(digest(data)==HEDGES[key]['packSHA'],'wrong original optional pack closure')
      body=data[lo:hi+1]
     optional_wire(key,body)
    if k==QPACK:qdata=data[544167:567822];npack=len(data)
   req(qdata is not None and len(qdata)==23655 and digest(qdata)==WIRE,'wrong package original Q range')
   req(len(chunks)==1,'ambiguous/private roof bundle has wrong membership '+str(chunks))
 return payload, {'served':len(a),'changed':len(changed)-1,'closure':closure,'archive':archive,'original':BASE,
                  'qRange':QRANGE,'qSHA':WIRE,'qFullLength':npack,'roofChunk':chunks[0],'roofChunkSHA':a[chunks[0]]}

@contextmanager
def launcher(payload, original, stock=False):
 with TemporaryDirectory(prefix='pei-v5-exact-extract-') as work:
  p=Path(work)
  for k,b in payload.items():(p/k).write_bytes(b)
  cmd=[sys.executable,str(p/'play-v5.py'),str(original.resolve()),'--no-browser']
  if stock:cmd+=['--original-building']
  proc=subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
  try:
   req(bool(select.select([proc.stdout],[],[],30)[0]),'packaged launcher did not print local URL')
   u=proc.stdout.readline().strip();parts=urlsplit(u)
   req(parts.scheme=='http' and parts.netloc==f'127.0.0.1:{parts.port}' and parts.port and parts.path=='/' and
       parts.query==QUERY.format(0 if stock else 1) and not parts.fragment,'wrong real launcher URL '+u)
   yield u,proc
  finally:
   if proc.poll() is None:proc.terminate()
   try:proc.communicate(timeout=7)
   except subprocess.TimeoutExpired:proc.kill();proc.communicate()

def http_preflight(u,pin):
 s=urlsplit(u);c=HTTPConnection(s.hostname,s.port,timeout=9)
 try:
  c.request('GET','/'+QPACK,headers={'Range':'bytes=999999999-999999999'})
  r=c.getresponse();req(r.status==416 and r.read()==b'','malformed invalid Range lane')
  c.request('GET','/'+QPACK,headers={'Range':QRANGE})
  r=c.getresponse()
  req(r.status==206 and r.getheader('Content-Range')==f"bytes 544167-567821/{pin['qFullLength']}" and
      digest(r.read())==WIRE,'packaged actual q response not source exact')
 finally:c.close()

def measured_track(d):
 x,_,z=d['eye']; dx,dz=x-OX,z-OZ
 return dx*FX+dz*FZ+16.8,-dx*FZ+dz*FX

def camera_track(d):
 # Analytic forward eye along the stock neutral route, not game telemetry.
 # Forward Scenery view trails the aircraft by 16.8m, plus normal damping.
 V=d['V']
 ux,uz=-V[2],-V[10]; shoulder=math.hypot(ux,uz)
 if shoulder<=0:return None
 if abs(V[6]-25.2/math.hypot(39.6,25.2))>.025 or (ux*FX+uz*FZ)/shoulder<.9999:return None
 along,lateral=measured_track(d)
 # Neutral ground-relative velocity includes the fixed stock wind.
 # Eye damping blends XZ by the same weights, so any physically admissible
 # weighted stock path remains in the same cone. This is not exact game d.
 if along<-.08 or not W_RATIO[0]*along-.08<=lateral<=W_RATIO[1]*along+.08:return None
 return along

def summarize(full,choice):
 req(not full['error'] and not full['overrun'] and not full['leaks'],'external native error/overrun or leaked QA API: '+str(full.get('error')))
 ev=full['events']; expected=['cornwall-roof-begin' if choice=='preview' else 'start']+['KeyV']*(4 if choice=='preview' else 3)
 req([x['id']for x in ev]==expected and all(x['trusted'] and not x['repeat']for x in ev),'untrusted/missing/duplicated UI event')
 req(ev[0]['dispatch'] and ev[0]['ready'] and all(not x['dispatch']for x in ev[1:]),'physical event used before proper UI readiness/mode')
 fs=full['frames']
 req(fs and all(len(x['draw'])==1 and x['draw'][0]['exact']for x in fs),'not exact one real signed q draw per sampled frame')
 f=[(v,v['draw'][0])for v in fs]; true=f[0][1]
 req(all(r['M']==true['M'] and abs(r['log']-2./math.log2(350001.))<5e-7 for s,r in f),'wrong native q position or log depth')
 req(sum(s['dispatch']and s['eventN']==0 and d['gain'] is None for s,d in f)>=3,'no actual original Dispatch witness')
 req(not any(d['gain']==1 and (s['dispatch']or s['eventN']!=1 or s['seq']<=ev[0]['seq'])for s,d in f),'painted before opt-in or after leaving')
 rows=[(s,d)for s,d in f if not s['dispatch']]
 pos=[(s,d)for s,d in rows if d['gain']==1]
 def old_after(n,v,n0=8,range_bound=False):
  q=[(s,d)for s,d in rows if s['eventN']==n and d['gain'] is None and s['view']==v]
  pts=[(s,d,camera_track(d))for s,d in q]
  if range_bound:
   pts=[(s,d,a)for s,d,a in pts if a is not None and 170<=a<=325]
  req(len(pts)>=n0 and len({tuple(d['V'])for s,d,a in pts})>=n0,'lost advancing stock witness '+v)
  return {'frames':len(pts),'seq':[pts[0][0]['seq'],pts[-1][0]['seq']],
   'sceneryCameraAlongM':[pts[0][2],pts[-1][2]] if range_bound else None,
   'sceneryCameraLateralM':[measured_track(pts[k][1])[1]for k in (0,-1)] if range_bound else None}
 if choice!='preview':
  req(not pos and all(d['gain'] is None for s,d in rows),'candidate submitted after an explicit stock choice')
  return {'authorFrames':0,'nativeOldChase':old_after(1,'Chase',4),'nativeOldInRangeScenery':old_after(4,'Scenery',8,True)}
 req(len(pos)>=6 and all(s['eventN']==1 and s['view']=='Scenery'for s,d in pos),'missing six real gain-1 Scenery frames')
 stock_pre=[(s,d,camera_track(d))for s,d in rows if s['eventN']==1 and d['gain'] is None and s['view']=='Scenery' and s['seq']<pos[0][0]['seq']]
 req(len(stock_pre)>=3 and any(a is not None and 10<a<130 for s,d,a in stock_pre),'no advancing original before physical paint window')
 tracks=[camera_track(d)for _,d in pos]
 req(all(x is not None and 135<=x<=372 for x in tracks) and all(b>a for a,b in zip(tracks,tracks[1:])) and tracks[-1]-tracks[0]>2.,
  'matched actual positive native eye did not advance along Scenery route')
 req(len({tuple(d['V'])for _,d in pos})==len(pos),'frozen or repeated actual P/V receipt')
 p0=pos[0][1]; r0=stock_pre[-1][1]
 req(p0['program']!=r0['program'] and p0['vao']!=r0['vao'] and set(p0['lanes'])==set(r0['lanes'])|{'cwRoofMark'},'candidate is not the proven one alternate program & buffer binding')
 req(all((d['program'],d['vao'],d['P'])==(p0['program'],p0['vao'],p0['P']) and d['lanes']==p0['lanes']for _,d in pos),'candidate renderer drift')
 req(all(d['gain'] is None for s,d in rows if s['eventN']>=2),'alternative q submitted after real V')
 first,last=(pos[k][1]for k in (0,-1))
 return {'positiveMovingFrames':len(pos),'beforeEarlyScopeOldSceneryFrames':len(stock_pre),
  'authorSceneryAlongM':[tracks[0],tracks[-1]],
  'authorSceneryLateralM':[measured_track(d)[1]for d in (first,last)],
  'authorActualEyeDisplacementM':math.dist(first['eye'],last['eye']),
  'nativeOldAfterV':old_after(2,'Chase'),
  'nativeOldAtSameSceneryBeforeRangeExit':old_after(5,'Scenery',8,True)}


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

def run_case(browser, u, choice, w, h, pin, report):
 cfg={'w':w,'h':h,'forbidden':F}
 ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,service_workers='block')
 snippet=(ROOT/'v5-cornwall-gl-observer.js').read_text().strip()
 ctx.add_init_script(f'({snippet})({json.dumps(cfg)});'+(ROOT/'optional-transport-watch.js').read_text())
 parts=urlsplit(u);base=f'http://{parts.netloc}/'
 blob=r'blob:'+re.escape(base)+r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$'
 ctx.route(re.compile(r'^(?!(?:'+re.escape(base)+r'|'+blob+r')).+'),lambda route:route.abort())
 page=ctx.new_page();errors=[];network=[];failures=[];candidate=[];completed={};upstream={};cdp_failed=[]
 cdp=ctx.new_cdp_session(page)
 cdp.send('Network.enable')
 def began(e):
  rq=e['request'];parts=urlsplit(rq['url']);path=parts.path.lstrip('/')
  asked=next((v for k,v in rq['headers'].items()if k.lower()=='range'),None)
  if parts.netloc==urlsplit(base).netloc and not parts.query and (path,asked) in OPTIONAL:
   upstream[e['requestId']]={'path':path,'range':asked,'start':e['wallTime']*1000,'stamp':e['timestamp']}
 def failed_cdp(e):
  q=upstream.get(e['requestId'])
  if q is not None:cdp_failed.append(dict(q,why=e['errorText'],canceled=e.get('canceled') is True,finish=e['timestamp']))
 cdp.on('Network.requestWillBeSent',began)
 cdp.on('Network.loadingFailed',failed_cdp)
 def bad(path,asked,kind,r):
  failures.append({'path':path,'range':asked,'why':kind,'tick':time.monotonic_ns(),'requestStart':r.timing['startTime']})
 def finished(r):
  key=(urlsplit(r.url).path.lstrip('/'),r.headers.get('range'))
  if key in OPTIONAL:completed.setdefault(key,[]).append((r,time.monotonic_ns()))
 page.on('requestfinished',finished)
 def inspect_response(res):
  req0=res.request;path=urlsplit(res.url).path.lstrip('/')
  asked=req0.headers.get('range')
  if path==QPACK and asked==QRANGE: network.append((res,req0))
  if res.status>=400: bad(path,asked,'HTTP '+str(res.status),req0)
  if path==pin['roofChunk']:candidate.append(res)
 page.on('response',inspect_response)
 page.on('requestfailed',lambda r:bad(urlsplit(r.url).path.lstrip('/'),r.headers.get('range'),r.failure,r))
 page.on('pageerror',lambda e:errors.append(str(e)))
 snap='window.__externalCornwallV5Native'
 report.update(choice=choice,query=parts.query,pageErrors=errors,requestFailures=failures)
 try:
  req(page.goto(u,wait_until='domcontentloaded').status==200,'initial app not loaded')
  armed=choice!='launcher-original'
  wanted='#cornwall-roof-begin' if choice=='preview' else '#start'
  begin=page.locator('#dispatch '+wanted)
  if armed:
   pv=page.locator('#dispatch #cornwall-roof-begin')
   pv.wait_for(state='visible',timeout=85000)
   req(pv.is_enabled() and pv.inner_text().strip()=='Begin with Cornwall roof detail · Scenery view','wrong actual explicit control')
  else:
   begin.wait_for(state='visible',timeout=85000)
   req(page.locator('#cornwall-roof-begin').count()==0,'launcher stock exposed V5 preview affordance')
  report['knownRecoveryBeforeBegin']=certify_optionals(page,failures,completed,cdp_failed,choice!='preview')
  held_failure_count=len(failures)
  begin.evaluate("el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
  hit=page.wait_for_function("""({sel,armed})=>{
   const b=document.querySelector('#dispatch '+sel),p=document.querySelector('#dispatch #cornwall-roof-begin'),
     st=window.__externalCornwallV5Native?.();
   if(!st||st.error||st.leaks.length||st.exact[0]<3||st.observed[2]||!st.dispatch||
      (armed&&(!p||p.hidden||p.disabled||!p.getClientRects().length))||!b||b.disabled||!b.getClientRects().length)return;
   const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   return b.contains(document.elementFromPoint(x,y))?{x,y,proof:st}:undefined;
   }""",arg={'sel':wanted,'armed':armed},timeout=35000).json_value()
  req(not errors and len(failures)==held_failure_count,'unresolved failure before physical Begin')
  report['beginTarget']=hit;page.mouse.click(hit['x'],hit['y'],delay=24)
  page.locator('#dispatch').wait_for(state='hidden',timeout=20000)
  def current(phase):
   page.wait_for_function("(v)=>document.querySelector('#view')?.textContent.includes(v)",arg=phase,timeout=14000)
  def old_wait_epoch(event,view,min0):
   page.wait_for_function('''(a)=>{
    const q=window.__externalCornwallV5Native(0,true);
    if(q.error)throw Error(q.error);
    return q.frames.filter(f=>!f.dispatch && f.eventN===a.event && f.view===a.view && f.draw.length===1 &&
       f.draw[0].exact && f.draw[0].gain===null).length>=a.min0;
   }''',arg={'event':event,'view':view,'min0':min0},timeout=42000)
  if choice=='preview':
   current('Scenery')
   page.wait_for_function("window.__externalCornwallV5Native().exact[2]>=6",timeout=80000)
   page.keyboard.press('v')
   old_wait_epoch(2,'Chase',8)
  else:
   current('Chase')
   old_wait_epoch(1,'Chase',5)
  for phase in ('Cockpit','Wide chase','Scenery'):
   page.keyboard.press('v');current(phase)
  post_event=5 if choice=='preview' else 4
  # Capture from the physically witnessed V event, not from a later
  # asynchronous runner snapshot; all unrelated view samples are excluded.
  page.wait_for_function('''(a)=>{
    const q=window.__externalCornwallV5Native(0,true);
    if(q.error)throw Error(q.error);
    return q.frames.filter(f=>!f.dispatch && f.eventN===a.event && f.view==='Scenery' && f.draw.length===1 && f.draw.some(d=>{
      if(!d.exact || d.gain!==null)return false;
      const e=d.eye;const along=(e[0]-a.ox)*a.fx+(e[2]-a.oz)*a.fz+16.8;
      const lateral=-(e[0]-a.ox)*a.fz+(e[2]-a.oz)*a.fx;
      return along>=170&&along<=325 && lateral>=a.lo*along-.08&&lateral<=a.hi*along+.08;})).length>=8;
   }''',arg={'event':post_event,'ox':OX,'oz':OZ,'fx':FX,'fz':FZ,'lo':W_RATIO[0],'hi':W_RATIO[1]},timeout=85000)
  full=page.evaluate(snap+'(0,true)');report['native']=full
  report['check']=summarize(full,choice)
  req(not errors and len(failures)==held_failure_count,'new or unresolved transport/page failure after Begin')
  req(bool(network),'fresh browser did not demand exact native q Range')
  res,_=network[0];got=res.body()
  req(res.status==206 and res.headers.get('content-range')==f"bytes 544167-567821/{pin['qFullLength']}" and
      len(got)==23655 and digest(got)==WIRE,'browser q Range body differs from archive')
  report['actualQ']={'status':res.status,'range':res.headers['content-range'],'sha':digest(got)}
  if armed:
   req(len(candidate)==1 and candidate[0].status==200 and digest(candidate[0].body())==pin['roofChunkSHA'],
       'live authored module fails exact package provenance')
  else:req(not candidate and not any(x['path']==pin['roofChunk']for x in failures),'launcher-stock loaded the private roof module')
  read_remaining_stock_optionals(u,report['knownRecoveryBeforeBegin'])
  req(not errors and len(failures)==held_failure_count,'new error during final transport attestation')
  report['roofRequests']=len(candidate);report['pass']=True
 except Exception:
  report['native']=page.evaluate(f'{snap}?.(0,true)??null')
  report['observedOptionalSignals']=page.evaluate('window.__v4ExternalOptionalAudit?.()??null')
  report['optionalCompletions']={str(k):[dict(when=j,started=r.timing['startTime'])for r,j in v]for k,v in completed.items()}
  report['upstreamOptionalFailures']=cdp_failed
  raise
 finally:ctx.close()

def cli():
 a=ArgumentParser();a.add_argument('update',type=Path);a.add_argument('original',type=Path);a.add_argument('chrome',type=Path)
 a.add_argument('--raster',choices=['1280x720'],required=True)
 a.add_argument('--archive-sha',required=True);a.add_argument('--assets-sha',required=True)
 a.add_argument('--case',choices=['launcher-original'],required=True)
 a.add_argument('--predecessor',type=Path,required=True)
 a.add_argument('--dry',action='store_true');a.add_argument('--out',type=Path);a.add_argument('--approval',type=Path)
 q=a.parse_args()
 payload,pin=asset_check(q.update,q.original,q.archive_sha,q.assets_sha)
 w,h=map(int,q.raster.split('x'))
 browser=file_sha(q.chrome)
 prior=prior_cases(q.predecessor,pin,browser)
 identity=dict(pin,viewport=[w,h,1],case=q.case,prior=prior,optionalSource=PINS_SHA,runner=file_sha(Path(__file__)),
               probe=file_sha(ROOT/'v5-cornwall-gl-observer.js'),optionalWatch=file_sha(ROOT/'optional-transport-watch.js'),browser=browser)
 if q.dry:print(json.dumps(identity,indent=2));return
 req(q.out is not None and q.approval is not None and json.loads(q.approval.read_bytes())==identity,'exact one-shot approval absent')
 q.out.mkdir()
 obj={'approval':identity,'scopes':['actual extracted local package; no diagnostics','exact Cornwall /404 stock cap only; no Kensington legacy or general hardware test','positive requires natural signed optional recovery pre-Begin; stock-only timed optional fallback is not native optional residency'],
      'pass':False,'cases':[]}
 def save():
  nextfile=q.out/'receipt.next'
  nextfile.write_text(json.dumps(obj,indent=2,allow_nan=False)+'\n');nextfile.replace(q.out/'receipt.json')
 save()
 try:
  from playwright.sync_api import sync_playwright
  with sync_playwright() as p,p.chromium.launch(executable_path=str(q.chrome),
       args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
             '--disable-background-networking','--no-proxy-server']) as b:
   with launcher(payload,q.original,True) as (stock,_):
    http_preflight(stock,pin)
    t={};obj['cases'].append(t);run_case(b,stock,'launcher-original',w,h,pin,t);save()
  req([v['choice']for v in obj['cases']]==['launcher-original'],'entered wrong case population')
  obj['pass']=True
 except Exception as e:
  obj['failure']=str(e);raise
 finally:save()
 print(json.dumps({'complete':True,'receipt':file_sha(q.out/'receipt.json')}))

if __name__=='__main__':cli()
