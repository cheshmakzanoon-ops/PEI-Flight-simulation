from pathlib import Path
import os,sys,json,time,base64,hashlib,re
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright
from io import BytesIO
v=Path(sys.argv[1]);port=sys.argv[2];url='http://127.0.0.1:'+port;out=v/(sys.argv[3]if len(sys.argv)>3 else 'native');out.mkdir(exist_ok=True);report={'errors':[],'poses':[]};store=lambda:(out/'receipt.json').write_text(json.dumps(report,indent=1)+'\n');sha=lambda b:hashlib.sha256(b).hexdigest()
# Launch the local fixture in the same network namespace as its browser.
import urllib.request,subprocess,atexit
try: urllib.request.urlopen(url+'/',timeout=1).read(1)
except OSError:
 agent=subprocess.Popen([sys.executable,str(v/'qa/serve.py'),'--port',port],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 atexit.register(lambda:agent.terminate()if agent.poll()is None else None)
 for _ in range(75):
  try: urllib.request.urlopen(url+'/',timeout=1).read(1);break
  except OSError:time.sleep(.12)
 else: raise RuntimeError('local native fixture')
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1120,'height':720},device_scale_factor=1,service_workers='block')
 def err(x):report['errors'].append(str(x));store();print('ERR',x,flush=True)
 p.on('console',lambda m:err(m.text[:1200])if m.type=='error'else None);p.on('pageerror',err);p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda r:(err('external request '+r.request.url),r.abort()))
 p.goto(url+'/?departure=victoria-seaport&diagnostics',wait_until='domcontentloaded')
 try:
  p.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site==='victoria-seaport'",timeout=120000)
  p.get_by_role('button',name='Begin flight',exact=True).click();p.wait_for_function("window.__victoriaReady?.().active==='flight'&&window.__victoriaReady().state?.mounted",timeout=65000,polling=150)
  first=None
  for i,distance in enumerate([0,57,105]):
   if first:p.wait_for_function('([x,z,n])=>{let a=window.__victoriaReady();return Math.hypot(a.x-x,a.z-z)>=n;}',arg=[*first,distance],timeout=95000,polling=200)
   live=p.evaluate('window.__victoriaReady()');assert live.get('vacancy') is True; r=p.evaluate('window.__victoriaFrame()');r['live']=live;pose=r['pose'];first=first or[pose['x'],pose['z']];imgs={};queues=[];compact={}
   for name,f in r.pop('frames').items():
    raw=base64.b64decode(f.pop('image').split(',',1)[1]);im=np.asarray(Image.open(BytesIO(raw)).convert('RGBA'));imgs[name]=im;(out/(str(i)+'-'+name+'.png')).write_bytes(raw);q=f.pop('queue');queues.append(q);compact[name]={**f,'queueSHA256':sha(json.dumps(q,separators=(',',':')).encode()),'pngSHA256':sha(raw),'rgbaSHA256':sha(im.tobytes())}
   assert all(q==queues[0]for q in queues);O,S=imgs['ordinary'],imgs['stock'];D=(O!=S).any(2);mask=(imgs['mask']!=imgs['green']).any(2);h,w=D.shape;y,x=np.indices((h,w));lo=np.floor(np.min(r['hull'],0)[:2])-2;hi=np.ceil(np.max(r['hull'],0)[:2])+2;valid=(x>=lo[0])&(x<=hi[0])&(y>=lo[1])&(y<=hi[1]);Y,X=np.where(D);box=[int(X.min()),int(Y.min()),int(X.max()+1),int(Y.max()+1)]if len(Y)else None
   sc=dict(pixels=int(D.sum()),beyondMask=int((D&~mask).sum()),beyondPrism=int((D&~valid).sum()),guardOutside=int((mask&~valid).sum()),markerArea=int(mask.sum()),alphaDiff=sum(int(np.sum(im[:,:,3]!=S[:,:,3]))for im in imgs.values()),restore=bool(np.array_equal(O,imgs['restore'])),bbox=box)
   r['score']=sc;r['frames']=compact;report['poses'].append(r);store();print('native',i,pose['t'],sc,flush=True)
  b.close()
 except Exception as e:
  try:print('state',p.evaluate('window.__victoriaReady?.()'),p.evaluate('window.islandAirDiagnostics?.site'),flush=True)
  except: pass
  raise
