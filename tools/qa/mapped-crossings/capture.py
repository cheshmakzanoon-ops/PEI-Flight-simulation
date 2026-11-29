import json,pathlib,sys,time,os,shutil,subprocess,atexit,hashlib,base64,re
from io import BytesIO
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright
D=pathlib.Path(__file__).resolve().parent.parent;O=D/'native';O.mkdir(exist_ok=True);port=int(os.environ.get('PEI_PORT','4775'));url=f'http://127.0.0.1:{port}';sha=lambda a:hashlib.sha256(a).hexdigest()
server=subprocess.Popen([sys.executable,str(D/'qa/serve.py'),'--port',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);atexit.register(lambda:server.terminate()if server.poll()is None else None)
import urllib.request
for i in range(80):
 try:urllib.request.urlopen(url,timeout=.5).read(1);break
 except OSError:time.sleep(.1)
R={'captures':[],'errors':[],'controls':[]};save=lambda:(O/'receipt.json').write_text(json.dumps(R,indent=1)+'\n')
def image(a):
 b=base64.b64decode(a.split(',',1)[1]);return b,np.array(Image.open(BytesIO(b)).convert('RGBA'))
def measure(raw,prefix):
 actual,ordinary=image(raw.pop('ordinary'));ledger={};images={}
 for k,d in raw.pop('frames').items():
  a,m=image(d.pop('png'));images[k]=m;d['queue']=sha(json.dumps(d['queue'],separators=(',',':')).encode());ledger[k]={**d,'png':sha(a),'rgba':sha(m.tobytes())}
  if k in ('native','stock','pink','green')or (k=='restored'and ledger[k]['png']!=ledger['native']['png']):(O/f'{prefix}-{k}.png').write_bytes(a)
 if sha(actual)!=ledger['native']['png']:(O/f'{prefix}-ordinary.png').write_bytes(actual)
 shape=ordinary.shape;a=images['native'];b=images['stock'];forced=images['pink'];guard=np.any(forced!=images['green'],2);diff=np.max(abs(a.astype(np.int16)[:,:,:3]-b[:,:,:3].astype(np.int16)),2);optical=diff>0;outside=optical&~guard;bound=np.zeros_like(guard);observed=[];cvt=lambda p:np.array(p,float)
 for p in raw['projected']:
  q=cvt(p['corners'])
  if not np.all((q[:,2]>-1)&(q[:,2]<1)):continue
  x,y=np.floor(np.min(q[:,:2],0)-3).astype(int);u,v=np.ceil(np.max(q[:,:2],0)+3).astype(int);q0=(max(x,0),max(y,0));q1=(min(u+1,shape[1]),min(v+1,shape[0]));x,y=q0;u,v=q1
  if u<=x or v<=y:continue
  bound[y:v,x:u]=True;n=int(optical[y:v,x:u].sum());observed.append([p['way'],p['style'],int(x),int(y),int(u),int(v),n])
 raw.update(ordinary={'png':sha(actual),'rgba':sha(ordinary.tobytes())},frames=ledger,proof={'dimensions':[shape[1],shape[0]],'nativeEqualsActual':np.array_equal(a,ordinary),'restored':np.array_equal(a,images['restored']),'alpha':all(np.array_equal(a[:,:,3],p[:,:,3])for p in images.values()),'queue':len({v['queue']for v in ledger.values()})==1,'calls':len({(v['calls'],v['tri'])for v in ledger.values()})==1,'changed':int(optical.sum()),'changedGT2':int(np.sum(diff>2)),'guard':int(guard.sum()),'outsideGuard':int(outside.sum()),'outsideGeography':int((optical&~bound).sum()),'diagnosticOutsideGeography':int((guard&~bound).sum()),'max':int(diff.max()),'visibleBounds':observed})
 print(prefix,raw['pose'],raw['proof'],flush=True);R['captures'].append(raw);save()
 assert raw['proof']['nativeEqualsActual']and raw['proof']['restored']and raw['proof']['alpha']and raw['proof']['queue']and raw['proof']['calls']and not raw['proof']['outsideGuard']and not raw['proof']['outsideGeography']and not raw['proof']['diagnosticOutsideGeography'],'scope!'
with sync_playwright()as pw:
 def launch():return pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 for site,times in [('charlottetown-north-roofs',[.18,1.58]),('spinnakers-low',[7.55,8.95]),('hunter-river-trail',[9.85,10.85])]:
  if os.environ.get('PEI_ROUTE')and os.environ.get('PEI_ROUTE')!=site:continue
  br=launch()
  page=br.new_page(viewport={'width':1080,'height':640}if site=='charlottetown-north-roofs'else{'width':540,'height':320},device_scale_factor=1,service_workers='block');page.set_default_timeout(240000)
  def error(x):
   R['errors'].append(str(x));save();print('ERROR',str(x)[:1000],flush=True)
  page.on('pageerror',error);page.on('console',lambda m:error(m.text)if m.type=='error'else None);page.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda r:(error('foreign request '+r.request.url),r.abort()))
  page.goto(f'{url}/?departure='+site,wait_until='domcontentloaded');print('loading',site,flush=True)
  try:page.wait_for_function('v=>{const t=window.__walkStatus?.();return t?.mode==="dispatch"&&t.site===v&&t?.ready&&Object.keys(t.marked).length>0;}',arg=site,timeout=110000)
  except Exception:
   print('preflight',page.evaluate('window.__walkStatus?.()'),page.locator('body').inner_text()[:360],flush=True);raise
  page.get_by_role('button',name='Begin flight',exact=True).click();page.wait_for_function('window.__walkStatus?.().mode==="flight"');print('flight',page.evaluate('window.__walkStatus()'),flush=True)
  if site=='spinnakers-low':
   R['controls'].append({'site':site,'key':'ArrowRight','downBefore':page.evaluate('window.__walkStatus().t')});page.keyboard.down('ArrowRight');page.wait_for_function('window.__walkStatus().t>=2.0',timeout=240000);R['controls'][-1]['upBefore']=page.evaluate('window.__walkStatus().t');page.keyboard.up('ArrowRight');save()
  if site=='hunter-river-trail':
   R['controls'].append({'site':site,'key':'ArrowLeft','downBefore':page.evaluate('window.__walkStatus().t')});page.keyboard.down('ArrowLeft');page.wait_for_function('window.__walkStatus().t>=9',timeout=240000);R['controls'][-1]['upBefore']=page.evaluate('window.__walkStatus().t');page.keyboard.up('ArrowLeft');save()
  for i,t in enumerate(times):
   if i==0 and site!='charlottetown-north-roofs':
    page.wait_for_function('v=>window.__walkStatus().t>=v',arg=t-.7,timeout=240000);page.set_viewport_size({'width':1080,'height':640})
   page.wait_for_function('v=>window.__walkStatus().t>=v',arg=t,timeout=240000)
   res=page.evaluate('window.__walkNext()');measure(res,site+'-'+str(i))
  page.close();br.close()
