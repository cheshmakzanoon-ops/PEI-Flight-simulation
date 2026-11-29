"""Live two-pose input-free flight; exact true shader rollback and protected active landmark q03020 draw."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
from io import BytesIO
import numpy as np,json,sys,time,shutil,base64,re,os,hashlib
from score import score
D=Path(sys.argv[1]);D.mkdir(exist_ok=True);S=json.loads(Path(sys.argv[3]).read_bytes());url='http://127.0.0.1:'+sys.argv[2];sha=lambda b:hashlib.sha256(b).hexdigest()
R={'scope':'Distinct single genuine pilot right-bank approach, original neutral captures kept separately. Detached original r187 q03020 absolute vertex-ID prototype, 4 frozen roof/10 adjacent wall triangles, no changes to source geometry, material or normal gameplay. Two natural neutral Chase apertures of original current flight. True terrain, other submitted houses, tower four and coast retained.','frames':[],'errors':[]}
def save():(D/'receipt.json').write_text(json.dumps(R,indent=1)+'\n')
def err(m):R['errors'].append(str(m));save();print('ERROR',str(m)[:900],flush=True)
with sync_playwright()as pw:
 br=pw.chromium.launch(executable_path=os.getenv('PEI_CHROME')or shutil.which('chromium')or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 p=br.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block');p.set_default_timeout(195000)
 p.on('pageerror',err);p.on('console',lambda m:err(m.text)if m.type=='error'else None);p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda r:(err('foreign '+r.request.url),r.abort()))
 try:
  p.goto(url+'/?departure=seacow-head-coast',wait_until='domcontentloaded');p.wait_for_function('window.__hState&&(__hState().errors.length||(__hState().mode==="dispatch"&&__hState().detail===1&&__hState().detailAge>=.8&&__hState().lod===112&&__hState().local))');R['start']=p.evaluate('__hState()');save();print('READY',R['start'],flush=True);assert not R['start']['errors'];p.get_by_role('button',name='Begin flight',exact=True).click()
  p.wait_for_function('__hState().mode==="flight"&&__hState().t>=2.05556',polling='raf');p.keyboard.down('ArrowRight');k=p.evaluate('__hState().keyEvents');assert len(k)==1 and k[0]['trusted'];print('DOWN',k,flush=True);p.wait_for_function('t=>__hState().t>=t',arg=k[0]['t']+1.05556,polling='raf');p.keyboard.up('ArrowRight');print('UP',p.evaluate('__hState().keyEvents'),flush=True)
  for i in range(2):
   for n in range(1300):
    s=p.evaluate('__hState()');assert s['mode']=='flight' and not s['errors'] and not R['errors'],repr(s)
    if n%25==0:print('progress',round(s['t'],3),s['sourcePin'],s['captures'],flush=True)
    if s['captures']>i:break
    time.sleep(.5)
   assert s['captures']>i
   q=p.evaluate('i=>{let o=__hTakes[i];return {...o,frames:Object.fromEntries(Object.entries(o.frames).map(([k,x])=>[k,{...x,png:undefined}]))}}',i);cache={}
   for tag,fr in q['frames'].items():
    b=base64.b64decode(p.evaluate('([i,k])=>{let p=__hTakes[i].frames[k].png;delete __hTakes[i].frames[k].png;return p}',[i,tag]).split(',',1)[1]);out=D/f'{i}-{tag}.png';h=sha(b)
    if h in cache:os.link(cache[h],out)
    else:out.write_bytes(b);cache[h]=out
    fr.update(png=h,rgba=sha(Image.open(BytesIO(b)).convert('RGBA').tobytes()))
   q['score']=score(D,i,q,S);R['frames'].append(q);save();print('SCORED',i,q['score'],flush=True)
  R['travelM']=float(np.linalg.norm(np.array([R['frames'][0]['pose'][k]for k in ['x','y','z']])-np.array([R['frames'][1]['pose'][k]for k in ['x','y','z']])));R['end']=p.evaluate('__hState()');R['pass']=R['travelM']>=42 and all(q['score']['pass']for q in R['frames']);save();assert R['pass'], 'art or source gate did not qualify'
 except BaseException as e:
  err(e)
  try:R['last']=p.evaluate('__hState()');save()
  except:pass
  raise
 finally:br.close()
