"""Local application probe only: exact asset server, real Dispatch and pilot input."""
from pathlib import Path
import runpy, argparse,base64,gzip,hashlib,http.server,json,mimetypes,re,subprocess,threading,time,struct
from urllib.parse import urlsplit
from PIL import Image
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('repo',type=Path);P.add_argument('chrome',type=Path)
P.add_argument('--arm',type=int,choices=(0,1),required=True);P.add_argument('--dry',action='store_true');P.add_argument('--raster',choices=['1200x760','1280x720'],required=True);q=P.parse_args()
W,Y=map(int,q.raster.split('x'))
A=Path(__file__).resolve().parent;C=q.repo.resolve();H=lambda b:hashlib.sha256(b).hexdigest()
def manifest(p):
 raw=p.read_bytes();d={}
 for line in raw.decode().splitlines():
  h,n=line.split('  ',1);f=A/n
  assert f.is_file() and f.resolve().is_relative_to(A) and H(f.read_bytes())==h and n not in d
  d[n]=h
 return H(raw),d
source,_=manifest(A/'SOURCE.sha256');build,b=manifest(A/'BUILD.sha256')
assert 'index.html' in [n.removeprefix('dist/') for n in b] and not any(n.startswith('pilot/') for n in b)
files={n.removeprefix('dist/'):(A/n).read_bytes()for n in b}
original=subprocess.check_output(['git','-C',str(C),'ls-files','-z','public']).decode().strip('\0').split('\0')
for o in original:
 n=o.removeprefix('public/')
 assert n not in files and (C/o).is_file()and (C/o).resolve().is_relative_to(C/'public')
 files[n]=(C/o).read_bytes()
assets={n:H(v)for n,v in sorted(files.items())};served=H(json.dumps(assets,sort_keys=True).encode())
o=runpy.run_path(str(A/'lacardy-transport.py'));OPTIONAL=o['OPTIONAL']
o['verify_source'](A,files)

identity={'arm':q.arm,'raster':q.raster,'source':source,'build':build,'assets':served,'observer':H(Path(__file__).read_bytes()),'browser':H(q.chrome.read_bytes())}
if q.dry:print(json.dumps(identity));raise SystemExit
assert json.loads((A/f'LACARDY-FACES-APPROVAL-{q.arm}.json').read_bytes())==identity
O=A/f'LACARDY-FACES-NATIVE-{q.arm}';O.mkdir();(O/'CONSUMED.json').write_text(json.dumps(identity)+'\n')
receipt={**identity,'scope':'Lacardy Drive two-face geometry; trusted existing Scenery and separate gain-neutral stock.', 'served':assets,'complete':False,'stages':[]}
def save():
 tmp=O/'receipt.next';tmp.write_text(json.dumps(receipt,indent=2,allow_nan=False)+'\n');tmp.replace(O/'receipt.json')
