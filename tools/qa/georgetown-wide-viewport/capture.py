from pathlib import Path
from time import monotonic,sleep
import json,sys,hashlib,re,base64,os
from io import BytesIO
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright
MAX=900;port=int(sys.argv[1]);O=Path(sys.argv[2]);O.mkdir();base=f'http://127.0.0.1:{port}';keys='old off next oldA oldB nextA nextB nearA nearB farA farB again restored'.split();H=lambda x:hashlib.sha256(x).hexdigest()
report={'scope':'QA instrumentation of actual explicit opt-in flight, genuine trusted Begin and two distinct linked real WebGL2 materials in the same sorted owner draw; no Standard change. Original static meshes, roots, uniforms and shadow retained.','frames':[],'errors':[],'pass':False};save=lambda:(O/'receipt.json').write_text(json.dumps(report,indent=2)+'\n')
def check(q,msg):
 if not q:raise ValueError(msg)
def vec(A,B):return A[:,:,:3].astype('i2')-B[:,:,:3].astype('i2')
def maxabs(a):return np.max(np.abs(a),axis=-1)
def score(i,q,shots):
 rgb={};dense={};rec={};oldq=None
 for k in keys:
  j=shots.pop(k);b=base64.b64decode(j.pop('png').split(',',1)[1]);arr=np.asarray(Image.open(BytesIO(b)).convert('RGBA'));check(arr.shape==(720,1280,4),'size');dense[k]=arr;rec[k]={'png':H(b),'RGBA':H(arr.tobytes()),'draws':j['calls'],'triangles':j['tris'],'queue':H(json.dumps(j.pop('queue'),separators=(',',':')).encode())}
  if oldq is None:oldq=rec[k];(O/f'{i}-{k}.png').write_bytes(b)
  else:
   check(all(rec[k][v]==oldq[v] for v in ('draws','triangles','queue')),'queue/calls/tris')
   if rec[k]['png']==rec['old']['png']:os.link(O/f'{i}-old.png',O/f'{i}-{k}.png')
   elif k=='again' and rec[k]['png']==rec['next']['png']:os.link(O/f'{i}-next.png',O/f'{i}-{k}.png')
   else:(O/f'{i}-{k}.png').write_bytes(b)
  check(np.array_equal(arr[:,:,3],dense['old'][:,:,3]),'alpha')
 check(rec['old']==rec['off']==rec['restored'] and rec['again']==rec['next'],'ordinary gate-off/restore/repeat')
 marker=vec(dense['oldA'],dense['oldB']);markerNew=vec(dense['nextA'],dense['nextB']);member=maxabs(marker)>0;full=(marker==[255,-255,255]).all(2);floor=maxabs(vec(dense['next'],dense['old']));newFull=(markerNew==[255,-255,255]).all(2);strong=floor>2
 masks={k:(vec(dense[k+'A'],dense[k+'B'])==[255,-255,255]).all(2) for k in ('near','far')};
 scores={'rgb':int((floor>0).sum()),'strong':int(strong.sum()),'peak':int(floor.max()),'visibleSupport':int(member.sum()),'fullyCovered':int(full.sum()),'fullyCoveredStrong':int((strong&full).sum()),'exterior':int(((floor>0)&~member).sum()),'allAlphaUnchanged':True,'rows':len(q['rows']),'fullCoverMaskChange':int((full!=newFull).sum()),'signedPaletteMaximumDeviation':int(np.abs(marker-markerNew).max()),'unchangedNearFar4x':{k:[int(m.sum()),int((m&(floor>0)).sum())]for k,m in masks.items()},'targetRGBMeanAbsoluteStep':float(np.abs(vec(dense['next'],dense['old']))[full].mean()) if full.any()else None}
 assert q['seal'][0]=='7cdc5727c9ddd750358ff213f6f2f6c9e07cfb3f927eb0ac2744d799795f0176' and q['seal'][1]=='0b87f025c69132184c76a824fe86163d202cce3b3f0f50d54c0350f1ad2fc2d8'
 (O/f'{i}-registered-inputs.json').write_text(json.dumps(q.pop('rows'),separators=(',',':'))+'\n')
 scores['pass']=bool(scores['strong']>=1000 and scores['visibleSupport']>=1500 and scores['fullyCovered']>=400 and scores['fullyCoveredStrong']>=500 and scores['exterior']==0 and scores['fullCoverMaskChange']==0 and scores['signedPaletteMaximumDeviation']<=1 and all(n>0 and bad==0 for n,bad in scores['unchangedNearFar4x'].values()))
 q['native']=rec;q['scored']=scores;report['frames'].append(q);save();print('BELT',i,scores,flush=True)
with sync_playwright()as pw:
 br=pw.chromium.launch(executable_path=os.getenv('PEI_CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 pg=br.new_page(viewport={'width':1280,'height':720},device_scale_factor=1,service_workers='block')
 pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda rt:rt.abort())
 pg.on('pageerror',lambda e:report['errors'].append(str(e)));pg.on('console',lambda e:report['errors'].append(e.text)if e.type=='error'else None)
 try:
  pg.add_init_script("document.addEventListener('click',e=>{let b=e.target?.closest?.('button');if(b?.id==='start'&&!window.__beltClick)window.__beltClick={id:b.id,trusted:e.isTrusted}},true)")
  pg.goto(base+'/?departure=georgetown-low&georgetownWoodlandAir=1&diagnostics',wait_until='domcontentloaded')
  pg.wait_for_function('window.__geoBeltState?.()?.exists===true',timeout=120000)
  pg.wait_for_function("document.querySelector('#local-scenery')?.textContent?.includes('Georgetown woodland airlight preview ready.') && window.islandAirGeorgetownWoodland?.phase==='ready'",timeout=85000)
  report['dispatch']=pg.evaluate('__geoBeltState()');check(report['dispatch']['mode']=='dispatch','Dispatch')
  report['requestedExactViewer']=pg.evaluate('__georgetownCurrentViewer()');check(report['requestedExactViewer']==[1280,720,1,1,1280,720,4],'actual Dispatch viewer')
  pg.get_by_role('button',name='Begin flight',exact=True).click();report['begin']=pg.evaluate('window.__beltClick');check(report['begin']=={'id':'start','trusted':True},'trusted Begin');save();start=monotonic()
  for i in range(2):
   while True:
    st=pg.evaluate('__geoBeltState()');print('GAME',st['t'],st['frames'],flush=True)
    check(not st['error'] and not report['errors'],str(st['error'])+' '+str(report['errors']))
    if st['frames']>i:break
    check(st['t']<=19 and monotonic()-start<MAX,'time');sleep(2)
   q=pg.evaluate('async ([i,keys])=>{let f=__geoBeltFrames[i];let out=Object.fromEntries(Object.entries(f).filter(([k])=>!keys.includes(k)));out.seal=await f.seal;return out}',[i,keys])
   shots={k:pg.evaluate('([i,k])=>__geoBeltFrames[i][k]',[i,k])for k in keys}
   check(q['requestedExactViewer']==report['requestedExactViewer'],'same actual capture viewer')
   (O/f'{i}-unexamined.json').write_text(json.dumps({'meta':q,'screens':shots},separators=(',',':'))+'\n')
   score(i,q,shots)
  v=[q['exactPose'] for q in report['frames']];report['travelMetres']=float(np.hypot(v[0]['x']-v[1]['x'],v[0]['z']-v[1]['z']));report['pass']=all(q['scored']['pass']for q in report['frames'])and report['travelMetres']>=150
 except BaseException as e:report['errors'].append(str(e));raise
 finally:save();br.close()
if not report['pass']:raise SystemExit(2)
