#!/usr/bin/env python3
"""Independent exact-download V4 acceptance. Runs only with separately matched approval."""
from argparse import ArgumentParser
from contextlib import contextmanager
from hashlib import sha256
from http.client import HTTPConnection
from io import BytesIO
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zipfile import ZipFile
import json, math, re, select, subprocess, sys, time

ROOT = Path(__file__).resolve().parent
BASE = '18619ff8b4b51b9c821408604c5c49c3b355060323f00b528bcb563c6168c105'
WIRE = 'f85f4770827eb4dafbef690ce3b4bb6d47d59418676a09d6188f45bd4d187daa'
QPACK = 'world/buildings/tiles.pack'
QRANGE = 'bytes=1025140-1047065'
OPTIONAL={
  ('world/detail/index.json', None):(6500,200,41987,None,'a92bad71e77dfb72cf02c7e4934543a86f9ac528f0cee057ddcdb16c724e1207'),
  ('world/woodland/hedgerows-v1/hedge-01.pack','bytes=177221-198834'):
    (8000,206,21614,'bytes 177221-198834/532044','3b67547cf30a5fd44f9fab40df1499cbcaad33c69a03bcb1f5e46db5b94b56ac'),
}

F = ('kensingtonPortWalls','kensingtonLookoutState','islandAirKensingtonPilot','islandAirDiagnostics',
     'verifiedKensingtonEvents','verifiedKensingtonNative')
QUERY = 'departure=kensington-broadway-low&terrainLookout=port&portBuildings={}&sceneryObserver'
DENY = ('PORT-WALLS-INDEPENDENT-GO','NEUTRAL-ONLY-SEALED','portWallStudy',
        'kensingtonPortWalls','kensingtonLookoutState','__v4ExternalNativeReview','__v4ExternalOptionalAudit',
        'f7899d24ce55d16e45128022002d40e502b3d4b9603c1d1f4cc76375411909ec',
        'e6c3ff58669adc4d1c853efd053031b02e0990cd70fa29531a5ce24e08010b4f')
OLD_M = (-35005.16259676461,0.,6886.095655302002)
ORIGIN_LAT, ORIGIN_LON = 46.5, -63.2
RAD=math.pi/180
sc=1-6.69437999014e-3 * math.sin(ORIGIN_LAT*RAD)**2
OX=(-63.638665272027886-ORIGIN_LON)*6378137*RAD*math.cos(ORIGIN_LAT*RAD)/math.sqrt(sc)
OZ=(ORIGIN_LAT-46.43905123782805)*6378137*(1-6.69437999014e-3)*RAD/sc**1.5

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

def asset_check(update,original,archive,closure):
 req(file_sha(update)==archive and file_sha(original)==BASE,'wrong physical V4 download or original')
 with ZipFile(update) as u,ZipFile(original) as base:
  req(unique_files(u)=={'START-HERE.txt','assets-v4.zip','play-v4.py'},'wrong outer package')
  bset=unique_files(base)
  payload={k:u.read(k) for k in u.namelist()};compile(payload['play-v4.py'],'play-v4.py','exec')
  with ZipFile(BytesIO(payload['assets-v4.zip'])) as v:
   changed=unique_files(v);a=json.loads(v.read('ASSETS.json'))
   req(isinstance(a,dict) and digest(json_bytes(a))==closure,'wrong served closure')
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
     if b'ptFacadeChart' in data or b'ptJoineryChart' in data:chunks.append(k)
    for (path,rng),(_,_,n,_,sha) in OPTIONAL.items():
     if k==path:
      signed=data if rng is None else data[177221:198835]
      req(len(signed)==n and digest(signed)==sha,'wrong optional transport signed input '+k)
    if k==QPACK:qdata=data[1025140:1047066];npack=len(data)
   req(qdata is not None and len(qdata)==21926 and digest(qdata)==WIRE,'wrong package original Q range')
   req(len(chunks)==1,'ambiguous/private wall bundle has wrong membership '+str(chunks))
 return payload, {'served':len(a),'changed':len(changed)-1,'closure':closure,'archive':archive,'original':BASE,
                  'qRange':QRANGE,'qSHA':WIRE,'qFullLength':npack,'wallChunk':chunks[0],'wallChunkSHA':a[chunks[0]]}

@contextmanager
def launcher(payload, original, stock=False):
 with TemporaryDirectory(prefix='pei-v4-exact-extract-') as work:
  p=Path(work)
  for k,b in payload.items():(p/k).write_bytes(b)
  cmd=[sys.executable,str(p/'play-v4.py'),str(original.resolve()),'--no-browser']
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
  req(r.status==206 and r.getheader('Content-Range')==f"bytes 1025140-1047065/{pin['qFullLength']}" and
      digest(r.read())==WIRE,'packaged actual q response not source exact')
 finally:c.close()

