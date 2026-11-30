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
identity={'raster':q.raster,'source':source,'build':build,'assets':served,'observer':H(Path(__file__).read_bytes()),'browser':H(q.chrome.read_bytes())}
if q.dry:print(json.dumps(identity));raise SystemExit
assert json.loads((A/'MAPLE-OVERLAY-APPROVAL.json').read_bytes())==identity
O=A/'MAPLE-OVERLAY-NATIVE';O.mkdir();(O/'CONSUMED.json').write_text(json.dumps(identity)+'\n')
receipt={**identity,'scope':'Maple Lane read-only street-contact study, real port camera, native old/restore first', 'served':assets,'complete':False,'stages':[]}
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

  page.add_init_script((A/'native-maple-observer.js').read_text())
  page.add_init_script((A/'overlay-peer-observer.js').read_text())
  page.add_init_script("""window.portTrust=[];
   document.addEventListener('keydown',e=>{if(e.code==='KeyV'||e.code==='KeyP')window.portTrust.push([e.code,e.isTrusted,e.repeat]);},true);
   document.addEventListener('click',e=>{if(e.target?.closest?.('#dispatch #start'))window.portTrust.push(['start',e.isTrusted,false]);},true);
  """)
  root='window.kensingtonMapleOverlay'
  ex='window.kensingtonLookoutState()'
  try:
   u=base+'?departure=kensington-broadway-low&terrainLookout=port&mapleContactOverlay=1&sceneryObserver&diagnostics'
   assert page.goto(u,wait_until='domcontentloaded').status==200
   hit=page.wait_for_function("""()=>{
    const a=window.kensingtonMapleOverlay?.state(),b=document.querySelector('#dispatch #start');
    if(!a?.ready||a.pose.mode!=='dispatch'||a.pose.route!=='kensington-broadway-low'||!b||b.disabled)return;
    b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    if(b.contains(document.elementFromPoint(x,y)))return {x,y,a};
   }""",timeout=85000).json_value()
   receipt['dispatch']=hit['a'];save()
   page.mouse.click(hit['x'],hit['y'],delay=25)
   page.wait_for_function(ex+".mode==='flight'&&"+ex+".time>0",timeout=28000)
   for j in range(1,4):
    page.keyboard.press('v')
    page.wait_for_function("(k)=>window.kensingtonLookoutState().view===k",arg=j,timeout=12000)
   page.wait_for_function(ex+".mode==='flight'&&"+ex+".active&&"+ex+".d>=235",timeout=80000)
   page.keyboard.press('p')
   page.wait_for_function(ex+".mode==='paused'&&"+ex+".view===3&&"+ex+".active",timeout=22000)
   rec=page.evaluate(ex);assert 235<=rec['d']<=255 and rec['marginM']>2.19
   receipt['pause']=rec;receipt['trustedInputs']=page.evaluate('window.portTrust')
   assert receipt['trustedInputs']==[[k,True,False]for k in ('start','KeyV','KeyV','KeyV','KeyP')]
   assert page.evaluate('captureRoadABI()') and page.evaluate('mapleOverlayPeerBegin()')
   assert page.evaluate(root+'.request()')
   page.wait_for_function(root+'.result()',timeout=30000)
   def capture(r,prefix):
    for n,f in r.pop('raw').items():
     b=base64.b64decode(f.pop('rgba'),validate=True);assert len(b)==W*Y*4 and min(b[3::4])==255
     got=prefix+n+'.rgba.gz';(O/got).write_bytes(gzip.compress(b,5,mtime=0))
     f.update(sha256=H(b),raw=got);r[n]=f
    return r
   old=capture(page.evaluate(root+'.result()'),'')
   assert old['exact'] and old['stock']['stockSourceExact'] and old['stock']['matches']==old['stock']['roadDraws']==1
   assert old['original']['trace'].count([0,4,0,9258])>=1 and old['original']['trace'].count([1,4,75264,5123,0])>=1
   first_failures=list(failed)
   receipt['initialFailures']=first_failures
   assert not errors and all(q0['url'].lstrip('/') in watch and q0['why']=='net::ERR_ABORTED' for q0 in first_failures)
   needed=[x for x in browserWatch if x['event']=='failed' and not
    any(y['event']=='finished' and x['path']==y['path'] and x['range']==y['range'] and y['monotonicNs']>x['monotonicNs'] for y in browserWatch)]
   assert not needed,needed
   receipt['recoveredPayloads']=[]
   chosen={(x['path'],x['range'])for x in browserWatch if x['event']=='failed'}
   chosen.update([('world/detail/index.json',None),('world/woodland/hedgerows-v1/hedge-01.pack','bytes=177221-198834')])
   for name,rng in sorted(chosen,key=lambda x:(x[0],x[1]or'')):
    out=page.evaluate("""async (v)=>{const r=await fetch('/'+v.name,v.rng?{headers:{Range:v.rng}}:{});
     const b=await r.arrayBuffer(),h=await crypto.subtle.digest('SHA-256',b);
     return {status:r.status,n:b.byteLength,range:r.headers.get('content-range'),
       sha:[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')};
     }""",{'name':name,'rng':rng})
    src=files[name]
    if rng:
     m=re.fullmatch(r'bytes=(\d+)-(\d+)',rng);assert m
     lo,hi=map(int,m.groups());assert out['status']==206 and out['range']==f'bytes {lo}-{hi}/{len(src)}'
     src=src[lo:hi+1]
    else:assert out['status']==200
    assert out['sha']==H(src) and out['n']==len(src)
    receipt['recoveredPayloads'].append({'path':name,'requestedRange':rng,**out})
   receipt['transportTimeline']={'server':list(servedWatch),'browser':list(browserWatch)}
   receipt['neutral']=old;receipt['watchedFinished']=accepted
   receipt['stockNativeVAOTuples']=page.evaluate('roadNativeABI()')
   receipt['stockFullPeerTrace']=page.evaluate('mapleOverlayPeerEnd()')
   assert not receipt['stockFullPeerTrace']['error'] and len(receipt['stockFullPeerTrace']['frames'])==2
   seal=page.evaluate(root+'.seal()');assert seal and old['pose']==seal['fingerprint']
   receipt['seal']=seal;receipt['awaitingIndependentMaple']=True
   receipt['scope']='Original stock stock-flight port eye seal, no objects changed or authored submitted'
   receipt['scopeLimits']='Raised-only 508 triangles at original N112 10-12, historical Maple Lane; original road and floor remain fully native. No model before fresh stock review.'
   receipt['errors']=errors;receipt['failedRequests']=failed;save()
   nb=(O/'receipt.json').read_bytes();(O/'NEUTRAL-ONLY-SEALED.json').write_bytes(nb);n=H(nb)
   print(json.dumps({'awaitingIndependentMaple':True,'receipt':n,'context':seal['context'],'seal':seal['seal']}),flush=True)
   qpath=A/'MAPLE-OVERLAY-INDEPENDENT-GO.json';end=time.monotonic()+250
   while not qpath.is_file() and time.monotonic()<end:time.sleep(.3)
   if not qpath.is_file():
    receipt['terminal']='independently unapproved, no authored draw';save();raise SystemExit(3)
   q0=qpath.read_bytes();review=json.loads(q0)
   assert review['decision']=='run-maple-raised-overlay-only' and review['scope']=='maple-raised-overlay-only'
   assert review['neutralReceipt']==n and review['context']==seal['context'] and review['seal']==seal['seal']
   permit={'scope':review['scope'],'neutralReceipt':n,'context':seal['context'],'seal':seal['seal'],'review':H(q0)}
   receipt['grantSHA256']=H(q0);receipt['awaitingIndependentMaple']=False;save()
   assert page.evaluate('captureRoadABI()') and page.evaluate('mapleOverlayPeerBegin()')
   assert page.evaluate('(x)=>window.kensingtonMapleOverlay.authorize(x)',permit)
   page.wait_for_function(root+'.finish()',timeout=45000)
   actual=capture(page.evaluate(root+'.finish()'),'maple-')
   receipt['active']=actual
   receipt['overlayNativeVAOTuples']=page.evaluate('roadNativeABI()')
   receipt['overlayFullPeerTrace']=page.evaluate('mapleOverlayPeerEnd()')
   save()
   assert actual['stable'] and actual['pose']==seal['fingerprint'] and actual['permit']==permit
   page.wait_for_function(root+'.native()',timeout=15000)
   pins=page.evaluate(root+'.native()')
   receipt['actualTyped']=pins
   assert not receipt['overlayFullPeerTrace']['error']
   receipt['recutNeutralExactlyStock']=actual['neutral']['sha256']==actual['original']['sha256']
   receipt['pureGeometryAndFinishSubmitted']=all(
      pins[k]['matches']==pins[k]['roadDraws']==pins[k]['overlayDraws']==1 and pins[k]['stockSourceExact'] for k in ('neutral','raised','finished','repeat'))
   for k in ('neutral','raised','finished','repeat'):
    ax=actual[k]['trace'];assert ax.count([0,4,0,1524])==1 and [t for t in ax if t!=[0,4,0,1524]]==actual['original']['trace']

   assert actual['raised']['sha256']!=actual['original']['sha256'] and actual['finished']['sha256']!=actual['raised']['sha256']
   assert not errors and failed==first_failures
   receipt['complete']=bool(receipt['recutNeutralExactlyStock'] and receipt['pureGeometryAndFinishSubmitted']);save()
   assert receipt['complete'],'neutral parity or actual receiver failed'
  except Exception as e:
   receipt['terminal']=page.evaluate(root+'?.state()??null');receipt['failure']=str(e);receipt['errors']=errors
   receipt['failedRequests']=failed;receipt['watchedFinished']=accepted;save();raise
print(json.dumps({'complete':True,'receipt':H((O/'receipt.json').read_bytes()),'mapleHistoricalRoadbedOnly':True}))
