"""Local application probe only: exact asset server, real Dispatch and pilot input."""
from pathlib import Path
import argparse,base64,gzip,hashlib,http.server,json,mimetypes,re,subprocess,threading,time
from urllib.parse import urlsplit
from PIL import Image
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('repo',type=Path);P.add_argument('chrome',type=Path)
P.add_argument('--dry',action='store_true');P.add_argument('--raster',choices=['1200x760','1280x720'],required=True);P.add_argument('--side',choices=['port','starboard'],required=True);q=P.parse_args()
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
identity={'raster':q.raster,'side':q.side,'source':source,'build':build,'assets':served,'observer':H(Path(__file__).read_bytes()),'browser':H(q.chrome.read_bytes())}
if q.dry:print(json.dumps(identity));raise SystemExit
assert json.loads((A/('LOOKOUT-RAW-'+q.side+'-APPROVAL.json')).read_bytes())==identity
O=A/('LOOKOUT-RAW-NATIVE-'+q.side);O.mkdir();(O/'CONSUMED.json').write_text(json.dumps(identity)+'\n')
receipt={**identity,'scope':'private wing-side camera, exact original art and flight inputs, no gameplay physics edit', 'served':assets,'complete':False,'stages':[]}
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
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)as server,sync_playwright()as p:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{server.server_port}/'
 with p.chromium.launch(executable_path=str(q.chrome),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as c:
  con=c.new_context(viewport={'width':W,'height':Y},device_scale_factor=1,service_workers='block')
  con.route(re.compile(r'^(?!(?:'+re.escape(base)+r'|blob:'+re.escape(base)+r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$)).+'),lambda b:b.abort())
  page=con.new_page();errors=[];failed=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('requestfailed',lambda r:failed.append({'path':urlsplit(r.url).path,'cause':r.failure}))
  page.add_init_script("""window.lookoutInputs=[];
   document.addEventListener('keydown',e=>{if(e.code==='KeyV'||e.code==='KeyP')window.lookoutInputs.push([e.code,e.isTrusted,e.repeat])},true);
   document.addEventListener('click',e=>{if(e.target?.closest?.('#dispatch #start'))window.lookoutInputs.push(['start',e.isTrusted,false])},true);
  """)
  exp='window.kensingtonLookoutState()'
  try:
   u=base+'?departure=kensington-broadway-low&terrainLookout='+q.side+'&sceneryObserver&diagnostics'
   assert page.goto(u,wait_until='domcontentloaded').status==200
   hit=page.wait_for_function("""()=>{
    const s=window.kensingtonLookoutState?.(),b=document.querySelector('#dispatch #start');
    if(!s||s.mode!=='dispatch'||s.route!=='kensington-broadway-low'||!b||b.disabled)return;
    b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    if(b.contains(document.elementFromPoint(x,y)))return {x,y,s};
   }""",timeout=85000).json_value()
   receipt['stages'].append(hit['s']);save()
   page.mouse.click(hit['x'],hit['y'],delay=25)
   page.wait_for_function(exp+".mode==='flight'&&"+exp+'.time>0',timeout=30000)
   for view in range(1,4):
    page.keyboard.press('v')
    page.wait_for_function("(i)=>window.kensingtonLookoutState().view===i",arg=view,timeout=16000)
    receipt['stages'].append(page.evaluate(exp));save()
   assert page.evaluate('window.kensingtonLookoutNative.request()')
   page.wait_for_function('window.kensingtonLookoutNative.result()',timeout=65000)
   capture=page.evaluate('window.kensingtonLookoutNative.result()');sample=capture['pose']
   assert sample['mode']=='flight' and sample['active'] and sample['view']==3 and sample['route']=='kensington-broadway-low'
   x,y,z=sample['airframe'];V=sample['inverse'];Z=V[2]*x+V[6]*y+V[10]*z+V[14]
   clearance=Z-sample['airframeRadiusM']
   assert clearance>=2.19 and abs(clearance-sample['marginM'])<2e-6
   events=page.evaluate('window.lookoutInputs');assert events==[[k,True,False]for k in ('start','KeyV','KeyV','KeyV')]
   assert 235<=sample['d']<257
   packet=capture['raster'];raw=base64.b64decode(packet.pop('rgba'),validate=True)
   assert len(raw)==W*Y*4 and min(raw[3::4])==255
   (O/'Lookout.rgba.gz').write_bytes(gzip.compress(raw,5,mtime=0))
   photo=O/'Lookout.png';Image.frombytes('RGBA',(W,Y),raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(photo)
   receipt.update(side=q.side,samePhysicalFrame=sample,airframeRearClearanceM=clearance,previewSHA256=H(photo.read_bytes()),
     nativeSHA256=H(raw),nativeDraw=packet,trustedInputs=events,pageErrors=errors,failedRequests=failed)
   assert not errors
   receipt['complete']=True;save()
  except Exception as e:
   receipt.update(failure=str(e),terminal=page.evaluate('window.kensingtonLookoutState?.()??null'),pageErrors=errors,failedRequests=failed);save();raise
print(json.dumps({'complete':True,'receipt':H((O/'receipt.json').read_bytes()),'side':q.side}))
