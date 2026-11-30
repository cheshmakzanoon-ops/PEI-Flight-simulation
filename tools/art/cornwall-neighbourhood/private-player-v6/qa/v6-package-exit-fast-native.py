#!/usr/bin/env python3
"""Exact downloaded V6 composition test; no diagnostic app authority."""
from argparse import ArgumentParser
from contextlib import contextmanager
from hashlib import sha256
from http.client import HTTPConnection
from io import BytesIO
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zipfile import ZipFile
import runpy, gzip, json, math, re, select, struct, subprocess, sys, time, zlib

ROOT = Path(__file__).resolve().parent
BASE = '18619ff8b4b51b9c821408604c5c49c3b355060323f00b528bcb563c6168c105'
WIRE = 'd715f8aada1b4d59e2ae90f36dd32ee0fc7c5ba13771f02f93d9b7933d9ecfa2'
QPACK = 'world/buildings/tiles.pack'
QRANGE = 'bytes=544167-567821'
opt=runpy.run_path(str(ROOT/'lacardy-transport.py'))
OPTIONAL=opt['OPTIONAL']
HEDGES=opt['HEDGES'];opt_source=opt['opt_source']
certify_optionals=opt['certify_optionals']
read_remaining_stock_optionals=opt['read_remaining_stock_optionals']
F = ('cornwallFitWitness','cornwallStockWitness','readCornwallNative','cornRoofPeerBegin','cornRoofPeerEnd',
     'kensingtonLookoutState','islandAirKensingtonPilot','islandAirDiagnostics')
QUERY = 'departure=cornwall-roof-low&cornwallRoof={}&sceneryObserver'
DENY = ('CORNWALL-ROOF-INDEPENDENT-GO','CORNWALL-STOCK-SEALED','cornwallRoof404Finish',
        'cornwallFitWitness','cornwallStockWitness','readCornwallNative','cornRoofPeerBegin','cornRoofPeerEnd',
        '__externalCornwallV5Native','__externalCornwallV6Native','__v4ExternalOptionalAudit')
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

def asset_check(update,original,archive,closure):
 req(file_sha(update)==archive and file_sha(original)==BASE,'wrong physical V6 download or original')
 with ZipFile(update) as u,ZipFile(original) as base:
  req(unique_files(u)=={'START-HERE.txt','assets-v6.zip','play-v6.py'},'wrong outer package')
  bset=unique_files(base)
  payload={k:u.read(k) for k in u.namelist()};compile(payload['play-v6.py'],'play-v6.py','exec')
  with ZipFile(BytesIO(payload['assets-v6.zip'])) as v:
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
     if b'cwRoofMark'in data and b'cwRoofGain'in data and b'authoredVertices'in data:chunks.append(k)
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
     opt['optional_wire'](key,body)
    if k==QPACK:qdata=data[544167:567822];npack=len(data)
   req(qdata is not None and len(qdata)==23655 and digest(qdata)==WIRE,'wrong package original Q range')
   req(len(chunks)==1,'ambiguous/private roof bundle has wrong membership '+str(chunks))
 return payload, {'served':len(a),'changed':len(changed)-1,'closure':closure,'archive':archive,'original':BASE,
                  'qRange':QRANGE,'qSHA':WIRE,'qFullLength':npack,'roofChunk':chunks[0],'roofChunkSHA':a[chunks[0]]}

@contextmanager
def launcher(payload, original, stock=False):
 with TemporaryDirectory(prefix='pei-v6-exact-extract-') as work:
  p=Path(work)
  for k,b in payload.items():(p/k).write_bytes(b)
  cmd=[sys.executable,str(p/'play-v6.py'),str(original.resolve()),'--no-browser']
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

def f32(x):return struct.unpack('<f',struct.pack('<f',x))[0]
M=[1,0,0,0,0,1,0,0,0,0,1,0,-947.4423062889116,0,29028.43866986403,1]
def interval(v):
 vv=abs(v);bits=struct.unpack('<I',struct.pack('<f',vv))[0]
 above=struct.unpack('<f',struct.pack('<I',bits+1))[0]
 if bits==0:return (-above*.5,above*.5)
 below=struct.unpack('<f',struct.pack('<I',bits-1))[0]
 lo,hi=(below+vv)*.5,(vv+above)*.5
 return (lo,hi)if v>0 else(-hi,-lo)
def matrix_witness(original,artist):
 req(artist['P']==original['P'] and artist['log']==original['log'],'actual projection/log mismatch')
 if artist['M'] is not None:req(original['M']==artist['M'],'linked model differs')
 v,mv=original['V'],artist['MV']
 for c in range(4):
  for r in range(4):
   bounds=[sorted(t*M[c*4+k]for t in interval(v[r+4*k]))for k in range(4)]
   lo=f32(sum(x[0]for x in bounds));hi=f32(sum(x[1]for x in bounds))
   req(lo<=mv[c*4+r]<=hi,'actual PBR modelView not in native V32 x signed M64 interval')
