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
assert json.loads((A/'CORNWALL-STOCK-APPROVAL.json').read_bytes())==identity
O=A/'CORNWALL-STOCK-NATIVE';O.mkdir();(O/'CONSUMED.json').write_text(json.dumps(identity)+'\n')
receipt={**identity,'scope':'Genuine Cornwall neighborhood pass stock-only, no authored art', 'served':assets,'complete':False,'stages':[]}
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

  page.add_init_script((A/'watch-cornwall.js').read_text())
  try:
   u=base+'?departure=cornwall-roof-low&sceneryObserver&diagnostics'
   assert page.goto(u,wait_until='domcontentloaded').status==200
   engine='window.cornwallStockWitness'
   hit=page.wait_for_function("""()=>{
     const s=window.cornwallStockWitness?.state(),b=document.querySelector('#dispatch #start');
     if(!s||s.mode!=='dispatch'||s.route!=='cornwall-roof-low'||s.t!==0||!b||b.disabled)return;
     b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
     const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
     if(b.contains(document.elementFromPoint(x,y)))return {x,y,s};
   }""",timeout=85000).json_value()
   receipt['dispatch']=hit['s'];save()
   assert page.evaluate('window.readCornwallNative.arm()')
   page.mouse.click(hit['x'],hit['y'],delay=25)
   page.wait_for_function(engine+".state().mode==='flight'",timeout=30000)
   for j in (1,2,3):
    page.keyboard.press('v');page.wait_for_function('(x)=>window.cornwallStockWitness.state().view===x',arg=j,timeout=20000)
   page.wait_for_function(engine+'.receipts().length===2',timeout=150000)
   native=page.evaluate('window.readCornwallNative.status()')
   assert not native.get('bad') and native['events']==[[n,True,False]for n in ['start','KeyV','KeyV','KeyV']]
   assert len(native['frames'])==2
   cuts=page.evaluate(engine+'.receipts()')
   from math import isclose
   for j,(c,h) in enumerate(zip(cuts,native['frames'])):
    v=c['native'];b=base64.b64decode(v.pop('rgba'),validate=True)
    name=f'cornwall-old-cut{j+1}.rgba.gz';(O/name).write_bytes(gzip.compress(b,5,mtime=0))
    v.update(sha256=H(b),raw=name);receipt['stages'].append(c)
    assert len(b)==W*Y*4 and min(b[3::4])==255 and c['arm']==j
    pose=c['pose'];window=(220,228)if j==0 else(285,293)
    assert pose['mode']=='flight' and pose['view']==3 and pose['status']=='flying' and window[0]<=pose['d']<window[1]
    assert pose['y']-pose['ground']>60
    assert len(h)==1 and h[0]['exact'],'same original Cornwall typed stock P did not bind at expected draw'
    for key in ('inverse','projection'):
     assert len(h[0][key])==16 and all(isclose(y,z,abs_tol=.008,rel_tol=2e-6)for y,z in zip(h[0][key],pose[key])),key
   receipt['verifiedNative']=native;receipt['errors']=errors;receipt['failedRequests']=failed
   assert not errors
   # No blanket transport pass: exact target atlas slot is independently GPU
   # signed. Any observed timeout on other assets stays in the receipt and
   # this is not a release certification.
   receipt['complete']=True;save()
  except Exception as e:
   receipt['failure']=str(e);receipt['errors']=errors;receipt['failedRequests']=failed
   receipt['terminal']=page.evaluate('window.cornwallStockWitness?.state()??null');save();raise
print(json.dumps({'complete':True,'receipt':H((O/'receipt.json').read_bytes()),'stockOnly':True}))
