"""Local application probe only: exact asset server, real Dispatch and pilot input."""
from pathlib import Path
import argparse,base64,gzip,hashlib,http.server,json,mimetypes,re,subprocess,threading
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
source,_=manifest(A/'SOURCE-RUNTIME.sha256');build,b=manifest(A/'BUILD.sha256')
assert b['pilot/broadway-236-corner-flight-lod1.glb']=='d9fbb529b4504568c30731c5217a96204fbfc661d351a9e129fc5affd54ded8f'
files={n.removeprefix('dist/'):(A/n).read_bytes()for n in b}
original=subprocess.check_output(['git','-C',str(C),'ls-files','-z','public']).decode().strip('\0').split('\0')
for o in original:
 n=o.removeprefix('public/')
 assert n not in files and (C/o).is_file()and (C/o).resolve().is_relative_to(C/'public')
 files[n]=(C/o).read_bytes()
assets={n:H(v)for n,v in sorted(files.items())};served=H(json.dumps(assets,sort_keys=True).encode())
identity={'raster':q.raster,'source':source,'build':build,'assets':served,'observer':H(Path(__file__).read_bytes()),'browser':H(q.chrome.read_bytes())}
if q.dry:print(json.dumps(identity));raise SystemExit
assert json.loads((A/('YARD-NEUTRAL-GRANT-'+q.raster+'.json')).read_bytes())==identity
O=A/('YARD-NEUTRAL-NATIVE-'+q.raster);O.mkdir();(O/'CONSUMED.json').write_text(json.dumps(identity)+'\n')
receipt={**identity,'scope':'two-lot V3 ground-material gain-zero only; same accepted authored building group, no published gameplay', 'served':assets,'complete':False,'stages':[]}
def save():
 tmp=O/'receipt.next';tmp.write_text(json.dumps(receipt,indent=2,allow_nan=False)+'\n');tmp.replace(O/'receipt.json')
save()
class Handler(http.server.BaseHTTPRequestHandler):
 protocol_version="HTTP/1.1"
 def log_message(self,*_):pass
 def do_GET(self):
  path=urlsplit(self.path).path.removeprefix('/') or 'index.html'
  if path not in files:self.send_error(404);return
  data=files[path];r=self.headers.get('Range');status=200;lo=0;hi=len(data)-1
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
  try:self.wfile.write(data[lo:hi+1])
  except (BrokenPipeError,ConnectionResetError):pass
root='window.islandAirKensingtonLotGroundNeutral'
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)as service,sync_playwright()as p:
 threading.Thread(target=service.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{service.server_port}/'
 with p.chromium.launch(executable_path=str(q.chrome),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as c:
  con=c.new_context(viewport={'width':W,'height':Y},device_scale_factor=1,service_workers='block')
  con.route(re.compile(r'^(?!(?:'+re.escape(base)+r'|blob:'+re.escape(base)+r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$)).+'),lambda b:b.abort())
  page=con.new_page();errors=[];failed=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('requestfailed',lambda r:failed.append({'path':urlsplit(r.url).path,'cause':r.failure}))
  page.add_init_script("""window.kYardClicks=[];document.addEventListener('click',e=>{
     if(e.target?.closest?.('#dispatch #kensington-preview-begin'))window.kYardClicks.push({trusted:e.isTrusted,id:'kensington-preview-begin'});
    },true);""")
  try:
   u=base+'?departure=kensington-broadway-low&kensingtonEnvelope=1&sceneryObserver&diagnostics'
   assert page.goto(u,wait_until='domcontentloaded').status==200
   hit=page.wait_for_function("""()=>{
     const q=window.islandAirKensingtonPilot?.state(),b=document.querySelector('#dispatch #kensington-preview-begin');
     if(!q||!window.islandAirKensingtonLotGroundNeutral||q.phase!=='ready'||q.ground!=='ready'||q.mode!=='dispatch'||
     q.route!=='kensington-broadway-low'||q.selected!==q.route||q.simTime||!b||b.hidden||b.disabled)return;
     b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
     if(b.contains(document.elementFromPoint(x,y)))return {x,y,q};
   }""",timeout=90000).json_value()
   receipt['dispatch']=hit['q'];save()
   assert page.evaluate(root+'.prepare()')
   stage=page.wait_for_function("""()=>{const a=window.islandAirKensingtonLotGroundNeutral.state();return ['ready','hold'].includes(a.phase)&&a;}""",timeout=45000).json_value()
   receipt['coldStage']=stage;save()
   if stage['phase']=='ready':
    assert page.evaluate(root+'.arm()')
    page.mouse.click(hit['x'],hit['y'],delay=25)
    receipt['trustedClicks']=page.evaluate('window.kYardClicks')
    assert receipt['trustedClicks']==[{'trusted':True,'id':'kensington-preview-begin'}]
    page.wait_for_function("""()=>['complete','hold','closed'].includes(window.islandAirKensingtonLotGroundNeutral.state().phase)""",timeout=80000)
   state=page.evaluate(root+'.state()')
   t=page.evaluate(root+'.receipt()')
   receipt['native']=t;receipt['state']=state;receipt['errors']=errors;receipt['failedRequests']=failed;save()
   for arm in state['knownPhases']:
    data=page.evaluate('(n)=>window.islandAirKensingtonLotGroundNeutral.raw(n)',arm)
    if data:
     b=base64.b64decode(data,validate=True);assert len(b)==W*Y*4
     f=arm+'.rgba.gz';(O/f).write_bytes(gzip.compress(b,5,mtime=0));receipt.setdefault('frames',{})[arm]={'file':f,'sha256':H(b)}
    stages=page.evaluate('(n)=>window.islandAirKensingtonLotGroundNeutral.nativeSource(n)',arm)
    if stages:
     receipt.setdefault('programSources',{})[arm]={}
     for name,v in stages.items():
      f=arm+'-'+name+'.glsl';(O/f).write_text(v);receipt['programSources'][arm][name]={'file':f,'sha256':H(v.encode())}
   assert state['phase']=='complete' and state['trustedDetailedBegin'] and state['zeroDraws']==1 and not state['everPositive']
   assert not errors and not failed
   receipt['complete']=True;save()
  except Exception as e:
   receipt['terminal']=page.evaluate(root+'?.state()??null');receipt['errors']=errors
   receipt['failedRequests']=failed;receipt['failure']=str(e);save()
   raise
print(json.dumps({'complete':True,'receipt':H((O/'receipt.json').read_bytes()),'noPositive':True}))
