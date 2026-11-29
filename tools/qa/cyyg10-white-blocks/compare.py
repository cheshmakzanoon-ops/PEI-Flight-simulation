from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys,json,shutil,re
base=sys.argv[1];root=Path(sys.argv[2]);cam=json.loads((Path(__file__).parent/'old-camera.json').read_text());r={'errors':[]}
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disk-cache-size=4194304']);p=b.new_page(viewport={'width':1080,'height':640},device_scale_factor=1);p.set_default_timeout(80000)
 def err(e):r['errors'].append(str(e)[:900]);print('ERR',str(e)[:500],flush=True)
 p.on('pageerror',err);p.on('console',lambda e:err(e.text)if e.type=='error'else None);p.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda q:(err('foreign '+q.request.url),q.abort()));p.goto(base+'/?departure=cyyg10-crosswind-roll&diagnostics',wait_until='domcontentloaded');p.wait_for_function('window.__rs?.().mode==="dispatch"&&window.__rs().site==="cyyg10-crosswind-roll"');p.get_by_role('button',name='Begin flight',exact=True).click();p.wait_for_function('window.__rs?.().mode==="flight"');r['oldCamera']=p.evaluate('v=>window.__baseline(v)',cam);(root/'stock-program.json').write_text(json.dumps(r,indent=1)+'\n');z=r['oldCamera'];print('EXACT',z,flush=True);b.close()
 assert not r['errors']and z['alpha'] and z['sameQueue'] and z['changed']>10 and all(z[x]==0 for x in ['stockOff','stockRestore','newRestore','exterior','ten']) and z['stats']['old']['acceptedDraws']>0 and z['filter']=={'min':9987,'mag':9729,'aniso':4}