def eye(v):
 return tuple(-sum(v[c+i]*v[12+i] for i in range(3)) for c in (0,4,8))

def half_ulp(x):
 return math.ldexp(1.,max(-150,math.floor(math.log2(abs(x)))-24)) if x else math.ldexp(1.,-150)

def port_axis(v):
 # look direction from old V, not HUD text or an added game API.
 beta=28/math.sqrt(35**2+25**2+28**2)
 req(abs(v[6]-beta)<1.1e-6,'not the signed port vertical view axis')
 ux,uz=-v[2],-v[10]; h=math.hypot(ux,uz);ux/=h;uz/=h
 den=math.hypot(35,25)
 fx,fz=(25*ux-35*uz)/den,(25*uz+35*ux)/den
 x,_,z=eye(v)
 along=(x-OX)*fx+(z-OZ)*fz-2.5  # exact route-heading component; lateral cancels
 off=(-fz)*(x-OX)+fx*(z-OZ)
 return (ux,uz),along,off

def crossed_pair(fr):
 ds=fr['draw']; remain=[d for d in ds if d['role']==1 and d['exact']]
 art=[d for d in ds if d['role']==2 and d['exact']]
 req(len(remain)==len(art)==1 and len(ds)==2 and fr['candidate']==1,
     'port draw not a same-frame one-for-one exact replacement')
 r,q=remain[0],art[0];V=r['V'];MV=q['MV']
 req(q['P']==r['P'] and len({p['id'] for p in q['parts'].values()})==4 and q['vao']!=r['vao'] and
     q['program']!=r['program'] and (q['M'] is None or q['M']==r['M']) and (q['V'] is None or q['V']==V),
     'author linked lane, raster transform or VAO disagreement')
 req(MV[:12]==V[:12],'wrong native authored model-view axes')
 for i in range(4):
  value=V[12+i]+sum(OLD_M[j]*V[j*4+i] for j in range(3))
  rad=half_ulp(MV[12+i])+half_ulp(V[12+i])+sum(abs(OLD_M[j])*half_ulp(V[j*4+i]) for j in range(3))+1e-8
  req(abs(MV[12+i]-value)<=rad,'wrong actual authored MV translation')
 return V

def summarize(full,choice):
 req(not full['error'] and not full['overrun'] and not full['leaks'],'external probe error, capacity or application leaked API')
 events=full['events'];wanted=['four-port-begin' if choice=='preview' else 'start']+['KeyV']*(4 if choice=='preview' else 3)
 req([e['id'] for e in events]==wanted and all(e['trusted'] and not e['repeat'] for e in events),'untrusted/missing/duplicated native input')
 req(events[0]['dispatch'] and all(not e['dispatch'] for e in events[1:]),'input used in wrong mode')
 draw=[f for f in full['frames'] if not f['dispatch']]
 rr=[f for f in draw if f['candidate'] or any(d['role']==1 for d in f['draw'])]
 req(all(not f['candidate'] and all(d['role']==0 for d in f['draw'])
         for f in full['frames'] if f['eventN']==0),'preview draw before real dedicated click')
 def old(k,phase):
  ff=[f for f in draw if f['eventN']==k and phase in f['view'] and not f['candidate']]
  zz=[d for f in ff for d in f['draw'] if d['role']==0 and d['exact']]
  req(len(zz)>=7 and len({tuple(d['V']) for d in zz})>=7,'missing advancing signed original '+phase)
  return {'draws':len(zz),'first':ff[0]['seq'],'last':ff[-1]['seq']}
 if choice!='preview':
  req(not rr,'authored paint after ordinary or original-only Begin')
  old(1,'Chase');rez=old(4,'Scenery')
  return {'oldAtReentry':rez,'authorFrames':0}
 req(len(rr)>=6 and all(f['eventN']==1 and 'Scenery' in f['view'] for f in rr),'not six authored RAFs before first trusted V')
 Vs=[crossed_pair(f) for f in rr]
 port=[port_axis(v) for v in Vs];alongs=[p[1] for p in port]
 req(all(b>a for a,b in zip(alongs,alongs[1:])) and alongs[-1]-alongs[0]>=2.,
     'paused/repeated or nonadvancing recorded actual port P/V')
 # True traveled distance is not exposed. This checks nearest feasible stock
 # eye: recover the along-heading distance exactly to f32 and bound radial
 # distance with all physically allowed unknown side offsets. Never call it
 # exact game travel; the sealed product code supplies the strict range.
 for _,a,o in port:
  closest=o+min(110.,max(10.,-o))
  lo=math.hypot(a,closest);hi=max(math.hypot(a,o+10.),math.hypot(a,o+110.))
  req(lo<=320.07 and hi>=189.93 and a>177.,'authored eye not consistent with signed route envelope')
 e0=eye(Vs[0]);e1=eye(Vs[-1]);dx,dz=e1[0]-e0[0],e1[2]-e0[2];h=math.hypot(dx,dz)
 u=port[-1][0];req(h>2 and .42<(u[0]*dx+u[1]*dz)/h<.72 and (dx*u[1]-dz*u[0])/h<-.62,
                   'port yaw not left of actual advancing eye track')
 return {'pairedAdvancingFrames':len(rr),'sceneryBeforeV':[rr[0]['seq'],rr[-1]['seq']],
         'headingDistanceNotRadial':[alongs[0],alongs[-1]],'cameraDisplacementM':h,
         'oldAfterV':old(2,'Chase'),'oldAfterReentry':old(5,'Scenery')}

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
   req(len(b)==n and digest(b)==sha and r.headers.get('content-range')==range0,'optional retry body not exact')
   ex.update(mode='natural-recovery-before-Begin',status=r.status,sha=sha,bytes=n,laterRequestStart=r.request.timing['startTime'])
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
   req(r.status==status and len(b)==n and digest(b)==sha and r.getheader('Content-Range')==rr,
       'stock postflight optional body discrepancy')
   x['afterExternalBody']={'status':status,'range':rr,'bytes':n,'sha':sha}
 finally:c.close()

