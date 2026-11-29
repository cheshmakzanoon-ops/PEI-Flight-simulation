"""Local synthetic immutable case runner. Top-left PNG plus independent bottom-up default GL byte digest, raw unfiltered bottom-up private attachments. No PEI game, player, HTTP data or user sessions."""
import base64,gzip,hashlib,json,os,re,time,sys
from io import BytesIO
from pathlib import Path
from datetime import datetime,timezone
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
def H(o):return hashlib.sha256(o).hexdigest()
now=lambda:datetime.now(timezone.utc).isoformat()
D=Path(__file__).resolve().parent.parent;F=json.loads((D/'source/fixture.json').read_bytes());base='http://127.0.0.1:'+sys.argv[1];O=Path(sys.argv[2]);O.mkdir(exist_ok=False)
R=dict(utc=now(),preset=H((D/'FROZEN.sha256').read_bytes()),scene=H((D/'source/fixture.json').read_bytes()),complete=False,poses=[],errors=[]);save=lambda:(O/'receipt.json').write_text(json.dumps(R,indent=2)+'\n');save();maxSeconds=1150
with sync_playwright()as p:
 b=p.chromium.launch(executable_path=os.environ.get('PEI_CHROME') or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 try:
  pg=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block');pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda r:r.abort());pg.on('pageerror',lambda e:R['errors'].append(str(e)));pg.on('console',lambda e:print('CONSOLE',e.type,e.text[:2300],flush=True) if e.type=='error' or e.text.startswith('AUX_CLEAR_WITNESS') else None);pg.goto(base,wait_until='load');pg.wait_for_function('typeof window.syntheticTake==="function"',timeout=55000)
  pg.locator('#start').click();pg.wait_for_function("document.body.dataset.active==='true'");R['start']={'trustedDOMButton':True,'utc':now(),'context':pg.evaluate('syntheticNote')};save();print('TRUSTED LOCAL SYNTHETIC START',R['start'],flush=True)
  seen={};start=time.monotonic()
  for i,pose in enumerate(F['poses']):
   assert time.monotonic()-start<maxSeconds and not R['errors'];row=pg.evaluate('async i=>{window.__row=await window.syntheticTake(i);return {meta:__row.meta,arms:Object.keys(__row.images),data:Object.keys(__row.surfaces)};}',i);m=row['meta'];assert m['P']==pose['P'] and m['eye']==pose['eye'] and max(abs(x-y)for x,y in zip(m['V'],pose['V']))<1e-13 and m['samples']==4 and m['pose']['key']==pose['key'];folder=O/pose['key'];folder.mkdir();m['files']={};m['raw']={}
   for arm in row['arms']:
    data=base64.b64decode(pg.evaluate("k=>{const v=__row.images[k];delete __row.images[k];return v}",arm));im=np.asarray(Image.open(BytesIO(data)).convert('RGBA'));assert im.shape==(760,1200,4);lo=H(im[::-1].tobytes());assert lo==m['records'][arm]['readback'],(i,arm,'default PNG vs original GL');fn=folder/(arm+'.png');sha=H(data)
    if sha in seen:os.link(seen[sha],fn)
    else:fn.write_bytes(data);seen[sha]=fn
    m['files'][arm]={'png':sha,'topRGBA':H(im.tobytes()),'rawGLbottom':lo}
   for nm in row['data']:
    data=base64.b64decode(pg.evaluate("k=>{const v=__row.surfaces[k];delete __row.surfaces[k];return v}",nm));raw=gzip.decompress(data);assert len(raw)==1032*516*4;fn=folder/(nm+'.rgba.gz');sha=H(data)
    if sha in seen:os.link(seen[sha],fn)
    else:fn.write_bytes(data);seen[sha]=fn
    m['raw'][nm]={'file':fn.name,'gzip':sha,'bottomRGBA':H(raw),'size':[1032,516]}
   fn=folder/'pose.json';fn.write_text(json.dumps(m,indent=2)+'\n');R['poses'].append({'name':pose['key'],'sha':H(fn.read_bytes()),'arms':len(m['files']),'raw':len(m['raw'])});save();pg.evaluate('delete window.__row');print('ARCHIVED',i,pose['key'],len(m['files']),len(m['raw']),flush=True)
  R['complete']=len(R['poses'])==22 and not R['errors']
 except BaseException as e:R['errors'].append(str(e));raise
 finally:R['ended']=now();save();b.close()
