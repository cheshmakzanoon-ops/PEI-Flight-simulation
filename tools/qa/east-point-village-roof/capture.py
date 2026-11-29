from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import numpy as np,json,base64,os,hashlib,re,shutil,sys,time
U=sys.argv[1].rstrip('/');D=Path(sys.argv[2]);D.mkdir(exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest();R={'route':U+'/?departure=east-light','frames':[],'errors':[]};save=lambda:(D/'receipt.json').write_text(json.dumps(R,indent=1)+'\n')
def decode(s):
 b=base64.b64decode(s.split(',',1)[1]);return b,np.array(Image.open(BytesIO(b)).convert('RGBA'))
def score(f,idx,origin):
 frames=f.pop('frames');o=f.pop('ordinary');o,oi=decode(o);im={};old=None;st={}
 h,w=oi.shape[:2]
 for n,v in frames.items():
  b,a=decode(v.pop('png'));im[n]=a;q=v.pop('q');qs=sha(json.dumps(q,separators=(',',':')).encode());st[n]={'png':sha(b),'rgba':sha(a.tobytes()),'q':qs,**v}
  if n not in ('oldRestore','newRestore'):(D/f'{idx}-{n}.png').write_bytes(b)
 assert all(np.array_equal(v[:,:,3],oi[:,:,3]) for v in im.values()) and np.array_equal(oi,im['new']) and np.array_equal(im['old'],im['oldRestore']) and np.array_equal(oi,im['newRestore'])
 assert len({t['q']for t in st.values()})==1 and len({t['draws']for t in st.values()})==1 and all(t['n']==1 for t in st.values())
 assert all(t['tri']==st['new']['tri']-(34 if n.startswith('old')else 0) for n,t in st.items())
 de=abs(im['old'][:,:,:3].astype('i2')-im['new'][:,:,:3].astype('i2')).max(2);chg=de>0;mk=lambda a,b:(im[a][:,:,:3]!=im[b][:,:,:3]).any(2);m=mk('oldA','oldB')|mk('newA','newB');bds=f.pop('projected');boxes=[]
 for group in bds:
  nd=np.array(group);pixels=np.c_[.5*w*(1+nd[:,0]),.5*h*(1-nd[:,1])];box=[*np.floor(pixels.min(0)-2).astype(int),*np.ceil(pixels.max(0)+2).astype(int)];boxes.append(list(map(int,box)))
 union=np.zeros_like(m)
 for l,t,r,b in boxes[1:]:
  if r>=0 and b>=0 and l<w and t<h:union[max(0,t):min(h,b+1),max(0,l):min(w,r+1)]=True
 def marked(n,idx):
  v=im[n+'A'][:,:,:3].astype('i2')-im[n+'B'][:,:,:3].astype('i2');return v[:,:,2]>0 if idx==0 else v[:,:,2]<0
 def full(n,idx):
  a,b=([255,0,255],[0,255,0])if idx==0 else([255,255,0],[0,0,255]);return(im[n+'A'][:,:,:3]==a).all(2)&(im[n+'B'][:,:,:3]==b).all(2)
 s={'changed':int(chg.sum()),'gt2':int((de>2).sum()),'max':int(de.max()),'outsideOwners':int((chg&~m).sum()),'outsideBoxes':int((chg&~union).sum()),'guardsOutsideBoxes':int((m&~union).sum()),'roles':[],'boxes':boxes}
 for k in range(2):
  marks=marked('old',k)|marked('new',k);lo=full('oldLow',k)&full('newLow',k);s['roles'].append({'row':48+k,'supportedChange':int((chg&marks).sum()),'supportedGt2':int(((de>2)&marks).sum()),'mutualOpaqueBelowEave':int(lo.sum()),'belowChanged':int((lo&chg).sum()),'belowGt2':int(((de>2)&lo).sum()),'belowMax':int(de[lo].max())if lo.any()else 0})
 f.update(travel=float(np.hypot(f['pose']['x']-origin['x'],f['pose']['z']-origin['z'])),score=s,frames=st,ordinary={'png':sha(o),'rgba':sha(oi.tobytes())});R['frames'].append(f);save();print('FRAME',idx,round(f['travel'],2),s,flush=True)
 assert s['outsideOwners']==s['outsideBoxes']==s['guardsOutsideBoxes']==0
 if idx<2:assert s['roles'][0]['supportedChange']==0 and s['roles'][1]['supportedGt2']>20
 else:assert s['changed']==0
with sync_playwright()as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304']);p=br.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block');p.set_default_timeout(100000)
 def err(m):R['errors'].append(str(m));print('ERROR',str(m)[:800],flush=True);save()
 p.on('pageerror',err);p.on('console',lambda m:err(m.text)if m.type=='error'else None);p.route(re.compile(r'^(?!'+re.escape(U)+r'/)https?://'),lambda q:(err('foreign '+q.request.url),q.abort()));hold=[];p.route(re.compile(r'/east-roof-standard-[^/]+\.js$'),lambda rq:hold.append(rq));p.goto(R['route'],wait_until='domcontentloaded')
 p.wait_for_function('window.__erState?.().mode==="dispatch"&&window.__erState().site==="east-light"&&window.__erState().count===11988',timeout=110000)
 R['stock']=p.evaluate('window.__erPin()');save()
 for _ in range(160):
  if hold:break
  p.wait_for_timeout(40)
 print('DELAY',len(hold),p.evaluate('window.__erState()'),flush=True);assert len(hold)==1
 R['delayed']=p.evaluate('window.__erDelayed()');assert R['delayed']['count']==11988 and R['delayed']['drawn']==1 and not R['delayed']['state']['promoted'];hold[0].continue_();save()
 try:p.wait_for_function('window.__erState().promoted',timeout=15000)
 except Exception:print('not installed',p.evaluate('window.__erState()'),R['stock'],flush=True);raise
 assert p.evaluate('window.__erPrep()');R['seals']=p.evaluate('window.__erSeals');save();origin=p.evaluate('window.__erState()');p.get_by_role('button',name='Begin flight',exact=True).click();p.wait_for_function('window.__erState().mode==="flight"&&window.__erState().view==="Chase"')
 for i,d in enumerate([250,285,440]):
  p.wait_for_function('([x,z,d])=>{const a=window.__erState();return Math.hypot(x-a.x,z-a.z)>=d}',arg=[origin['x'],origin['z'],d],timeout=150000);score(p.evaluate('window.__erNext()'),i,origin)
 assert not R['errors'];br.close();print('completed',flush=True)
