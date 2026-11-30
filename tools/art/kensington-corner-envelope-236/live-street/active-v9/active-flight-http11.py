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
assert json.loads((A/'HTTP11-INITIAL-GRANT.json').read_bytes())==identity
O=A/'HTTP11-NATIVE';O.mkdir();(O/'CONSUMED.json').write_text(json.dumps(identity)+'\n')
receipt={**identity,'scope':'private original/road/verge/both/repeat/restored under a fresh in-context neutral approval', 'served':assets,'complete':False,'stages':[]}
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

  page.add_init_script("""document.addEventListener('click',e=>{
   if(e.target?.closest?.('#dispatch #start'))window.__genuineStreetBegin={trusted:e.isTrusted,id:'start'};
  },true);window.__genuineStreetViews=[];document.addEventListener('keydown',e=>{
   if(e.code==='KeyV')window.__genuineStreetViews.push({key:e.code,trusted:e.isTrusted,repeat:e.repeat,
    before:window.islandAirKensingtonStreetNeutral?.status()});
  },true)""")
  u=base+'?departure=kensington-broadway-low&kensingtonStreetLiveStudy=2&sceneryObserver&diagnostics'
  root='window.islandAirKensingtonStreetNeutral'
  expr=root+'.status()'
  try:
   assert page.goto(u,wait_until='domcontentloaded').status==200
   page.wait_for_function(root,timeout=85000)
   page.wait_for_function(expr+".mode==='dispatch'&&"+expr+".warm?.state==='idle'",timeout=85000)
   old=page.evaluate(expr);receipt['stages'].append(old);save()
   mark=page.locator('#dispatch #start')
   assert mark.is_visible() and mark.is_enabled()
   mark.evaluate("(el)=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
   hit=mark.evaluate("(el)=>{const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,ok:el.contains(document.elementFromPoint(x,y))}}")
   assert hit['ok'] and page.evaluate(root+'.request()')
   page.mouse.click(hit['x'],hit['y'],delay=25)
   page.wait_for_function(expr+".mode==='flight'&&"+expr+'.time>0',timeout=20000)
   assert page.evaluate('window.__genuineStreetBegin')=={'trusted':True,'id':'start'}
   receipt['stages'].append({'trustedStart':True,**page.evaluate(expr)});save()
   for i in range(1,4):
    prior=page.evaluate(expr)
    page.keyboard.press('v')
    page.wait_for_function("(a)=>{const q=window.islandAirKensingtonStreetNeutral.status();return q.view===a.view&&q.time>a.t;}",
     arg={'view':i,'t':prior['time']},timeout=12000)
    actual=page.evaluate(expr)
    assert actual['mode']=='flight' and actual['d']<200
    receipt['stages'].append(actual);save()
   keys=page.evaluate('window.__genuineStreetViews')
   assert len(keys)==3 and all(x['trusted'] and not x['repeat'] and x['before']['view']==i for i,x in enumerate(keys))
   receipt['trustedViews']=keys;save()
   page.wait_for_function("['held','evidence-only'].includes("+expr+".warm?.state)",timeout=80000)
   terminal=page.evaluate(expr)
   assert terminal['warm']['state']=='evidence-only',terminal
   page.keyboard.press('p')
   page.wait_for_function(expr+".mode==='paused'&&"+expr+'.view===3',timeout=10000)
   pause=page.evaluate(expr);assert 235<=pause['d']<295
   sealed=page.evaluate(root+'.freeze()')
   assert sealed and re.fullmatch(r'[0-9a-f-]{36}',sealed['context'])
   assert H(sealed['fingerprint'].encode())==sealed['poseSHA256']
   receipt['paused']=pause;receipt['sealedContext']=sealed
   receipt['warmTerminal']=terminal
   receipt['host']=page.evaluate(root+'.receipt()')
   receipt['errors']=errors;receipt['failedRequests']=failed;receipt['watchedFinished']=accepted;receipt['transportTimeline']={'server':servedWatch,'browser':browserWatch};receipt['coldRaw']={}
   for n in ('original','zero-road','zero-ground','restored'):
    q=page.evaluate('(n)=>'+root+'.raw(n)',n)
    if q is None:continue
    b=base64.b64decode(q,validate=True);assert len(b)==W*Y*4
    dst=O/('cold-'+n+'.rgba.gz')
    if n!='original' and H(b)==receipt['coldRaw']['original']:
     dst.hardlink_to(O/'cold-original.rgba.gz')
    else:dst.write_bytes(gzip.compress(b,5,mtime=0))
    receipt['coldRaw'][n]=H(b)
   save()
   assert not errors and not failed and terminal['warm']['state']=='evidence-only',(terminal,errors,failed)
   assert terminal['warm']['witness']==0 and terminal['warm']['artSubmitted'] is False
   assert len(receipt['coldRaw'])==4 and len(set(receipt['coldRaw'].values()))==1
   receipt['awaitingIndependentLiveResult']=True;save()
   approval=A/'HTTP11-CURRENT-RECEIPT-GO.json'
   for _ in range(120):
    if approval.is_file():break
    if page.is_closed():raise RuntimeError('fresh physical renderer closed during review')
    page.wait_for_timeout(1000)
   else:raise RuntimeError('fresh in-context result remained neutral; no independent authorization')
   permit=json.loads(approval.read_bytes())
   assert permit.keys()=={'source','build','observer','receiptSHA256','review','lanes','context','poseSHA256'}
   assert all(permit[x]==identity[x]for x in ('source','build','observer'))
   assert permit['receiptSHA256']==receipt['host']['receiptSHA256'] and permit['lanes']==['road','ground']
   assert re.fullmatch('[0-9a-f]{64}',permit['review'])
   assert all(permit[k]==sealed[k]for k in ('context','poseSHA256','receiptSHA256'))
   decision=(A/'HTTP11-REVIEWER-SIDECAR.json').read_bytes();assert H(decision)==permit['review']
   independent=json.loads(decision)
   assert independent['decision']=='one-private-positive-material-batch' and independent['coldRaw']==receipt['coldRaw']
   assert all(independent[k]==permit[k]for k in ('source','build','observer','receiptSHA256','context','poseSHA256','lanes'))

   assert page.evaluate('(x)=>'+root+'.grant(x)',{x:permit[x]for x in ('receiptSHA256','review','lanes','context','poseSHA256')})
   receipt['independentGrant']=permit;save()
   page.wait_for_function(root+'.visual()',timeout=20000)
   vis=page.evaluate(root+'.visual()')
   for name,row in vis.get('raw',{}).items():
    b=base64.b64decode(row.pop('rgba'),validate=True);assert len(b)==W*Y*4
    row['rawSHA']=H(b)
    out=O/(name+'.rgba.gz')
    old=next((p for p,r in vis['raw'].items() if p!=name and r.get('rawSHA')==H(b) and (O/(p+'.rgba.gz')).is_file()),None)
    if old:out.hardlink_to(O/(old+'.rgba.gz'))
    else:out.write_bytes(gzip.compress(b,5,mtime=0))
   receipt['visual']=vis;save()
   assert not errors and not failed and vis.get('exact') and not vis.get('error')
   assert vis['liveReceipt']==receipt['host']['receiptSHA256'] and vis['context']==sealed['context'] and vis['poseSHA256']==sealed['poseSHA256']
   assert all(vis['raw'][n]['rawSHA']!=vis['raw']['original']['rawSHA'] for n in ('road','verge','both'))
   receipt['complete']=True;save()
  except Exception as e:
   receipt['errors']=errors;receipt['failedRequests']=failed;receipt['watchedFinished']=accepted;receipt['transportTimeline']={'server':servedWatch,'browser':browserWatch};receipt['failure']=str(e)
   receipt['terminal']=page.evaluate('window.islandAirKensingtonStreetNeutral?.status()??null');save()
   raise
print(json.dumps({'complete':True,'receipt':H((O/'receipt.json').read_bytes())}))
