"""One-shot detached exact original/one ambient term candidate. Call only with root authorization."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from score import roles,apply,H
from lobe_score import assess
from PIL import Image
from io import BytesIO
import numpy as np
import base64,json,os,re,sys,time

O=Path(sys.argv[2]);O.mkdir(parents=True);A=Path(__file__).resolve().parents[1]/'approved.json';master=json.loads(A.read_bytes())
assert H(A.read_bytes())=='efbfe0a9529e03e42f0d09878dbcd3f1d799bbdf0c2a38ba37976b1ffdafa0fd'
base='http://127.0.0.1:'+sys.argv[1];R={'scope':'Exact detached near Prince current-scene ambient-only test. No terrain, opacity, original shadow, geometry, data or production changes.',
 'authoritySHA256':H(A.read_bytes()),'frames':[],'pass':False,'errors':[]}
sha='bd199a74d29527714e0b214cb66cc95a544992380abc9df1645300ba2680403a'
extra=('lobeOff','lobeActive','lobeRepeat','lobeRestore')
def save():(O/'receipt.json').write_text(json.dumps(R,indent=2,allow_nan=False)+'\n')
def stash(pg,i,k,partial=False):
 ex='__princeLobePartial[String(i)]'if partial else '__princeWoodlandStockFrames[i].arms'
 shot=pg.evaluate('async ([i,k])=>{const f='+ex+'.find(x=>x.name===k);return f&&{...f,rawNativeSHA:await f.rawNativeSHA}}',[i,k])
 if not shot: return
 bits=base64.b64decode(shot.pop('png').split(',',1)[1],validate=True);raw=np.asarray(Image.open(BytesIO(bits)).convert('RGBA'))
 assert raw.shape==(760,1200,4) and H(raw[::-1].tobytes())==shot['rawNativeSHA']
 del shot['name'];shot.update(png=H(bits),RGBA=H(raw.tobytes()),queue=H(json.dumps(shot['queue'],separators=(',',':')).encode()),planeRoster=H(json.dumps(shot['planeRoster'],separators=(',',':')).encode()))
 f=O/f'{i}-{k}.png'
 if not f.exists():f.write_bytes(bits)
 else:assert f.read_bytes()==bits
 return shot
with sync_playwright()as p:
 b=p.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 try:
  pg=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block');px=base+'/art/canopy.webp'
  old_media=[]
  pg.on('response',lambda r:old_media.append(r) if r.url==px else None)
  pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda e:e.abort())
  pg.on('pageerror',lambda e:R['errors'].append(str(e)))
  pg.goto(base+'/?departure=prince-woodland-view',wait_until='domcontentloaded')
  pg.wait_for_function("window.__princeWoodlandStockState?.()?.available && window.__princeWoodlandStockState?.()?.mode==='dispatch'",timeout=120000)
  cut=time.monotonic()+45
  while not old_media and time.monotonic()<cut:pg.wait_for_timeout(100)
  assert len(old_media)==1 and old_media[0].status==200 and old_media[0].request.resource_type=='image'
  raw=old_media[0].body();assert len(raw)==142788 and H(raw)==sha
  R['actualOldAtlas']={'url':px,'sha256':H(raw),'bytes':len(raw)}
  assert pg.evaluate('([u,n,h])=>window.__princeLobeAtlasProof(u,n,h)',[px,len(raw),sha])
  R['dispatch']=pg.evaluate('__princeWoodlandStockState()');R['localNote']=pg.locator('#local-scenery').inner_text();pg.get_by_role('button',name='Begin flight',exact=True).click();start=time.monotonic()
  pg.wait_for_function("__princeWoodlandStockState()?.begin?.trusted===true && __princeWoodlandStockState()?.mode==='flight'",timeout=45000)
  R['begin']=pg.evaluate('__princeWoodlandStockState().begin');assert R['begin']=={'id':'start','trusted':True};save()
  for i,t in enumerate([120,240]):
   while True:
    z=pg.evaluate('__princeWoodlandStockState()');print('PRINCE CURRENT OLD + LOBE',i,z,flush=True)
    assert not z['fault']and not R['errors']and time.monotonic()-start<480,z
    if z['frames']>i:break
    time.sleep(1)
   q=pg.evaluate("async i=>{const f=__princeWoodlandStockFrames[i],z={...f,seal:await f.seal,lobe:{...f.lobe,chartHash:await f.lobe.chartHash}};delete z.arms;return z}",i)
   assert t<=q['distanceM']<=t+5.5 and q['seal'][:3]==master['exactStockCrownSource']and q['matrixWorld']==[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
   q['native']={}
   for k in roles+list(extra):
    shot=stash(pg,i,k);assert shot is not None;q['native'][k]=shot
   chart=base64.b64decode(pg.evaluate('i=>__princeLobeChart(i)',i),validate=True)
   assert H(chart)==q['lobe']['chartHash'] and len(chart)==1200*760*2
   (O/f'{i}-chart-bottom-up.rg8').write_bytes(chart)
   q['scored']=apply(O,q,i,master);q['independentLobe']=assess(O,i,q);R['frames'].append(q);save();print('SCORED',i,q['independentLobe'],flush=True)
  R['pass']=all(q['scored']['pass'] and q['independentLobe']['pass']for q in R['frames'])and not R['errors']
 except BaseException as e:
  R['errors'].append(str(e))
  try:
   state=pg.evaluate('window.__princeWoodlandStockState?.()')
   part=pg.evaluate('Object.fromEntries(Object.entries(window.__princeLobePartial??{}).map(([k,v])=>[k,v.map(x=>x.name)]))')
   R['partial']={'state':state,'armNames':part,'nativeAudit':pg.evaluate('window.__princeLobeAudit')}
   for i,keys in part.items():
    if int(i)<len(R['frames']):continue
    for k in keys:stash(pg,int(i),k,partial=True)
    raw=pg.evaluate('i=>window.__princeLobeChart?.(i)',int(i))
    if raw:(O/f'{i}-chart-bottom-up.rg8').write_bytes(base64.b64decode(raw,validate=True))
  except Exception as p2:R['errors'].append('partial-save '+str(p2))
  raise
 finally:save();b.close()
if not R['pass']:raise SystemExit(2)
