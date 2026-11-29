#!/usr/bin/env python3
"""Observe the unmodified browser build, before any North Cape visual proof."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chromium',required=True)
p.add_argument('--cases',default='clean,stock,wind,detail,legacy');a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
FLAGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']

a.cases=a.cases if a.cases!='clean,stock,wind,detail,legacy' else 'synthetic,delayed,from-atlas,view-reentry,stock-card,wind'
neutral="""()=>({light:window.islandAirNorthCapeLightPreview??null,mode:window.islandAirDiagnostics.mode,site:window.islandAirDiagnostics.site,camera:window.islandAirDiagnostics.camera,x:window.islandAirDiagnostics.x,z:window.islandAirDiagnostics.z,wind:window.islandAirDiagnostics.northCape??null})"""
def read(page):return page.evaluate(neutral)
wait_ready="""window.islandAirNorthCapeLightPreview?.phase==='ready'&&window.islandAirDiagnostics?.mode==='dispatch'&&/ready/i.test(document.querySelector('#local-scenery')?.textContent??'')"""
wait_motion="""([x,z])=>window.islandAirDiagnostics?.mode==='flight'&&Math.hypot(window.islandAirDiagnostics.x-x,window.islandAirDiagnostics.z-z)>=55"""
data={}
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist))) as server,sync_playwright() as pw:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 with pw.chromium.launch(executable_path=a.chromium,args=FLAGS) as browser:
  for case in a.cases.split(','):
   page=browser.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);errors=[];requests=[];held=[]
   page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda msg:errors.append(msg.text)if msg.type=='error' else None)
   page.on('request',lambda req:requests.append(req.url.split('/')[-1]) if 'north-cape-light-preview-' in req.url else None)
   if case=='delayed':page.route('**/assets/north-cape-light-preview-*.js',lambda rr:held.append(rr))
   site='northcape-wind-low' if case=='wind' else 'northcape-light-low'
   suffix='&stockNorthCapeLight' if case=='stock-card' else ''
   page.goto(f'http://127.0.0.1:{server.server_port}/?departure={site}&diagnostics'+suffix,wait_until='domcontentloaded')
   page.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site===location.search.split('departure=')[1].split('&')[0]",timeout=120000)
   if case=='delayed':page.wait_for_function("performance.getEntriesByType('navigation').length>0")
   elif case not in ('stock-card','wind'):page.wait_for_function(wait_ready,timeout=120000)
   before=read(page); rec={'before':before,'requestsBeforeAction':list(requests)}
   if case=='stock-card':
    assert not requests, (case,requests)
    b=page.locator('#landmark-preview-switch')
    assert not b.is_hidden(), 'missing in-game stock compare'
    with page.expect_navigation(wait_until='domcontentloaded'):
     b.click()
    page.wait_for_function(wait_ready,timeout=120000);rec['afterButton']=read(page);assert 'stockNorthCapeLight' not in page.url
   else:
    if case=='synthetic':page.evaluate("document.querySelector('button#start').click()")
    elif case=='from-atlas':
     page.locator('#nav-map').click();page.wait_for_function("window.islandAirDiagnostics?.mode==='map'")
     page.locator('#map-site').select_option(label='North Cape · lighthouse low pass')
     page.locator('#fly-here').click()
    else:
     if case=='delayed':
      for _ in range(70):
       if held:break
       page.wait_for_timeout(500)
      assert len(held)==1,(held,read(page))
     page.locator('button#start').click()
    page.wait_for_function("window.islandAirDiagnostics?.mode==='flight'",timeout=35000)
    if case=='delayed':
     r=held[0];r.fulfill(path=str(a.dist/urlsplit(r.request.url).path.lstrip('/')),content_type='application/javascript')
    if case=='view-reentry':
     page.wait_for_function("window.islandAirNorthCapeLightPreview?.solidDraws===1&&window.islandAirNorthCapeLightPreview?.paneDraws===1",timeout=65000)
     rec['firstFlight']=read(page)
     page.keyboard.press('v')
     page.wait_for_function("window.islandAirDiagnostics?.camera==='Cockpit'&&!window.islandAirNorthCapeLightPreview?.mounted")
     rec['cockpit']=read(page)
     page.locator('#nav-pause').click();page.locator('#site-list').click()
     page.wait_for_function(wait_ready,timeout=95000)
     rec['freshDispatch']=read(page);assert rec['freshDispatch']['camera']=='Chase'
     page.locator('button#start').click()
     page.wait_for_function("window.islandAirNorthCapeLightPreview?.solidDraws===1&&window.islandAirNorthCapeLightPreview?.paneDraws===1",timeout=65000)
    else:
     row=read(page);page.wait_for_function(wait_motion,arg=[row['x'],row['z']],timeout=65000)
    after=read(page);rec['after']=after
    if case in ('synthetic','delayed','from-atlas'):
     assert after['site']=='northcape-light-low' and (before['x']+60641.94124825952)**2+(before['z']+61909.001129262324)**2<1e-12, (before,after)
     assert all(not after['light'][k] for k in ('mounted','solidDraws','paneDraws')),after
    elif case=='wind': assert after['light'] is None and after['wind'] and after['wind']['registered']==16 and not requests,after
   rec.update(errors=errors,requests=requests)
   data[case]=rec
   (a.out/'controls.json').write_text(json.dumps(data,indent=2)+'\n');print(case,rec,flush=True)
   assert not errors,rec
   page.close()
