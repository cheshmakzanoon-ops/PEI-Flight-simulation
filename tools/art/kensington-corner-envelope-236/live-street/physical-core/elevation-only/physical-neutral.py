"""Local application probe only: exact asset server, real Dispatch and pilot input."""
from pathlib import Path
import argparse,base64,gzip,hashlib,http.server,json,mimetypes,re,subprocess,threading,time
from urllib.parse import urlsplit
from PIL import Image
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('repo',type=Path);P.add_argument('chrome',type=Path)
P.add_argument('--dry',action='store_true');P.add_argument('--raster',choices=['1200x760','1280x720'],required=True);q=P.parse_args()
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
identity={'raster':q.raster,'source':source,'build':build,'assets':served,'observer':H(Path(__file__).read_bytes()),'nativeObserver':H((A/'native-abi-observer.js').read_bytes()),'browser':H(q.chrome.read_bytes())}
if q.dry:print(json.dumps(identity));raise SystemExit
assert json.loads((A/'ROAD-ELEVATION-APPROVAL.json').read_bytes())==identity
O=A/'ROAD-ELEVATION-NATIVE';O.mkdir();(O/'CONSUMED.json').write_text(json.dumps(identity)+'\n')
receipt={**identity,'scope':'private elevation-only test at one true paused cut. Original ground and material; no shoulder or release.', 'served':assets,'complete':False,'stages':[]}
def save():
 tmp=O/'receipt.next';tmp.write_text(json.dumps(receipt,indent=2,allow_nan=False)+'\n');tmp.replace(O/'receipt.json')
