from pathlib import Path
import base64,sys,json,hashlib,gzip,re,os
from datetime import datetime,timezone
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent;R=D/'raw';R.mkdir(exist_ok=False);base='http://127.0.0.1:'+sys.argv[1];now=lambda:datetime.now(timezone.utc).isoformat();sha=lambda b:hashlib.sha256(b).hexdigest()
rec={'scope':'isolated native word transport only','utc':now(),'manifest':sha((D/'FROZEN.sha256').read_bytes()),'complete':False,'errors':[]};save=lambda:(R/'receipt.json').write_text(json.dumps(rec,indent=2)+'\n');save()
with sync_playwright()as p:
 b=p.chromium.launch(executable_path=os.environ.get('PEI_CHROME','/usr/bin/chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=2097152'])
 try:
  pg=b.new_page(viewport={'width':320,'height':200},device_scale_factor=1,service_workers='block');pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda e:e.abort());pg.on('pageerror',lambda e:rec['errors'].append(str(e)))
  pg.goto(base,wait_until='load',timeout=30000);pg.wait_for_function('typeof window.runLiteralOnce==="function"',timeout=30000);rec['nativeStartUTC']=now();save();print('literal Word TF entering native',rec['nativeStartUTC'],flush=True)
  n=pg.evaluate('async()=>await window.runLiteralOnce()');rec['native']=n;save();seen={}
  for i,v in enumerate(n['snapshots']):
   z=base64.b64decode(pg.evaluate('async i=>await rawTF(i)',i));raw=gzip.decompress(z);assert len(raw)==v['n'] and sha(raw)==v['sha'];dst=R/(str(i)+'.u32.gz')
   if v['sha'] in seen:os.link(seen[v['sha']],dst)
   else:dst.write_bytes(z);seen[v['sha']]=dst
  assert not rec['errors'] and len(n['snapshots'])==8;rec['complete']=True;print('native returned eight buffers, raw content groups',len(seen),flush=True)
 except BaseException as e:rec['errors'].append(str(e));raise
 finally:rec['endedUTC']=now();save();b.close()
