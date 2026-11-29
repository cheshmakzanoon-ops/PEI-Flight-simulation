from pathlib import Path
from playwright.sync_api import sync_playwright
from score import roles,apply,H
from PIL import Image
from io import BytesIO
import base64,json,os,re,sys,time
O=Path(sys.argv[2]);O.mkdir();A=Path(__file__).resolve().parents[1]/'approved.json';master=json.loads(A.read_bytes());assert H(A.read_bytes())=='efbfe0a9529e03e42f0d09878dbcd3f1d799bbdf0c2a38ba37976b1ffdafa0fd'
base='http://127.0.0.1:'+sys.argv[1];R={'scope':'True neutral movement, existing Prince root optical ID only; no new art or survey. All visible original canopy alpha/shadow/aircraft/depth retained.','authoritySHA256':H(A.read_bytes()),'frames':[],'pass':False,'errors':[]}
def save():(O/'receipt.json').write_text(json.dumps(R,indent=2,allow_nan=False)+'\n')
with sync_playwright()as p:
 b=p.chromium.launch(executable_path=os.environ.get('PEI_CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 try:
  pg=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block');pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda e:e.abort());pg.on('pageerror',lambda e:R['errors'].append(str(e)));pg.goto(base+'/?departure=prince-woodland-view',wait_until='domcontentloaded')
  pg.wait_for_function("window.__princeWoodlandStockState?.()?.available && window.__princeWoodlandStockState?.()?.mode==='dispatch'",timeout=120000)
  R['dispatch']=pg.evaluate('__princeWoodlandStockState()');R['localNote']=pg.locator('#local-scenery').inner_text();pg.get_by_role('button',name='Begin flight',exact=True).click();start=time.monotonic()
  pg.wait_for_function("__princeWoodlandStockState()?.begin?.trusted===true && __princeWoodlandStockState()?.mode==='flight'",timeout=45000);R['begin']=pg.evaluate('__princeWoodlandStockState().begin');assert R['begin']=={'id':'start','trusted':True};save()
  for i,t in enumerate([120,240]):
   while True:
    z=pg.evaluate('__princeWoodlandStockState()');print('STOCK MARKER',i,z,flush=True);assert not z['fault']and not R['errors']and time.monotonic()-start<480,z
    if z['frames']>i:break
    time.sleep(1)
   q=pg.evaluate("async i=>{const f=__princeWoodlandStockFrames[i],z={...f,seal:await f.seal};delete z.arms;return z}",i);assert t<=q['distanceM']<=t+5.5 and q['seal'][:3]==master['exactStockCrownSource']and q['matrixWorld']==[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
   q['native']={};
   for k in roles:
    shot=pg.evaluate('([i,k])=>__princeWoodlandStockFrames[i].arms.find(x=>x.name===k)',[i,k]);bits=base64.b64decode(shot.pop('png').split(',',1)[1]);raw=Image.open(BytesIO(bits)).convert('RGBA');assert raw.size==(1200,760)
    del shot['name'];shot.update(png=H(bits),RGBA=H(raw.tobytes()),queue=H(json.dumps(shot['queue'],separators=(',',':')).encode()),planeRoster=H(json.dumps(shot['planeRoster'],separators=(',',':')).encode()))
    q['native'][k]=shot;f=O/f'{i}-{k}.png'
    if k!='old'and shot['png']==q['native']['old']['png']:os.link(O/f'{i}-old.png',f)
    else:f.write_bytes(bits)
   q['scored']=apply(O,q,i,master);R['frames'].append(q);save();print('SCORED',i,q['scored'],flush=True)
  R['pass']=all(q['scored']['pass']for q in R['frames'])and not R['errors']
 except BaseException as e:R['errors'].append(str(e));raise
 finally:save();b.close()
if not R['pass']:raise SystemExit(2)
