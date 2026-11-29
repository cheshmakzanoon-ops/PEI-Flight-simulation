from pathlib import Path
import sys,os,time,json,re,hashlib,base64
from io import BytesIO
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright
site='hunter-river-trail'
out=Path(sys.argv[2]);out.mkdir()
report={'scope':'Actual stock Hunter River Standard Chase, diagnostic colors only; this does not measure real-world roof height','frames':[],'errors':[],'pass':False}
sha=lambda x:hashlib.sha256(x).hexdigest()
def save():(out/'receipt.json').write_text(json.dumps(report,indent=2)+'\n')
def raw(v):
 b=base64.b64decode(v.pop('png').split(',',1)[1]);a=np.array(Image.open(BytesIO(b)).convert('RGBA'));assert a.shape==(760,1200,4)
 v['pngSHA256']=sha(b);v['rgbaSHA256']=sha(a.tobytes());return b,a
def score(i,q):
 assert q['seal']['match'] and q['flatHeightSpreadY']==[0,0] and q['ids']==[217,24]
 old,rest=q.pop('old'),q.pop('restored');before,ob=raw(old);rbpng,rb=raw(rest);assert old["pngSHA256"]==rest["pngSHA256"];(out/f"{i}-restore.png").write_bytes(rbpng)
 assert np.array_equal(ob,rb);(out/f'{i}-old.png').write_bytes(before)
 arms=q.pop('arms');rows=[];masks=[]
 assert all((x['queue'],x['calls'],x['tris'])==(old['queue'],old['calls'],old['tris']) for x in arms+[rest])
 for j in range(2):
  a,b=arms[j*2:j*2+2];_,A=raw(a);_,B=raw(b)
  role=(A[:,:,:3]!=B[:,:,:3]).any(2);masks.append(role)
  for arm,tag,v in ((A,'A',a),(B,'B',b)):
   assert np.array_equal(arm[:,:,3],ob[:,:,3]);pixels=np.any(arm!=ob,axis=2);assert not np.any(pixels&~role)
   ii=np.flatnonzero(pixels).astype('<u4');np.savez_compressed(out/f'{i}-{j}-{tag}.npz',index=ii,replace=arm.reshape(-1,4)[ii]);v.pop('queue')
  rows.append({'row':q['ids'][j],'roofPixels':int(role.sum()),'A':a,'B':b})
 assert not np.any(masks[0]&masks[1])
 q['originalAperture']=old['pngSHA256'];q['originalRGBASHA']=old['rgbaSHA256'];q['restoreRGBASHA']=rest['rgbaSHA256'];q['roleRows']=rows;q['exactRestore']=True
 q['queueSha256']=sha(json.dumps(old['queue'],separators=(',',':')).encode());q['calls']=old['calls'];q['triangles']=old['tris']
 report['frames'].append(q);save()
 print('STOCK ROOFS',q['exactPose']['time'],[(r['row'],r['roofPixels'])for r in rows],flush=True)
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.getenv('PEI_CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 pg=br.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
 base='http://127.0.0.1:'+sys.argv[1];pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda r:r.abort())
 pg.on('pageerror',lambda e:report['errors'].append(str(e)))
 pg.on('console',lambda e:report['errors'].append(e.text) if e.type=='error' else None)
 try:
  pg.add_init_script("""document.addEventListener('click', e => {const b=e.target?.closest?.('button');if(b?.id==='start'&&!window.__nativeRoofBegin)window.__nativeRoofBegin={trusted:e.isTrusted,id:b.id};},true);""")
  pg.goto(base+'/?departure='+site,wait_until='domcontentloaded')
  pg.wait_for_function('window.__regionalStockState?.()?.exists===true',timeout=120000,polling=500)
  s=pg.evaluate('__regionalStockState()');assert s['mode']=='dispatch' and not s['error'] and s['view']==0
  report['dispatch']=s;save()
  pg.get_by_role('button',name='Begin flight',exact=True).click()
  report['beginEvent']=pg.evaluate('window.__nativeRoofBegin');assert report['beginEvent']=={'trusted':True,'id':'start'};save()
  for i in range(2):
   while True:
    s=pg.evaluate('__regionalStockState()');print('GAME',s['t'],s['frames'],flush=True)
    assert not s['error'] and not report['errors']
    if s['frames']>i:break
    if s['t']>22:raise RuntimeError('outside fixed sightline')
    time.sleep(3)
   q=pg.evaluate('async i=>{const q=__regionalStockFrames[i];return {...q,seal:await q.seal};}',i);score(i,q)
  B,E=[x['exactPose'] for x in report['frames']];report['travelM']=float(np.hypot(B['x']-E['x'],B['z']-E['z']))
  report['pass']=report['travelM']>=150 and all(x['roofPixels']>0 for f in report['frames'] for x in f['roleRows']);report['status']='PASS' if report['pass'] else 'HOLD: both target roofs must be positively visible in both locked views'
 except BaseException as e:report['errors'].append(str(e));raise
 finally:save();br.close()
if not report['pass']:raise SystemExit(2)