def lane_records(kind,records,n,lo,hi,event=1,view='Scenery'):
 out=[(f,x,a)for f,x,a in records if not f['dispatch']and f['eventN']==event and f['view']==view and
      ('composed' if len(f['draw'])==2 else 'roof' if x['gain']==1 else 'stock')==kind and a is not None and lo<=a<=hi]
 req(len(out)>=n and len({tuple(x['V'])for f,x,a in out})>=n,'insufficient advancing '+kind+' Scenery lane')
 return {'n':len(out),'along':[round(out[0][2],5),round(out[-1][2],5)],'seq':[out[0][0]['seq'],out[-1][0]['seq']]}
def summarize(full,choice):
 req(not full['error']and not full['overrun']and not full['leaks'],'external native error/overrun or leaked QA API: '+str(full.get('error')))
 events=full['events'];art=choice in ('flow','exit')
 expected=['cornwall-roof-begin'if art else 'start']+['KeyV']*(0 if choice=='flow'else 4 if choice=='exit'else 3)
 req([x['id']for x in events]==expected and all(x['trusted']and not x['repeat']for x in events),'untrusted or missing native inputs')
 req(events[0]['dispatch']and events[0]['ready']and all(not x['dispatch']for x in events[1:]),'native event UI mismatch')
 records=[]
 for f in full['frames']:
  req(len(f['draw']) in (1,2) and all(x['exact']for x in f['draw']),'unproven actual geometry or shader link')
  [x]=[x for x in f['draw']if x['kind']!='artist']
  req(x['M']==list(map(f32,M))and abs(x['log']-2./math.log2(350001.))<5e-7,'native owner position/log drift')
  isArt=len(f['draw'])==2
  if isArt:
   [actor]=[v for v in f['draw']if v['kind']=='artist']
   req([r['kind'] for r in f['draw']]==['indexed','artist']and x['gain']==1,'replacement and retained EBO ordering fails the native frame check')
   matrix_witness(x,actor)
  else:req(x['kind']=='arrays','indexed owner appeared without the new walls')
  along=camera_track(x)
  if x['gain'] is not None:
   req(art and not f['dispatch']and f['view']=='Scenery'and f['eventN']==1 and f['seq']>events[0]['seq'] and x['gain']==1,'native art before opt-in or after retirement')
   if isArt:req(along is not None and 201<=along<=294,'composed draw outside signed stock eye window')
  records.append((f,x,along))
 old_dispatch=sum(f['dispatch']and f['eventN']==0 and x['gain'] is None for f,x,a in records)
 req(old_dispatch>=3,'no original Dispatch before trusted Begin')
 report={'oldDispatch':old_dispatch}
 if art:
  both=[(f,x,a)for f,x,a in records if len(f['draw'])==2]
  req(len(both)>=4 and all(a[2]<b[2] for a,b in zip(both,both[1:])),'missing four actually advancing composed frames')
  report.update(oldBefore=lane_records('stock',records,3,10,130),before=lane_records('roof',records,3,143,215),composed=lane_records('composed',records,4,201,294))
 if choice=='exit':
  req([e['view'] for e in events[1:]]==['Scenery','Chase','Cockpit','Wide chase'],'wrong actual trusted camera sequence')
 if choice=='flow':
  report['after']=lane_records('roof',records,4,293,363)
  req(report['before']['seq'][1]<report['composed']['seq'][0]<report['composed']['seq'][1]<report['after']['seq'][0],'render stages out of order')
  report['afterRange']=lane_records('stock',records,4,365,445)
  req(report['oldBefore']['seq'][1]<report['before']['seq'][0] and report['after']['seq'][1]<report['afterRange']['seq'][0],'bad stock/roof sequence')
 elif choice=='exit':
  q=[(f,x)for f,x,a in records if f['eventN']==2 and f['view']=='Chase'and x['gain'] is None]
  req(len(q)>=1,'no actual stock Chase native frame after real V')
  report['reentry']=lane_records('stock',records,3,201,291,event=5)
  req(report['reentry']['seq'][0]>report['composed']['seq'][1],'no stock Scenery return before effective end')
 else:report['stockScenery']=lane_records('stock',records,6,210,320,event=4)
 return report

