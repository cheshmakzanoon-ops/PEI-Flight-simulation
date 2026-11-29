"""Unmodified game: trusted start/early/stock and route-selection scene checks."""
from pathlib import Path
import json,sys,os,re
from playwright.sync_api import sync_playwright
port=int(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir();url=f'http://127.0.0.1:{port}'
ROUTE='prince-grassland'
r={'scope':'Existing signed q7-8 terrain recovery; no camera or flight control override. Genuine Standard flight cases.','cases':[],'complete':False}
def save():(out/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
def ready(p):
    p.wait_for_function('''()=>window.islandAirDiagnostics?.mode==="dispatch" && document.querySelector("#prince-landscape-info")?.textContent.startsWith("Measured terrain is ready.")&&window.islandAirDiagnostics?.princeLandscapeReady===true''',timeout=120000)
def at(p):return p.evaluate('''()=>{const d=window.islandAirDiagnostics;return [d.site,d.mode,d.princeLandscape,d.princeLandscapeReady,d.x,d.z,d.altitude,d.camera,d.layerWarnings??[]];}''')
cases=sys.argv[3:] or ['ready','stock','early','change-route']
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
 try:
    for name in cases:
        print('case',name,flush=True);p=b.new_page(viewport={'width':760,'height':480},device_scale_factor=1,service_workers='block')
        failures=[];seen=[];held=[]
        p.on('pageerror',lambda e:failures.append(str(e)))
        def rules(z):
            if not z.request.url.startswith(url+'/'):return z.abort()
            if '/terrain-adaptive/v1/' in z.request.url:seen.append(z.request.url.split(url)[1])
            if name=='early' and '/terrain-adaptive/v1/relief-03.pack' in z.request.url and not held:
                held.append(z);return
            return z.continue_()
        p.route(re.compile('^https?://'),rules)
        suffix='&stockPrinceLandscape' if name=='stock' else ''
        initial='cavendish' if name=='change-route' else ROUTE
        p.goto(url+'/?departure='+initial+'&diagnostics'+suffix,wait_until='domcontentloaded')
        p.wait_for_function('''()=>window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.mainland''',timeout=135000)
        first=at(p)
        if name=='change-route':
            assert first[0]==initial and not seen
            p.locator('#site').select_option(label='Prince County · grassland pass')
            ready(p)
            assert seen and at(p)[0]==ROUTE
        elif name=='ready':ready(p)
        elif name=='early':
            for _ in range(45):
                if held:break
                p.wait_for_timeout(250)
            assert held and not at(p)[3],(held,at(p))
        before=at(p)
        p.get_by_role('button',name='Begin flight',exact=True).click()
        p.wait_for_function('''()=>window.islandAirDiagnostics?.mode==='flight'&&window.islandAirDiagnostics?.site==="prince-grassland"''',timeout=65000)
        active=name in ('ready','change-route')
        if name=='early':held[0].continue_()
        p.wait_for_function('''([x,w])=>{const d=window.islandAirDiagnostics;return d?.mode==='flight'&&d.x>x+190&&d.princeLandscape===w;}''',arg=[before[4],active],timeout=100000)
        after=at(p)
        assert after[2] is active and not after[8] and not failures,(name,after,failures)
        assert (len(seen)>0)==(name!='stock')
        p.keyboard.press('Escape')
        p.wait_for_function('''()=>window.islandAirDiagnostics?.mode==='paused' ''',timeout=30000)
        paused=at(p)
        assert paused[2] is active
        r['cases'].append({'name':name,'first':first,'before':before,'after':after,'paused':paused,'signedRequests':seen,'pageErrors':failures})
        save();p.close()
    r['complete']=True
 finally:save();b.close()