save()
watch={k[0] for k in OPTIONAL}
servedWatch=[]
class Handler(http.server.BaseHTTPRequestHandler):
 protocol_version='HTTP/1.1'
 def log_message(self,*_):pass
 def do_GET(self):
  path=urlsplit(self.path).path.removeprefix('/') or 'index.html'
  if path not in files:self.send_error(404);return
  data=files[path];r=self.headers.get('Range');status=200;lo=0;hi=len(data)-1
  if path in watch:servedWatch.append({'when':'request','path':path,'range':r,'monotonicNs':time.monotonic_ns()})

  if r:
   m=re.fullmatch(r'bytes=(\d+)-(\d*)',r)
   if not m:self.send_error(416);return
   lo=int(m[1]);hi=min(len(data)-1,int(m[2]))if m[2]else len(data)-1
   if not 0<=lo<=hi<len(data):self.send_error(416);return
   status=206
  self.send_response(status)
  if r:self.send_header('Content-Range',f'bytes {lo}-{hi}/{len(data)}')
  self.send_header('Accept-Ranges','bytes')
  self.send_header('Content-Type',mimetypes.guess_type(path)[0]or'application/octet-stream')
  self.send_header('Content-Length',str(hi-lo+1));self.end_headers()
  ok=True
  try:self.wfile.write(data[lo:hi+1])
  except (BrokenPipeError,ConnectionResetError):ok=False
  finally:
   if path in watch:servedWatch.append({'when':'write','path':path,'range':r,'status':status,
      'bytes':hi-lo+1,'ok':ok,'monotonicNs':time.monotonic_ns()})
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as s,sync_playwright()as p:
 threading.Thread(target=s.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{s.server_port}/'
 with p.chromium.launch(executable_path=str(q.chrome),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as c:
  con=c.new_context(viewport={'width':W,'height':Y},device_scale_factor=1,service_workers='block')
  local_blob=re.compile(r'^blob:'+re.escape(base)+r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$')
  # Intercept blocked destinations only. Known loopback + ordinary embedded
  # images proceed without a per-request automation trip, unmodified.
  outside=re.compile(r'^(?!(?:'+re.escape(base)+r'|blob:'+re.escape(base)+r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$)).+')
  con.route(outside,lambda b:b.abort())
  page=con.new_page();errors=[];failed=[];accepted=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  completed={};upstream={};cdp_failed=[]
  cdp=con.new_cdp_session(page)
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
   failed.append({'path':path,'range':asked,'why':kind,'tick':time.monotonic_ns(),'requestStart':r.timing['startTime']})
  def finished(r):
   key=(urlsplit(r.url).path.lstrip('/'),r.headers.get('range'))
   if key in OPTIONAL:completed.setdefault(key,[]).append((r,time.monotonic_ns()))
  page.on('requestfinished',finished)
  def inspect_response(res):
   req0=res.request;path=urlsplit(res.url).path.lstrip('/')
   asked=req0.headers.get('range')
   if res.status>=400: bad(path,asked,'HTTP '+str(res.status),req0)
  page.on('response',inspect_response)
  page.on('requestfailed',lambda r:bad(urlsplit(r.url).path.lstrip('/'),r.headers.get('range'),r.failure,r))
  page.add_init_script((A/'optional-transport-watch.js').read_text()+'\n'+(A/'cornwall-peer-observer.js').read_text())
  page.add_init_script("""window.cornControls=[];
   document.addEventListener('keydown',e=>{if(e.code==='KeyV'||e.code==='KeyP')window.cornControls.push([e.code,e.isTrusted,e.repeat]);},true);
   document.addEventListener('click',e=>{if(e.target?.closest?.('#dispatch #start'))window.cornControls.push(['start',e.isTrusted,false]);},true);
  """)
  root='window.cornwallFitWitness'
  try:
   u=base+'?departure=cornwall-roof-low&sceneryObserver&cornwallLacardyFaces=1&diagnostics'
   assert page.goto(u,wait_until='domcontentloaded').status==200
   hit=page.wait_for_function("""()=>{
     const s=window.cornwallFitWitness?.state(),b=document.querySelector('#dispatch #start');
     if(!s?.ready||s.mode!=='dispatch'||s.route!=='cornwall-roof-low'||s.t!==0||!b||b.disabled)return;
     b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
     const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
     if(b.contains(document.elementFromPoint(x,y)))return {x,y,s};
   }""",timeout=105000).json_value()
   receipt['dispatch']=hit['s'];save()
   page.mouse.click(hit['x'],hit['y'],delay=25)
   page.wait_for_function(root+".state().mode==='flight'",timeout=35000)
   for j in (1,2,3):
    page.keyboard.press('v');page.wait_for_function('(x)=>window.cornwallFitWitness.state().view===x',arg=j,timeout=20000)
   page.wait_for_function("(x)=>window.cornwallFitWitness.state().arm===x",arg=q.arm,timeout=130000)
   page.keyboard.press('p');page.wait_for_function("(x)=>{const s=window.cornwallFitWitness.state();return s.arm===x&&s.cameraSettled&&s.mode==='paused'}",arg=q.arm,timeout=65000)
   recovered=o['certify_optionals'](page,failed,completed,cdp_failed,True)
   o['read_remaining_stock_optionals'](base,recovered)
   transport_count=len(recovered)
   assert len(failed)==transport_count and not errors
   receipt['optionalTransport']={'known':recovered,'sourceSignals':page.evaluate('window.__v4ExternalOptionalAudit()'),
    'cdpCanceled':cdp_failed,'server':servedWatch}
   sealPose=page.evaluate(root+'.state()');receipt['paused']=sealPose
   receipt['trustedInput']=page.evaluate('window.cornControls')
   assert receipt['trustedInput']==[[n,True,False]for n in ['start','KeyV','KeyV','KeyV','KeyP']]
   assert page.evaluate('cornRoofPeerBegin()') and page.evaluate(root+'.request()')
   page.wait_for_function(root+'.stock()',timeout=35000)
   def capture(v,prefix):
    for name,shot in v.pop('raw').items():
     pixels=base64.b64decode(shot.pop('rgba'),validate=True)
     assert len(pixels)==W*Y*4 and min(pixels[3::4])==255
     dest=prefix+name+'.rgba.gz';(O/dest).write_bytes(gzip.compress(pixels,5,mtime=0))
     shot.update(raw=dest,sha256=H(pixels));v[name]=shot
    return v
   a=capture(page.evaluate(root+'.stock()'),'old-')
   old=page.evaluate('cornRoofPeerEnd()')
   assert a['exact'] and not old['error'] and len(old['frames'])==2 and old['frames'][0]==old['frames'][1]
   def tile(frame):
    hits=[z for z in frame['queue']if z.get('role')=='cornwall'];assert len(hits)==1
    return hits[0]
   stockQ=tile(old['frames'][0])
   assert stockQ['tuple']==[0,4,0,31812] and stockQ['state']['cull'] is None
   for name,pin in a['meta']['lane'].items():assert stockQ['binding'][name]['sha256']==pin['stock']
   assert not errors
   receipt.update(neutral=a,stockPeers=old,errors=errors,failedRequests=failed)
   seal=page.evaluate(root+'.seal()');assert seal and seal['pose']==a['finger'] and seal['arm']==q.arm
   receipt['seal']=seal;receipt['awaitingIndependentCornwall']=True;save()
   raw=(O/'receipt.json').read_bytes();frozen=O/'CORNWALL-STOCK-SEALED.json';frozen.write_bytes(raw);digest=H(raw)
   print(json.dumps({'awaitingIndependentCornwall':True,'receipt':digest,'context':seal['context'],'seal':seal['seal'],'arm':q.arm}),flush=True)
   qpath=A/f'LACARDY-FACES-INDEPENDENT-GO-{q.arm}.json';until=time.monotonic()+290
   while not qpath.is_file() and time.monotonic()<until:time.sleep(.3)
   if not qpath.is_file():receipt['terminal']='closed original-only';save();raise SystemExit(3)
   d=qpath.read_bytes();grant=json.loads(d);scope='cornwall-lacardy-two-facade-only'
   assert grant['decision']=='run-'+scope and grant['scope']==scope and grant['arm']==q.arm
   assert grant['neutralReceipt']==digest and grant['context']==seal['context'] and grant['seal']==seal['seal']
   p0={'scope':scope,'arm':q.arm,'neutralReceipt':digest,'context':seal['context'],'seal':seal['seal'],'review':H(d)}
   receipt['awaitingIndependentCornwall']=False;save()
   assert page.evaluate('cornRoofPeerBegin()') and page.evaluate('(p)=>window.cornwallFitWitness.authorize(p)',p0)
   page.wait_for_function(root+'.result()',timeout=40000)
   candidate=capture(page.evaluate(root+'.result()'),'fit-');peer=page.evaluate('cornRoofPeerEnd()')
   receipt.update(active=candidate,activePeers=peer);save()
   assert candidate['passed'] and candidate['finger']==a['finger'] and candidate['permit']==p0 and not peer['error']
   expected=['original','control','controlRestore','fitted','repeat','restore']
   # Exact signed tile placement from native.ts, not a timed actor readback or
   # an optimized-out modelMatrix. Three Matrix4 stores column-major doubles.
   f32=lambda x:struct.unpack('=f',struct.pack('=f',x))[0]
   m=[1,0,0,0,0,1,0,0,0,0,1,0,-947.4423062889116,0,29028.43866986403,1]
   view=sealPose['inverse']
   assert view==a['pose']['inverse'] and len(view)==16
   native_p=list(map(f32,sealPose['projection']))
   assert native_p==stockQ['uniforms']['projectionMatrix']
   native_mv=[f32(view[r]*m[c*4]+view[r+4]*m[c*4+1]+view[r+8]*m[c*4+2]+view[r+12]*m[c*4+3])
              for c in range(4) for r in range(4)]
   assert len(peer['frames'])==6
   prev=old['frames'][0]['queue'];ix=lambda f:next(i for i,z in enumerate(f)if z.get('role')=='cornwall')
   for k,v in zip(expected,peer['frames']):
    queue=v['queue'];active=k in ('fitted','repeat')
    assert len(queue)==len(prev)+int(active)
    old_only=[z for z in queue if z.get('role')!='lacardy-authored']
    assert ix(old_only)==ix(prev)
    assert [z for z in old_only if z.get('role')!='cornwall']==[z for z in prev if z.get('role')!='cornwall']
    hit=tile(v)
    assert hit['state']==stockQ['state'] and hit['samplers']==stockQ['samplers'] and hit['shader']==stockQ['shader']
    assert hit['tuple']==([1,4,31800,5123,0] if active else [0,4,0,31812])
    for name,pin in a['meta']['lane'].items():assert hit['binding'][name]['sha256']==pin['stock']
    artists=[z for z in queue if z.get('role')=='lacardy-authored'];assert len(artists)==int(active)
    if active:
     assert hit['binding']['index']['sha256']==a['meta']['retainedIndex']
     assert artists[0]['tuple']==[0,4,0,a['meta']['authoredVertices']]
     assert artists[0]['binding']['position']['sha256']==a['meta']['authoredP']
     assert artists[0]['binding']['normal']['sha256']==a['meta']['authoredN']
     artist=artists[0]
     assert artist['binding']['color']['sha256']==a['meta']['authoredColor']
     assert artist['uniforms']['projectionMatrix']==native_p
     assert artist['uniforms']['modelViewMatrix']==native_mv
     assert artist['state']=={**stockQ['state'],'cull':[1029,2305]}
     assert artist['state']['depth']==[True,True,515] and artist['state']['color']==[True]*4
     assert artist['state']['polygon'] is artist['state']['scissor'] is artist['state']['blend'] is None
   assert candidate['fitted']['sha256']!=candidate['original']['sha256'] and not errors and len(failed)==transport_count
   receipt['complete']=True;save()
  except Exception as e:
   receipt['failure']=str(e);receipt['errors']=errors;receipt['failedRequests']=failed
   receipt['terminal']=page.evaluate(root+'?.state()??null');save();raise
print(json.dumps({'complete':True,'receipt':H((O/'receipt.json').read_bytes()),'arm':q.arm}))
