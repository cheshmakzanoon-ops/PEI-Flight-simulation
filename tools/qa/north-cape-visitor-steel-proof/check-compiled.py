#!/usr/bin/env python3
"""Observe the unmodified production bundle without exposing test controls."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright
Q=argparse.ArgumentParser()
for n in ('dist','out'):Q.add_argument('--'+n,type=Path,required=True)
Q.add_argument('--chromium',required=True)
Q.add_argument('--cases',default='healthy,stock,unsupported,early,resize,foreign,foreignAtlas')
a=Q.parse_args();a.out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
FLAGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
R="""()=>({mode:window.islandAirDiagnostics.mode,site:window.islandAirDiagnostics.site,
 x:window.islandAirDiagnostics.x,z:window.islandAirDiagnostics.z,
 light:window.islandAirNorthCapeLightPreview??null,roof:window.islandAirNorthCapeVisitorSteel??null,
 cue:document.querySelector('#local-scenery')?.textContent??''})"""
caseList=a.cases.split(',')
roofjs=lambda path:Path(path).name.startswith('visitor-steel-') and path.endswith('.js')
out={}
def ready(page):page.wait_for_function("window.islandAirNorthCapeVisitorSteel?.shown===true&&document.querySelector('#local-scenery')?.textContent?.includes('Visitor centre roof finish ready.')",timeout=55000)
def traveled(page,start,dis=290):
 page.wait_for_function("""([x,z,d])=>window.islandAirDiagnostics?.mode==='flight'&&Math.hypot(window.islandAirDiagnostics.x-x,window.islandAirDiagnostics.z-z)>d""",arg=[start['x'],start['z'],dis],timeout=75000)
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as host,sync_playwright()as pw:
 threading.Thread(target=host.serve_forever,daemon=True).start()
 with pw.chromium.launch(executable_path=a.chromium,args=FLAGS)as browser:
  for case in caseList:
   page=browser.new_page(viewport=({'width':800,'height':530}if case=='unsupported' else {'width':1080,'height':700}),device_scale_factor=1)
   errors=[];paths=[];deferred=[]
   page.on('request',lambda v:paths.append(urlsplit(v.url).path))
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda e:errors.append(e.text)if e.type=='error' else None)
   if case=='early':page.route('**/visitor-steel-*.js',lambda r:deferred.append(r))
   tail='' if case=='stock' else '&northCapeVisitorSteel'
   page.goto(f'http://127.0.0.1:{host.server_port}/?departure=northcape-light-low&diagnostics'+tail,wait_until='domcontentloaded')
   page.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirNorthCapeLightPreview?.phase==='ready'",timeout=100000)
   if case in ('healthy','foreign','foreignAtlas','resize'):ready(page)
   start=page.evaluate(R)
   no_new=lambda: not any(roofjs(v)for v in paths)
   if case in ('foreign','foreignAtlas'):
    before=len(paths)
    if case=='foreignAtlas':
     page.locator('#nav-map').click();page.locator('#map-site').select_option(index=0)
     page.locator('#fly-here').click()
    else:
     page.locator('#site').select_option(index=0)
     page.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site!=='northcape-light-low'",timeout=35000)
     page.locator('button#start').click()
    page.wait_for_function("window.islandAirDiagnostics?.mode==='flight'&&window.islandAirDiagnostics?.site!=='northcape-light-low'",timeout=75000)
    last=page.evaluate(R)
    assert last['roof']['phase'] in ('idle','held') and last['roof']['draw'] is None and not any(roofjs(x)for x in paths[before:]),last
   else:
    if case=='early':assert len(deferred)==1 and start['roof']['phase']=='preparing',start
    page.locator('button#start').click()
    if deferred:
     for route in deferred:route.continue_()
    traveled(page,start,285 if case in ('healthy','resize') else 120)
    last=page.evaluate(R)
    if case in ('healthy','resize'):
     assert last['roof']['phase']=='active' and last['roof']['draw']['substitutions']==1,last
     if case=='resize':
      page.set_viewport_size({'width':800,'height':530})
      page.wait_for_function("window.islandAirNorthCapeVisitorSteel?.phase==='held'",timeout=6500)
      new=page.evaluate(R)
      page.set_viewport_size({'width':1080,'height':700})
      traveled(page,new,65)
      last=page.evaluate(R)
      assert last['roof']['phase']=='held' and last['roof']['draw'] is None,last
    elif case=='stock':assert start['roof'] is None and last['roof'] is None and no_new(),(start,last,paths)
    else:assert last['roof']['phase']=='held' and last['roof']['draw'] is None and (case=='early' or no_new()),(start,last,paths)
   assert not errors,(case,errors)
   out[case]={'first':start,'last':last,'roofModuleRequests':[x for x in paths if roofjs(x)],'errors':errors}
   (a.out/'compiled-controls.json').write_text(json.dumps(out,indent=2)+'\n');print(case,out[case],flush=True)
   page.close()
