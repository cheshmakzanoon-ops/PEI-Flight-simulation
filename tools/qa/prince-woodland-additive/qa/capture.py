"""One fixed genuine game flight; no camera, simulation, source, or time setters."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import numpy as np
import base64,hashlib,gzip,json,os,re,sys,time,datetime
H=lambda b:hashlib.sha256(b).hexdigest()
D=Path(__file__).resolve().parent.parent; O=Path(sys.argv[2]);O.mkdir(); A=D/'approved.json';master=json.loads(A.read_bytes());assert H(A.read_bytes())=='efbfe0a9529e03e42f0d09878dbcd3f1d799bbdf0c2a38ba37976b1ffdafa0fd'
base='http://127.0.0.1:'+sys.argv[1]
utc=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
R={'scope':'Detached same-RAF additive physically indexed branch material against the complete original Prince flight. No original cards or shadows removed. Four true movement frames; no survey or product activation.','authority':H(A.read_bytes()),'startedUTC':utc(),'frames':[],'complete':False,'errors':[]}
def save():(O/'receipt.json').write_text(json.dumps(R,indent=2,allow_nan=False)+'\n')
def hashj(o):return H(json.dumps(o,separators=(',',':')).encode())
with sync_playwright()as p:
 b=p.chromium.launch(executable_path=os.environ.get('PEI_CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 try:
  pg=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block');pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda x:x.abort());pg.on('pageerror',lambda x:R['errors'].append(str(x)))
  pg.on('console',lambda x:print('BROWSER',x.type,x.text[:1700],flush=True)if x.type=='error' else None);pg.goto(base+'/?departure=prince-woodland-view',wait_until='domcontentloaded')
  pg.wait_for_function("window.__princeWoodlandStockState?.()?.fault || (window.__princeWoodlandStockState?.()?.available && window.__princeWoodlandStockState?.()?.mode==='dispatch')",timeout=150000)
  R['dispatch']=pg.evaluate('__princeWoodlandStockState()');assert R['dispatch']['available'] and not R['dispatch']['fault'],R['dispatch']
  R['localNote']=pg.locator('#local-scenery').inner_text();pg.get_by_role('button',name='Begin flight',exact=True).click();start=time.monotonic()
  pg.wait_for_function("__princeWoodlandStockState()?.begin?.trusted===true && __princeWoodlandStockState()?.mode==='flight'",timeout=65000);R['begin']=pg.evaluate('__princeWoodlandStockState().begin');assert R['begin']=={'id':'start','trusted':True};R['beginUTC']=utc();save();print('ACTUAL BEGIN',R['beginUTC'],flush=True)
  for i in range(4):
   while True:
    s=pg.evaluate('__princeWoodlandStockState()');print('BRANCH',i,s,flush=True);assert not s['fault'] and not R['errors'] and time.monotonic()-start<1050,s
    if s['frames']>i:break
    time.sleep(1.2)
   q=pg.evaluate("async i=>{const f=__princeWoodlandStockFrames[i],z={...f,seal:await f.seal,newAttributeDigest:await f.newAttributeDigest};delete z.arms;return z}",i);t=R['frames'][-1]['distanceM']+5 if i%2 else [120,240][i//2]
   assert t<=q['distanceM']<=t+5.5 and q['seal'][:3]==master['exactStockCrownSource']and q['matrixWorld']==[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];assert q['binding']['tris']<=21410 and 11 not in sum(q['binding']['ids'],[])
   q['native']={};q['poseProfile']=hashj([q[k]for k in ('pose','matrixP','matrixV','matrixWorld','revision','binding','newAttributeDigest','seal','template')])
   rawOld=None;links={}
   for k in q['armNames']:
    item=pg.evaluate('async ([i,k])=>{const a=__princeWoodlandStockFrames[i].arms.find(z=>z.name===k);const packed=await a.packed;const out={...a,...packed};delete out.packed;a.packed=null;a.present=null;return out}',[i,k]);coded=gzip.decompress(base64.b64decode(item.pop('bytes')));assert len(coded)==1200*760*4
    low=np.frombuffer(coded,'u1').reshape(760,1200,4)
    if rawOld is None: assert k=='old';rawOld=low.copy()
    else:low=np.bitwise_xor(low,rawOld)
    assert H(low.tobytes())==item.pop('lowHash');raw=low[::-1].copy();he=H(raw.tobytes());file=O/f'{i}-{k}.png';present=item.pop('present')
    canvas=None
    if present:
     canvas=base64.b64decode(present.split(',',1)[1]);assert np.array_equal(raw,np.asarray(Image.open(BytesIO(canvas)).convert('RGBA'))),k
    if he in links:os.link(links[he],file)
    elif canvas:file.write_bytes(canvas)
    else:Image.fromarray(raw,'RGBA').save(file,compress_level=2)
    links[he]=file
    for col in ['queue','planeRoster','hardRoster']:item[col]=hashj(item[col])
    del item['name'];item.update(png=H(file.read_bytes()),RGBA=he,poseProfile=q['poseProfile']);q['native'][k]=item
   R['frames'].append(q);save();print('ARCHIVED',i,'progress',q['distanceM'],'LOS',q['binding'],'arms',len(q['native']),flush=True)
  R['complete']=len(R['frames'])==4 and not R['errors']
 except BaseException as e:R['errors'].append(str(e));raise
 finally:R['endUTC']=utc();save();b.close()
if not R['complete']:raise SystemExit(2)
