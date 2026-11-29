"""Detached original only: four true neutral Chase poses, no camera/physics control and no diagnostic draw."""
from pathlib import Path
from io import BytesIO
import base64,datetime,hashlib,json,os,re,sys,time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent.parent;O=Path(sys.argv[2]);O.mkdir();F=json.loads((D/'stock-source.json').read_bytes());base='http://127.0.0.1:'+sys.argv[1];H=lambda b:hashlib.sha256(b).hexdigest();utc=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat();R={'scope':'existing Kings unchanged Standard Chase: unmodified oldest draw, no selection or visual qualification','began':utc(),'base':F['base'],'prelock':H((D/'PRELOCK.md').read_bytes()),'phase':'stock-collection','frames':[],'errors':[],'complete':False};save=lambda:(O/'receipt.json').write_text(json.dumps(R,indent=2,allow_nan=False)+'\n');save()
with sync_playwright()as p:
 b=p.chromium.launch(executable_path=os.environ.get('PEI_CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304']);pg=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
 try:
  tx=[];pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda r:r.abort());pg.on('response',lambda q:tx.append(q)if q.url==base+'/art/canopy.webp'else None);pg.on('pageerror',lambda e:R['errors'].append(str(e)));pg.on('console',lambda e:print('BROWSER',e.text[:1700],flush=True)if e.type=='error'else None)
  pg.goto(base+'/?departure=kings-woodland-view',wait_until='domcontentloaded');pg.wait_for_function('window.kingsOldState?.()?.ready&&kingsOldState().mode==="dispatch"',timeout=160000);R['dispatch']=pg.evaluate('kingsOldState()');assert R['dispatch']['site']=='kings-woodland-view' and R['dispatch']['view']==0 and R['dispatch']['t']==0;pg.get_by_role('button',name='Begin flight',exact=True).click();pg.wait_for_function('kingsOldState()?.begin?.trusted===true&&kingsOldState().mode==="flight"',timeout=60000);R['begin']=pg.evaluate('kingsOldState().begin');R['beginUTC']=utc();save();print('TRUSTED',R['beginUTC'],flush=True);start=time.monotonic()
  for i in range(4):
   while True:
    t=pg.evaluate('kingsOldState()');assert not R['errors'] and not t['fault'] and time.monotonic()-start<780,t
    if t['frames']>i:break
    time.sleep(.75)
   f=pg.evaluate('async i=>{const q=kingsOldFrames[i];return {...q,fields:await q.fields}}',i);encoded=base64.b64decode(f.pop('image').split(',')[1]);img=np.asarray(Image.open(BytesIO(encoded)).convert('RGBA'));assert img.shape==(760,1200,4) and H(img[::-1].tobytes())==f['fields'][-1]
   assert len(f['fields'])==11 and all(len(x)==64 for x in f['fields']);guard=(R['frames'][-1]['d']+5) if i%2 else (120 if i==0 else 240);assert guard==f['thresholdM'] and guard<=f['distanceM']<=guard+5.5 and len(f['physical'])==2 and f['atlas']['uri']==base+'/art/canopy.webp';assert all(q['depthTest']and q['samples']==4 for q in f['physical']);assert set(q['role']for q in f['physical'])=={'crown','shadow'};topSHA=H(img.tobytes());fn=O/(f['name']+'.png');fn.write_bytes(encoded);f['pngSHA256']=H(encoded);f['rgbaSHA256']=topSHA;f['atlas']['uri']='/art/canopy.webp';meta=O/(f['name']+'.json');meta.write_text(json.dumps(f,separators=(',',':'),allow_nan=False)+'\n');R['frames'].append({'name':f['name'],'d':f['distanceM'],'actualTime':f['flight']['time'],'pose':f['pose'],'meta':H(meta.read_bytes()),'stockRoots':sum(not x['protectedHedge']for x in f['roots']),'hedges':sum(x['protectedHedge']for x in f['roots']),'eligibleBySource':f['eligibleCounts'],'stockProgramSHA256':f['fields'][6:8],'pngSHA256':f['pngSHA256'],'rgbaSHA256':topSHA,'actualDraws':f['cost'][0]});save();print('CAPTURED',i,f['name'],f['distanceM'],f['eligibleCounts'],flush=True)
  assert tx and all(z.status==200 and not z.from_service_worker and H(z.body())==F['oldAtlasSHA']for z in tx);R['actualCanopyHTTP']={'count':len(tx),'status':200,'sha256':F['oldAtlasSHA'],'exactPath':'/art/canopy.webp','serviceWorker':False};R['complete']=len(R['frames'])==4 and not R['errors']
 except BaseException as exc:R['errors'].append(str(exc));raise
 finally:R['ended']=utc();save();b.close()