def run_case(browser, u, choice, w, h, pin, report):
 cfg={'w':w,'h':h,'forbidden':F}
 ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,service_workers='block')
 snippet=(ROOT/'v4-gl-observer.js').read_text().strip()
 ctx.add_init_script(f'({snippet})({json.dumps(cfg)});'+(ROOT/'v4-optional-transport-watch.js').read_text())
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
  if path==pin['wallChunk']:candidate.append(res)
 page.on('response',inspect_response)
 page.on('requestfailed',lambda r:bad(urlsplit(r.url).path.lstrip('/'),r.headers.get('range'),r.failure,r))
 page.on('pageerror',lambda e:errors.append(str(e)))
 snap='window.__v4ExternalNativeReview'
 report.update(choice=choice,query=parts.query,pageErrors=errors,requestFailures=failures)
 try:
  req(page.goto(u,wait_until='domcontentloaded').status==200,'initial app not loaded')
  armed=choice!='launcher-original'
  wanted='#four-port-begin' if choice=='preview' else '#start'
  begin=page.locator('#dispatch '+wanted)
  if armed:
   pv=page.locator('#dispatch #four-port-begin')
   pv.wait_for(state='visible',timeout=85000)
   req(pv.is_enabled() and pv.inner_text().strip()=='Begin with four detailed façades · Port view','wrong actual explicit control')
  else:
   begin.wait_for(state='visible',timeout=85000)
   req(page.locator('#four-port-begin').count()==0,'launcher stock exposed V4 preview affordance')
  report['knownRecoveryBeforeBegin']=certify_optionals(page,failures,completed,cdp_failed,choice!='preview')
  held_failure_count=len(failures)
  begin.evaluate("el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
  hit=page.wait_for_function("""({sel,armed})=>{
   const b=document.querySelector('#dispatch '+sel),p=document.querySelector('#dispatch #four-port-begin'),
     st=window.__v4ExternalNativeReview?.();
   if(!st||st.error||st.leaks.length||st.exact[0]<3||st.observed[1]||st.observed[2]||!st.dispatch||
      (armed&&(!p||p.hidden||p.disabled||!p.getClientRects().length))||!b||b.disabled||!b.getClientRects().length)return;
   const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   return b.contains(document.elementFromPoint(x,y))?{x,y,proof:st}:undefined;
   }""",arg={'sel':wanted,'armed':armed},timeout=35000).json_value()
  req(not errors and len(failures)==held_failure_count,'unresolved failure before physical Begin')
  report['beginTarget']=hit;page.mouse.click(hit['x'],hit['y'],delay=24)
  page.locator('#dispatch').wait_for(state='hidden',timeout=20000)
  def current(phase):
   page.wait_for_function("(v)=>document.querySelector('#view')?.textContent.includes(v)",arg=phase,timeout=14000)
  def old_wait(after=0):
   page.wait_for_function("(a)=>window.__v4ExternalNativeReview(a).exact[0]>=8",arg=after,timeout=38000)
  if choice=='preview':
   current('Scenery')
   page.wait_for_function("window.__v4ExternalNativeReview().paired>=6",timeout=42000)
   page.keyboard.press('v');current('Chase')
   old_wait(page.evaluate(snap+'().frame'))
  else:
   current('Chase')
   old_wait(page.evaluate(snap+'().frame'))
  for phase in ('Cockpit','Wide chase','Scenery'):
   page.keyboard.press('v');current(phase)
  old_wait(page.evaluate(snap+'().frame'))
  full=page.evaluate(snap+'(0,true)');report['native']=full
  report['check']=summarize(full,choice)
  req(not errors and len(failures)==held_failure_count,'new or unresolved transport/page failure after Begin')
  req(bool(network),'fresh browser did not demand exact native q Range')
  res,_=network[0];got=res.body()
  req(res.status==206 and res.headers.get('content-range')==f"bytes 1025140-1047065/{pin['qFullLength']}" and
      len(got)==21926 and digest(got)==WIRE,'browser q Range body differs from archive')
  report['actualQ']={'status':res.status,'range':res.headers['content-range'],'sha':digest(got)}
  if armed:
   req(len(candidate)==1 and candidate[0].status==200 and digest(candidate[0].body())==pin['wallChunkSHA'],
       'live authored module fails exact package provenance')
  else:req(not candidate,'launcher-stock loaded the private wall module')
  read_remaining_stock_optionals(u,report['knownRecoveryBeforeBegin'])
  report['wallRequests']=len(candidate);report['pass']=True
 except Exception:
  report['native']=page.evaluate(f'{snap}?.(0,true)??null')
  report['observedOptionalSignals']=page.evaluate('window.__v4ExternalOptionalAudit?.()??null')
  report['optionalCompletions']={str(k):[dict(when=j,started=r.timing['startTime'])for r,j in v]for k,v in completed.items()}
  report['upstreamOptionalFailures']=cdp_failed
  raise
 finally:ctx.close()

def cli():
 a=ArgumentParser();a.add_argument('update',type=Path);a.add_argument('original',type=Path);a.add_argument('chrome',type=Path)
 a.add_argument('--raster',choices=['1200x760','1280x720'],required=True)
 a.add_argument('--archive-sha',required=True);a.add_argument('--assets-sha',required=True)
 a.add_argument('--dry',action='store_true');a.add_argument('--out',type=Path);a.add_argument('--approval',type=Path)
 q=a.parse_args()
 payload,pin=asset_check(q.update,q.original,q.archive_sha,q.assets_sha)
 w,h=map(int,q.raster.split('x'))
 identity=dict(pin,viewport=[w,h,1],runner=file_sha(Path(__file__)),probe=file_sha(ROOT/'v4-gl-observer.js'),
               optionalWatch=file_sha(ROOT/'v4-optional-transport-watch.js'),browser=file_sha(q.chrome))
 if q.dry:print(json.dumps(identity,indent=2));return
 req(q.out is not None and q.approval is not None and json.loads(q.approval.read_bytes())==identity,'exact one-shot approval absent')
 q.out.mkdir()
 obj={'approval':identity,'scopes':['actual extracted local package; no diagnostics','only V4 port shell; no V3 or general hardware test','positive requires natural signed optional recovery pre-Begin; stock-only timed optional fallback is not native optional residency'],
      'pass':False,'cases':[]}
 def save():
  nextfile=q.out/'receipt.next'
  nextfile.write_text(json.dumps(obj,indent=2,allow_nan=False)+'\n');nextfile.replace(q.out/'receipt.json')
 save()
 try:
  from playwright.sync_api import sync_playwright
  with launcher(payload,q.original,False) as (u,_),sync_playwright() as p,p.chromium.launch(executable_path=str(q.chrome),
       args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
             '--disable-background-networking','--no-proxy-server']) as b:
   http_preflight(u,pin)
   for kind in ('preview','ordinary'):
    t={};obj['cases'].append(t);run_case(b,u,kind,w,h,pin,t);save()
   with launcher(payload,q.original,True) as (stock,_):
    http_preflight(stock,pin)
    t={};obj['cases'].append(t);run_case(b,stock,'launcher-original',w,h,pin,t);save()
  obj['pass']=True
 except Exception as e:
  obj['failure']=str(e);raise
 finally:save()
 print(json.dumps({'complete':True,'receipt':file_sha(q.out/'receipt.json')}))

if __name__=='__main__':cli()
