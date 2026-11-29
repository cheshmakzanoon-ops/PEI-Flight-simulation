import os,sys,json,re,base64,time,atexit,subprocess,hashlib,urllib.request,shutil
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
import numpy as np
c=Path(sys.argv[1]);port=sys.argv[2];out=c/'native';url='http://127.0.0.1:'+port;report={'errors':[],'poses':[]};save=lambda:(out/'receipt.json').write_text(json.dumps(report,indent=1)+'\n');sha=lambda b:hashlib.sha256(b).hexdigest()
out.mkdir(parents=True,exist_ok=True)
serv=subprocess.Popen([sys.executable,str(c/'qa/serve.py'),'--port',port],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);atexit.register(lambda:serv.terminate()if serv.poll()is None else None)
for _ in range(70):
 try:urllib.request.urlopen(url,timeout=1).read(1);break
 except OSError:time.sleep(.1)
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1120,'height':720},device_scale_factor=1,service_workers='block')
 def err(s):
  print('ERR',s,flush=True);report['errors'].append(str(s));save()
 p.on('pageerror',err);p.on('console',lambda m:err(m.text[:1200])if m.type=='error'else None);p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda r:(err('foreign '+r.request.url),r.abort()))
 p.goto(url+'/?departure=victoria-seaport&diagnostics',wait_until='domcontentloaded')
 try:
  p.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site==='victoria-seaport'",timeout=150000);p.get_by_role('button',name='Begin flight',exact=True).click()
  p.wait_for_function("s=>(window.__canopyState?.().tree?.mounted||window.__canopyState?.().tree?.broken)",arg=None,timeout=85000,polling=180)
  state=p.evaluate('window.__canopyState()');print('initial',state,flush=True);assert state['tree']['mounted']and state['vacant']
  first=None
  for idx,d in enumerate([0,58]):
   if first:p.wait_for_function('([x,z,m])=>{const s=window.__canopyState();return Math.hypot(x-s.x,z-s.z)>=m;}',arg=[*first,d],timeout=140000,polling=230)
   r=p.evaluate('window.__canopyFrame()');pse=r['pose'];first=first or [pse['x'],pse['z']];a={};qs=[];fr={}
   for name,g in r.pop('frames').items():
    raw=base64.b64decode(g.pop('image').split(',',1)[1]);im=np.array(Image.open(BytesIO(raw)).convert('RGBA'));a[name]=im;(out/f'{idx}-{name}.png').write_bytes(raw)
    q=g.pop('queue');qs.append(q);fr[name]=dict(**g,queueSHA=sha(json.dumps(q,separators=(',',':')).encode()),png=sha(raw),rgba=sha(im.tobytes()))
   assert all(q==qs[0]for q in qs);assert all(z['hits']==fr['ordinary']['hits']and z['owns']==fr['ordinary']['owns'] and z['walks']==fr['ordinary']['walks']for z in fr.values());assert len(fr['ordinary']['hits'])==1 and len(fr['ordinary']['owns'])==1 and fr['ordinary']['walks']==[['Victoria Seaport Museum · timber approach',420]]
   assert fr['ordinary']['calls']==fr['stock']['calls']+1 and fr['ordinary']['triangles']==fr['stock']['triangles']+fr['ordinary']['hits'][0][1]
   O,S=a['ordinary'],a['stock'];D=(O!=S).any(2);cg=(a['mask']!=a['green']).any(2);oldM=(a['museumStockPink']!=a['museumStockGreen']).any(2);newM=(a['museumNewPink']!=a['museumNewGreen']).any(2)
   H,W=D.shape;yv,xv=np.indices((H,W));pt=np.array(r['corners']);mn=np.floor(pt.min(0)[:2])-2;mx=np.ceil(pt.max(0)[:2])+2;box=(xv>=mn[0])&(xv<=mx[0])&(yv>=mn[1])&(yv<=mx[1]);Y,X=np.where(D);bbox=[int(X.min()),int(Y.min()),int(X.max()+1),int(Y.max()+1)]if len(Y)else None
   r['score']=dict(px=int(D.sum()),crown=int(cg.sum()),outsideCrown=int((D&~cg).sum()),outsidePrism=int((cg&~box).sum()),museumStock=int(oldM.sum()),museumNew=int(newM.sum()),museumMaskChanged=int((oldM^newM).sum()),changedProtectedMuseum=int((D&oldM).sum()),alpha=int(sum(np.sum(z[:,:,3]!=S[:,:,3])for z in a.values())),restore=bool(np.array_equal(O,a['restore'])),bbox=bbox);r['frames']=fr;report['poses'].append(r);save();print('pose',idx,r['score'],flush=True)
 except Exception as e:
  try:print('FAILstate',p.evaluate('window.__canopyState?.()'),flush=True)
  except:pass
  raise
 b.close()
