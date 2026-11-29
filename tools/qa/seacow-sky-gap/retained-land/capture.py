"""Two genuine unsteered ordinary Seacow Head Chase stock frames and post-sort native owner coding. No authored bank shader."""
from playwright.sync_api import sync_playwright
import numpy as np,time,re,base64,hashlib,json,sys,os,shutil,traceback
from pathlib import Path
from PIL import Image
from io import BytesIO
D=Path(sys.argv[1]);url='http://127.0.0.1:'+sys.argv[2];D.mkdir(exist_ok=True);sha=lambda data:hashlib.sha256(data).hexdigest()
R={'scope':'Detached existing signed Seacow terrain, two original native apertures, no live/persistent materials or collision. Late depth=clear-only original colour using the exact two faces and unchanged comparison arms.','departure':'/?departure=seacow-head-coast','frames':[],'errors':[]}
def save(): (D/'receipt.json').write_text(json.dumps(R,indent=1)+'\n')
def png(x,n,ix):
 data=base64.b64decode(x.split(',',1)[1]);p=D/f'{ix}-{n}.png';match=next((k for k in D.glob(f'{ix}-*.png') if k!=p and k.stat().st_size==len(data) and sha(k.read_bytes())==sha(data)),None)
 if match:os.link(match,p)
 else:p.write_bytes(data)
 a=np.asarray(Image.open(BytesIO(data)).convert('RGBA'));return a,{'png':sha(data),'rgba':sha(a.tobytes())}

from score import score
def take(i,q):
 for name,x in q['frames'].items():
  _,h=png(x.pop('png'),name,i);x.update(h)
  if x.get('preBlend'):
   _,h=png(x['preBlend'],name+'-preBlend',i);x['preBlend']=h
 R['frames'].append(q);save();q['score']=score(D,i,q);save()
 print('frame',i,round(q['pose']['t'],4),str(q['score'])[:2400],flush=True)
with sync_playwright()as pw:
 br=pw.chromium.launch(executable_path=os.getenv('PEI_CHROME')or shutil.which('chromium')or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 p=br.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block');p.set_default_timeout(180000)
 def err(x):R['errors'].append(str(x));save();print('ERROR',str(x)[:1200],flush=True)
 p.on('pageerror',err);p.on('console',lambda m:err(m.text)if m.type=='error'else None);p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda r:(err('foreign '+r.request.url),r.abort()))
 try:
  p.goto(url+R['departure'],wait_until='domcontentloaded')
  p.wait_for_function('window.__scState && (__scState().errors.length || (__scState().mode==="dispatch" && __scState().registered && __scState().detail===1&&__scState().detailClock>=.8&&__scState().lod===112))')
  R['start']=p.evaluate('__scState()');R['pins']=p.evaluate('__scPins');save();print('READY',R['start'],R['pins'],flush=True);assert not R['start']['errors'] and not R['errors'];p.get_by_role('button',name='Begin flight',exact=True).click()
  for i in [0,1]:
   for j in range(900):
    st=p.evaluate('({t:__scState().t,mode:__scState().mode,registered:__scState().registered,flight:__scState().status,frames:__scState().captures,tower:__scState().tower,errors:__scState().errors})')
    if j%20==0:print('t',st,flush=True)
    assert not st['errors'] and not R['errors'] and st['mode']=='flight',str(st)
    if st['frames']>i:break
    time.sleep(.6)
   assert st['frames']>i
   take(i,p.evaluate('i=>__scTakes[i]',i))
  R['strictBoth']=len(R['frames'])==2 and all(q['score']['passedTightScope']for q in R['frames']);R['end']=p.evaluate('__scState()');save();assert not R['errors']
 except BaseException as e:
  err(e)
  try:R['last']=p.evaluate('__scState()');save()
  except:pass
  raise
 finally:br.close()
