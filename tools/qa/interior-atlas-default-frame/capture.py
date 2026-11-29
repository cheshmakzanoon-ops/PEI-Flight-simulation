from pathlib import Path
import json, os, re, sys
from playwright.sync_api import sync_playwright
base=f'http://127.0.0.1:{int(sys.argv[1])}'
with sync_playwright() as p:
    br=p.chromium.launch(executable_path=os.environ['PEI_CHROME'],
        args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    errors=[]
    try:
        results={}
        for mode in ('legacy','rounded','floored','mixed'):
            pg=br.new_page(viewport={'width':420,'height':300},device_scale_factor=1,service_workers='block')
            pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda r:r.abort())
            pg.on('pageerror',lambda x:errors.append(str(x)))
            pg.on('console',lambda x:errors.append(x.text) if x.type=='error' else None)
            pg.goto(base+'/?mode='+mode,wait_until='domcontentloaded')
            pg.wait_for_function("document.querySelector('#receipt')?.textContent?.length>10",timeout=35000)
            results[mode]=json.loads(pg.locator('#receipt').inner_text());pg.close()
        r={'cases':results,'pass':all(x.get('pass') for x in results.values()) and not errors,'errors':errors}
        output=Path(sys.argv[2]);output.write_text(json.dumps(r,indent=2)+'\n')
        print(json.dumps(r,indent=2))
        if not r['pass']:raise SystemExit(3)
    finally:br.close()