save()
watch={'world/detail/index.json','world/woodland/hedgerows-v1/hedge-01.pack'}
servedWatch=[];browserWatch=[]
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
  def event(r,kind):
   key=urlsplit(r.url).path.removeprefix('/')
   if key in watch:browserWatch.append({'event':kind,'path':key,'range':r.headers.get('range'),
      'failure':r.failure if kind=='failed' else None,'monotonicNs':time.monotonic_ns()})
  page.on('request',lambda r:event(r,'started'))
  def didFail(r):
   event(r,'failed');failed.append({'url':urlsplit(r.url).path,'why':r.failure})
  page.on('requestfailed',didFail)

  page.on('response',lambda r:failed.append({'url':urlsplit(r.url).path,'why':r.status}) if r.status>=400 else None)
  def arrived(r):
   path=urlsplit(r.url).path
   if path in ('/world/detail/index.json','/world/woodland/hedgerows-v1/hedge-01.pack'):
    accepted.append({'url':path,'range':r.headers.get('range'),'finished':True})
  page.on('requestfinished',lambda r:(event(r,'finished'),arrived(r)))

  page.add_init_script(path=A/'native-abi-observer.js')
  page.add_init_script("""window.kProofEvents=[];
   document.addEventListener('click',e=>{if(e.target?.closest?.('#dispatch #start'))window.kProofEvents.push({action:'start',trusted:e.isTrusted});},true);
   document.addEventListener('keydown',e=>{if(e.code==='KeyP'||e.code==='KeyV')window.kProofEvents.push({action:e.code,trusted:e.isTrusted,repeat:e.repeat});},true);
  """)
  expr='window.kensingtonPhysicalNeutral.state()'
  try:
   u=base+'?departure=kensington-broadway-low&kensingtonStreetPhysical=5&sceneryObserver&diagnostics'
   assert page.goto(u,wait_until='domcontentloaded').status==200
   hit=page.wait_for_function("""()=>{
    const p=window.kensingtonPhysicalNeutral?.state(),b=document.querySelector('#dispatch #start');
    if(!p||!p.ready||p.mode!=='dispatch'||p.route!=='kensington-broadway-low'||!b||b.disabled)return;
    b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    if(b.contains(document.elementFromPoint(x,y)))return {x,y,p};
   }""",timeout=85000).json_value()
   receipt['stages'].append(hit['p']);save()
   page.mouse.click(hit['x'],hit['y'],delay=25)
   page.wait_for_function(expr+".mode==='flight'&&"+expr+'.time>0',timeout=30000)
   receipt['stages'].append(page.evaluate(expr));save()
   for v in range(1,4):
    page.keyboard.press('v')
    page.wait_for_function("(v)=>window.kensingtonPhysicalNeutral.state().view===v",arg=v,timeout=13000)
   page.wait_for_function(expr+".mode==='flight'&&"+expr+'.d>=240',timeout=60000)
   page.keyboard.press('p')
   page.wait_for_function(expr+".mode==='paused'&&"+expr+'.view===3',timeout=15000)
   pause=page.evaluate(expr);assert 240<=pause['d']<=255,pause
   events=page.evaluate('window.kProofEvents')
   assert [v['action']for v in events]==['start','KeyV','KeyV','KeyV','KeyP']
   assert all(v['trusted'] and not v.get('repeat') for v in events)
   receipt['realUserEvents']=events;receipt['paused']=pause;save()
   assert page.evaluate('window.captureRoadABI()')
   assert page.evaluate('window.kensingtonPhysicalNeutral.request()')
   page.wait_for_function('window.kensingtonPhysicalNeutral.result()',timeout=35000)
   r=page.evaluate('window.kensingtonPhysicalNeutral.result()')
   receipt['nativeBindings']=page.evaluate('window.roadNativeABI()');save()
   for name,frame in r.pop('raw').items():
    pixels=base64.b64decode(frame.pop('rgba'),validate=True)
    assert len(pixels)==W*Y*4
    n=name+'.rgba.gz';(O/n).write_bytes(gzip.compress(pixels,5,mtime=0))
    frame.update(sha256=H(pixels),raw=n)
    receipt[name]=frame
   receipt['result']=r
   receipt['failedRequests']=failed;receipt['errors']=errors;receipt['watchedFinished']=accepted
   assert r['samePose'] and all(r['mounted'].values()) and len(r['mounted'])==4 and r['restoredSame'] and r['bothRepeatSame']
   for name,known in (('original',([0,4,0,9258],[1,4,75264,5123,0])),
    ('road-int8-split',([1,4,9234,5123,0],[0,4,0,24],[1,4,75264,5123,0])),
    ('road-coarse',([1,4,9234,5123,0],[0,4,0,927],[1,4,75264,5123,0])),
    ('road-neutral',([1,4,9234,5123,0],[0,4,0,5961],[1,4,75264,5123,0])),
    ('repeat',([1,4,9234,5123,0],[0,4,0,927],[1,4,75264,5123,0]))):
    assert all(receipt[name]['trace'].count(k)==1 for k in known),(name,known,receipt[name]['trace'])
   pending=list(failed)
   assert not errors and all(isinstance(x['why'],str) and x['why']=='net::ERR_ABORTED' and x['url'].lstrip('/') in watch for x in pending)
   missing=[x for x in browserWatch if x['event']=='failed' and
    not any(y['event']=='finished' and y['path']==x['path'] and y['range']==x['range'] and y['monotonicNs']>x['monotonicNs'] for y in browserWatch)]
   assert not missing,missing
   exact=[]
   for kind,range_header in [('world/detail/index.json',None),('world/woodland/hedgerows-v1/hedge-01.pack','bytes=177221-198834')]:
    lookup=page.evaluate("""async (a)=>{const r=await fetch(a.url,a.range?{headers:{Range:a.range}}:{});
     const b=await r.arrayBuffer(),d=await crypto.subtle.digest('SHA-256',b);
     return {status:r.status,bytes:b.byteLength,range:r.headers.get('content-range'),
       sha:[...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')};
    }""",{'url':'/'+kind,'range':range_header})
    payload=files[kind] if not range_header else files[kind][177221:198835]
    assert lookup['sha']==H(payload) and lookup['bytes']==len(payload)
    assert lookup['status']==(206 if range_header else 200)
    if range_header:assert lookup['range']==f'bytes 177221-198834/{len(files[kind])}'
    exact.append({'path':kind,'requestedRange':range_header,**lookup})
   seal=page.evaluate('window.kensingtonPhysicalNeutral.seal()')
   assert seal and re.fullmatch(r'[a-f0-9-]{36}',seal['context']) and r['pose']==seal['fingerprint']
   receipt['transportTimeline']={'server':list(servedWatch),'page':list(browserWatch)}
   receipt['retriedExactPayloads']=exact;receipt['seal']=seal
   receipt['scope']='Current-run original, split, dense and coarse neutral at one frozen pose; no positive drawn at this seal'
   receipt['awaitingIndependentRoadElevationOnly']=True
   save()
   neutral_path=O/'NEUTRAL-ONLY-SEALED.json';nbytes=(O/'receipt.json').read_bytes();neutral_path.write_bytes(nbytes)
   ready=H(nbytes);print(json.dumps({'awaitingIndependentRoadElevation':True,'receipt':ready,'context':seal['context'],'seal':seal['seal']}),flush=True)
   side=A/'ROAD-ELEVATION-INDEPENDENT-GO.json';end=time.monotonic()+220
   while not side.is_file() and time.monotonic()<end: time.sleep(.34)
   if not side.is_file():
    receipt['terminal']='No independently authorized elevation; nothing seated';save()
    raise SystemExit(4)
   packet=side.read_bytes();gate=json.loads(packet)
   assert gate['decision']=='run-road-elevation-only' and gate['scope']=='road-only-no-new-pigment'
   assert gate['neutralReceipt']==ready and gate['context']==seal['context'] and gate['seal']==seal['seal']
   permit={'context':gate['context'],'seal':gate['seal'],'review':H(packet),'neutralReceipt':ready,'scope':gate['scope']}
   receipt['grantSHA256']=H(packet);receipt['awaitingIndependentRoadElevationOnly']=False;save()
   assert page.evaluate('window.captureRoadABI()')
   assert page.evaluate('(x)=>window.kensingtonPhysicalNeutral.authorize(x)',permit)
   page.wait_for_function('window.kensingtonPhysicalNeutral.elevation()',timeout=40000)
   positive=page.evaluate('window.kensingtonPhysicalNeutral.elevation()')
   receipt['activeBindings']=page.evaluate('window.roadNativeABI()')[len(receipt['nativeBindings']):]
   assert positive['held'] and positive['rawEqual'] and len(positive['mounted'])==3 and all(positive['mounted'].values())
   assert positive['context']==seal['context'] and positive['pose']==seal['fingerprint'] and positive['grant']==permit
   for name,frame in positive.pop('raw').items():
    img=base64.b64decode(frame.pop('rgba'),validate=True)
    assert len(img)==W*Y*4
    target='elevation-'+name+'.rgba.gz';(O/target).write_bytes(gzip.compress(img,5,mtime=0))
    frame.update(sha256=H(img),raw=target)
    positive[name]=frame
   receipt['elevation']=positive
   receipt['postErrors']=errors
   # Only the same previously time-resolved owned diagnostic attempts may be noncomplete.
   assert errors==[] and failed==pending
   receipt['scope']='One authorized elevation-only road diagnostic, unchanged ground, materials, camera and flight'
   receipt['complete']=True;save()
  except Exception as e:
   receipt['terminal']=page.evaluate('window.kensingtonPhysicalNeutral?.state()??null')
   receipt['failure']=str(e);receipt['failedRequests']=failed;receipt['errors']=errors;receipt['watchedFinished']=accepted;save()
   raise
print(json.dumps({'complete':True,'receipt':H((O/'receipt.json').read_bytes()),'geometryOnly':True}))
