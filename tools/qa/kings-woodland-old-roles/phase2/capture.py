"""Current original-only Kings QA; a failed visual threshold never preempts another locked view."""
from pathlib import Path
from io import BytesIO
import base64,datetime,json,os,re,sys,time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
from score import H,roles,apply
D=Path(__file__).resolve().parent.parent;O=Path(sys.argv[2]);O.mkdir();F=json.loads((D/'stock-source.json').read_bytes());pin=json.loads((D/'stock-static-pins.json').read_bytes());master=json.loads((D/'COMMON-STOCK-SELECTION.json').read_bytes());assert H((D/'COMMON-STOCK-SELECTION.json').read_bytes())=='6123e39a9f1ad01613564930e219ff92656ddb0b750f7e8600651d41181d4e47'
base='http://127.0.0.1:'+sys.argv[1];utc=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat();R={'scope':'four fixed genuine Kings stock Chase exposures, opposed old leaf roles only; zero donor or new runtime art','began':utc(),'base':F['base'],'gate':H((D/'GATE.md').read_bytes()),'authority':H((D/'COMMON-STOCK-SELECTION.json').read_bytes()),'frames':[],'errors':[],'scoringErrors':[],'complete':False,'pass':False};save=lambda:(O/'receipt.json').write_text(json.dumps(R,indent=2,allow_nan=False)+'\n');save()
with sync_playwright()as p:
 b=p.chromium.launch(executable_path=os.environ.get('PEI_CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304']);pg=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
 try:
  tx=[];pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda q:q.abort());pg.on('response',lambda q:tx.append(q)if q.url==base+'/art/canopy.webp'else None);pg.on('pageerror',lambda e:R['errors'].append(str(e)));pg.on('console',lambda e:print('BROWSER',e.text[:1400],flush=True)if e.type=='error'else None);pg.goto(base+'/?departure=kings-woodland-view',wait_until='domcontentloaded');pg.wait_for_function('window.kingsOldState?.()?.ready&&kingsOldState().mode==="dispatch"',timeout=160000);R['dispatch']=pg.evaluate('kingsOldState()');assert R['dispatch']['site']=='kings-woodland-view' and R['dispatch']['view']==0 and R['dispatch']['t']==0;pg.get_by_role('button',name='Begin flight',exact=True).click();pg.wait_for_function('kingsOldState()?.begin?.trusted===true&&kingsOldState().mode==="flight"',timeout=100000);R['begin']=pg.evaluate('kingsOldState().begin');R['beginUTC']=utc();save();print('TRUSTED',R['beginUTC'],flush=True);start=time.monotonic()
  for i in range(4):
   while True:
    t=pg.evaluate('kingsOldState()');assert not R['errors']and not t['fault']and time.monotonic()-start<1080,t
    if t['frames']>i:break
    time.sleep(.8)
   q=pg.evaluate('async i=>{const q=kingsOldFrames[i],f={...q,fields:await q.fields};delete f.arms;return f}',i);d=q['distanceM'];th=(R['frames'][-1]['d']+5)if i%2 else (120 if i==0 else 240);assert q['thresholdM']==th and 0<=d-th<=5.5;assert q['fields'][3:10]==pin['index-position-uv-shaders']and q['atlas']['uri']=='/art/canopy.webp'
   q['native']={};oldq=None
   for name in roles:
    shot=pg.evaluate('async([i,k])=>{const q=kingsOldFrames[i].arms.find(z=>z.name===k);return {...q,pixels:await q.pixels}}',[i,name]);data=base64.b64decode(shot.pop('png').split(',',1)[1]);img=np.asarray(Image.open(BytesIO(data)).convert('RGBA'));assert img.shape==(760,1200,4)and H(img[::-1].tobytes())==shot['pixels'];qr=shot.pop('queue');shot['queueSHA']=H(json.dumps(qr,separators=(',',':'),ensure_ascii=False).encode());shot['png']=H(data);shot['RGBA']=H(img.tobytes());out=O/f'{i}-{name}.png';dedup=O/f'{i}-old.png'
    if name!='old'and shot['png']==q['native']['old']['png']:os.link(dedup,out)
    else:out.write_bytes(data)
    if name=='old':oldq=qr
    q['native'][name]=shot
   q['queueOriginal']=oldq;assert q['name']==['primary-120','companion-120','primary-240','companion-240'][i];q['scored']=None
   try:q['scored']=apply(O,q,i,master)
   except Exception as exc:R['scoringErrors'].append([i,type(exc).__name__,str(exc)])
   path=O/(q['name']+'.json');path.write_text(json.dumps(q,separators=(',',':'),allow_nan=False)+'\n');R['frames'].append(dict(name=q['name'],d=d,actualTime=q['flight']['time'],pose=q['pose'],revision=q['sourceVersion'],metadata=H(path.read_bytes()),score=q['scored']));save();print('FROZEN FRAME',i,d,q['scored'],R['scoringErrors'],flush=True)
   pg.evaluate('i=>{for (const a of kingsOldFrames[i].arms)a.png=""}',i)
  assert tx and all(z.status==200 and not z.from_service_worker and H(z.body())==F['oldAtlasSHA'] for z in tx);R['atlasHTTP']={'count':len(tx),'status':200,'sha256':F['oldAtlasSHA'],'scope':'exact response on canonical same-origin sprite path; no service worker'};R['complete']=True
  if not R['scoringErrors']:
   scores=[f['score']for f in R['frames']];R['pairs']=[dict(primaries=scores[i]['legible'],companion=scores[i+1]['legible'],same=sorted(set(scores[i]['legible'])&set(scores[i+1]['legible'])))for i in(0,2)];R['pass']=all(s['correctScope'] for s in scores)and all(len(j['primaries'])>=4 and len(j['same'])>=2 for j in R['pairs'])
 except BaseException as ex:R['errors'].append(str(ex));raise
 finally:R['ended']=utc();save();b.close()
if not R['pass']:raise SystemExit(2)