def run_case(browser, u, choice, w, h, pin, report):
 cfg={'w':w,'h':h,'forbidden':F}
 ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,service_workers='block')
 snippet=(ROOT/'v6-cornwall-gl-observer.js').read_text().strip()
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
 snap='window.__externalCornwallV6Native'
 report.update(choice=choice,query=parts.query,pageErrors=errors,requestFailures=failures)
 try:
  req(page.goto(u,wait_until='domcontentloaded').status==200,'initial app not loaded')
  armed=choice!='launcher-original'
  wanted='#cornwall-roof-begin' if choice in ('flow','exit') else '#start'
  begin=page.locator('#dispatch '+wanted)
  if armed:
   pv=page.locator('#dispatch #cornwall-roof-begin')
   pv.wait_for(state='visible',timeout=85000)
   req(pv.is_enabled() and pv.inner_text().strip()=='Begin with Cornwall roof and façade detail · Scenery view','wrong actual explicit control')
  else:
   begin.wait_for(state='visible',timeout=85000)
   req(page.locator('#cornwall-roof-begin').count()==0,'launcher stock exposed V5 preview affordance')
  report['knownRecoveryBeforeBegin']=certify_optionals(page,failures,completed,cdp_failed,choice not in ('flow','exit'))
  held_failure_count=len(failures)
  begin.evaluate("el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
  hit=page.wait_for_function("""({sel,armed})=>{
   const b=document.querySelector('#dispatch '+sel),p=document.querySelector('#dispatch #cornwall-roof-begin'),
     st=window.__externalCornwallV6Native?.();
   if(!st||st.error||st.leaks.length||st.exact[0]<3||st.observed.slice(1).some(Boolean)||!st.dispatch||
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
    const q=window.__externalCornwallV6Native(0,true);
    if(q.error)throw Error(q.error);
    return q.frames.filter(f=>!f.dispatch && f.eventN===a.event && f.view===a.view && f.draw.length===1 &&
       f.draw[0].exact && f.draw[0].gain===null).length>=a.min0;
   }''',arg={'event':event,'view':view,'min0':min0},timeout=42000)
  def lane_until(role,event,lo,hi,n):
   page.wait_for_function("""(a)=>{
    const q=window.__externalCornwallV6Native(0,true);
    if(q.error)throw Error(q.error);
    return q.frames.filter(f=>!f.dispatch&&f.eventN===a.event&&f.view==='Scenery'&&f.draw.every(d=>d.exact)&&f.draw.some(d=>{
      if(d.kind==='artist'||d.gain!==(a.role==='stock'?null:1)||d.kind!==(a.role==='composed'?'indexed':'arrays'))return false;
      const along=(d.eye[0]-a.ox)*a.fx+(d.eye[2]-a.oz)*a.fz+16.8;
      const lateral=-(d.eye[0]-a.ox)*a.fz+(d.eye[2]-a.oz)*a.fx;
      return along>=a.min&&along<=a.max&&lateral>=a.wl*along-.08&&lateral<=a.wh*along+.08;
    })).length>=a.count;
   }""",arg=dict(role=role,event=event,min=lo,max=hi,count=n,ox=OX,oz=OZ,fx=FX,fz=FZ,wl=W_RATIO[0],wh=W_RATIO[1]),timeout=85000)
  if choice in ('flow','exit'):
   current('Scenery');lane_until('composed',1,201,287,4)
   if choice=='flow':
    lane_until('roof',1,293,363,4)
    lane_until('stock',1,365,445,4)
   else:
    page.keyboard.press('v');old_wait_epoch(2,'Chase',1)
    # All four V keys remain independent trusted inputs. Avoid inserting
    # artificial frame/time waits inside the camera cycle.
    for _ in range(3):page.keyboard.press('v')
    current('Scenery');lane_until('stock',5,201,291,3)
  else:
   current('Chase');old_wait_epoch(1,'Chase',5)
   for phase in ('Cockpit','Wide chase','Scenery'):
    page.keyboard.press('v');current(phase)
   lane_until('stock',4,210,320,6)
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
 parser=ArgumentParser()
 for n in ('update','original','chrome'):parser.add_argument(n,type=Path)
 parser.add_argument('--archive-sha',required=True);parser.add_argument('--assets-sha',required=True)
 parser.add_argument('--raster',choices=('1200x760','1280x720'),required=True)
 parser.add_argument('--case',choices=('flow','exit','ordinary','launcher-original'),required=True)
 parser.add_argument('--dry',action='store_true');parser.add_argument('--out',type=Path);parser.add_argument('--approval',type=Path)
 q=parser.parse_args()
 payload,pin=asset_check(q.update,q.original,q.archive_sha,q.assets_sha)
 w,h=map(int,q.raster.split('x'))
 custody={f:file_sha(ROOT/f)for f in ['v6-cornwall-gl-observer.js','optional-transport-watch.js','lacardy-transport.py','CORNWALL-OPTIONAL-SOURCE-PINS.json']}
 identity=dict(pin,case=q.case,viewport=[w,h,1],runner=file_sha(Path(__file__)),custody=custody,browser=file_sha(q.chrome))
 if q.dry:print(json.dumps(identity,indent=2));return
 req(q.out is not None and q.approval is not None and json.loads(q.approval.read_bytes())==identity,'exact one-shot input absent')
 q.out.mkdir();o={'approval':identity,'pass':False,'case':{}}
 def save():
  nextfile=q.out/'receipt.next';nextfile.write_text(json.dumps(o,indent=2,allow_nan=False)+'\n');nextfile.replace(q.out/'receipt.json')
 save()
 try:
  from playwright.sync_api import sync_playwright
  with launcher(payload,q.original,q.case=='launcher-original')as(u,_),sync_playwright()as p,p.chromium.launch(executable_path=str(q.chrome),
    args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as b:
   http_preflight(u,pin);run_case(b,u,q.case,w,h,pin,o['case'])
  o['pass']=True
 except Exception as e:o['failure']=str(e);raise
 finally:save()
 print(json.dumps({'complete':True,'receipt':file_sha(q.out/'receipt.json')}))
if __name__=='__main__':cli()
