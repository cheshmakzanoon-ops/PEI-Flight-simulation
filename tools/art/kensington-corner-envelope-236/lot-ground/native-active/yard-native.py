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
assert json.loads((A/('YARD-TIME-GRANT-'+q.raster+'.json')).read_bytes())==identity
O=A/('YARD-TIME-NATIVE-'+q.raster);O.mkdir();(O/'CONSUMED.json').write_text(json.dumps(identity)+'\n')
receipt={**identity,'scope':'two-lot V3 ground material, actual pause, exact current neutral seal before any positive; no published gameplay', 'served':assets,'complete':False,'stages':[]}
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
  page.add_init_script("""window.kYardClicks=[];window.kYardKeys=[];
   document.addEventListener('keydown',e=>{if(e.code==='KeyP')window.kYardKeys.push([e.code,e.isTrusted,e.repeat]);},true);document.addEventListener('click',e=>{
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
    v3='window.islandAirKensingtonPilot.state()'
    page.wait_for_function(v3+".mode==='flight'&&"+v3+".view===3&&"+v3+".d>=235",timeout=90000)
    page.keyboard.press('p')
    page.wait_for_function(v3+".mode==='paused'&&"+v3+".view===3",timeout=30000)
    receipt['paused']=page.evaluate(v3)
    receipt['trustedPause']=page.evaluate('window.kYardKeys')
    assert receipt['trustedPause']==[['KeyP',True,False]];save()
    page.wait_for_function("""()=>['sealed','hold','closed'].includes(window.islandAirKensingtonLotGroundNeutral.state().phase)""",timeout=65000)
   state=page.evaluate(root+'.state()')
   if state['phase']=='sealed':
    seal=page.evaluate(root+'.seal()')
    assert seal and re.fullmatch(r'[a-f0-9-]{36}',seal['context'])
    receipt['seal']=seal
   def capture_state(st):
    receipt['native']=page.evaluate(root+'.receipt()');receipt['state']=st;receipt['errors']=errors;receipt['failedRequests']=failed
    for arm in st['knownPhases']:
     data=page.evaluate('(n)=>window.islandAirKensingtonLotGroundNeutral.raw(n)',arm)
     if data:
      b=base64.b64decode(data,validate=True);assert len(b)==W*Y*4
      f=arm+'.rgba.gz';(O/f).write_bytes(gzip.compress(b,5,mtime=0));receipt.setdefault('frames',{})[arm]={'file':f,'sha256':H(b)}
    save()
   capture_state(state)
   assert state['phase']=='sealed' and state['trustedDetailedBegin'] and state['zeroDraws']==1 and not state['everPositive']
   assert len(set(receipt['frames'][n]['sha256']for n in ['original','gain-zero','restore']))==1
   assert not errors and not failed
   receipt['clockPolicy']={'onlyScalar':'detailClock','currentMustBeMonotone':True,
     'maxSecondsDrift':260,'olderRawAndAllNonclockNativeStateMustMatch':True,
     'freshGainZeroSamePaintRequiredBeforeAnyPositive':True}
   receipt['awaitingIndependentTwoLotGroundOnly']=True;save()
   sealed_bytes=(O/'receipt.json').read_bytes();(O/'NEUTRAL-ONLY-SEALED.json').write_bytes(sealed_bytes)
   neutral=H(sealed_bytes)
   print(json.dumps({'awaitingIndependentTwoLotGround':True,'receipt':neutral,**seal}),flush=True)
   side=A/'TWO-LOT-TIME-INDEPENDENT-GO.json';end=time.monotonic()+260
   while not side.is_file() and time.monotonic()<end:time.sleep(.33)
   if not side.is_file():
    receipt['terminal']='No separately reviewed current V3 ground activation; no positive';save();raise SystemExit(4)
   packet=side.read_bytes();approval=json.loads(packet)
   assert approval['decision']=='run-two-lot-time-aware-ground-only' and approval['scope']=='two-lot-time-aware-ground-only'
   assert approval['context']==seal['context'] and approval['seal']==seal['seal'] and approval['neutralReceipt']==neutral
   grant={'scope':approval['scope'],**seal,'review':H(packet),'neutralReceipt':neutral}
   receipt['grantSHA256']=H(packet);receipt['awaitingIndependentTwoLotGroundOnly']=False;save()
   assert page.evaluate('(q)=>window.islandAirKensingtonLotGroundNeutral.authorize(q)',grant)
   page.wait_for_function("""()=>['complete','hold','closed'].includes(window.islandAirKensingtonLotGroundNeutral.state().phase)""",timeout=50000)
   state=page.evaluate(root+'.state()');capture_state(state)
   assert state['phase']=='complete' and state['everPositive'] and state['trustedDetailedBegin']
   n={s['label']:s for s in receipt['native']['stages']}
   assert n['gain-zero']['owner']['uniforms']['actualGain']==n['active-zero']['owner']['uniforms']['actualGain']==0
   assert n['finish']['owner']['uniforms']['actualGain']==n['repeat']['owner']['uniforms']['actualGain']==1
   assert receipt['frames']['active-zero']['sha256']==receipt['frames']['active-original']['sha256']==receipt['frames']['original']['sha256']==receipt['frames']['active-restore']['sha256']
   assert receipt['frames']['finish']['sha256']==receipt['frames']['repeat']['sha256']
   assert not errors and not failed
   receipt['complete']=True;save()
  except Exception as e:
   receipt['terminal']=page.evaluate(root+'?.state()??null');receipt['errors']=errors
   receipt['failedRequests']=failed;receipt['failure']=str(e);save()
   raise
print(json.dumps({'complete':True,'receipt':H((O/'receipt.json').read_bytes()),'onlyTwoLotGroundPositive':True}))
