#!/usr/bin/env python3
"""Exact ordinary compiled Cape Egmont Dispatch/Atlas and old menu parity."""
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import argparse,http.server,functools,threading,json,hashlib
q=argparse.ArgumentParser()
for k in ('baseline','candidate','out'):q.add_argument('--'+k,type=Path,required=True)
q.add_argument('--chromium',required=True);a=q.parse_args();a.out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
F=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
id='cape-egmont-coastal-pass'; name='Cape Egmont · coastal pass'
R="""()=>({
 mode:window.islandAirDiagnostics.mode,site:window.islandAirDiagnostics.site,
 x:window.islandAirDiagnostics.x,z:window.islandAirDiagnostics.z,altitude:window.islandAirDiagnostics.altitude,
 order:[...document.querySelectorAll('#site option')].map(x=>[x.value,x.textContent]),
 marker:document.querySelector('#local-scenery')?.textContent??''
})"""
results={}
def state(page):return page.evaluate(R)
def open(browser,host,query):
 p=browser.new_page(viewport={'width':1080,'height':700},device_scale_factor=1)
 failed=[]; requests=[]
 p.on('pageerror',lambda e:failed.append(str(e)))
 p.on('console',lambda e:failed.append(e.text)if e.type=='error'else None)
 p.on('request',lambda e:requests.append(urlsplit(e.url).path))
 p.goto(f'http://127.0.0.1:{host.server_port}/?diagnostics'+query,wait_until='domcontentloaded')
 p.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.detail?.ready>0",timeout=70000)
 return p,failed,requests
def digest(o):return hashlib.sha256(json.dumps(o,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def save():(a.out/'ordinary-egmont-entry.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.baseline)))as old,http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.candidate)))as new,sync_playwright()as pw:
 for srv in old,new:threading.Thread(target=srv.serve_forever,daemon=True).start()
 with pw.chromium.launch(executable_path=a.chromium,args=F)as b:
  for case,query in ('standard',''),('detail','&scenery=detail'):
   p,err,req=open(b,old,query);prev=state(p)
   assert not err,(case,err)
   p.close()
   p,err,req=open(b,new,query);cur=state(p)
   assert cur['site']==prev['site']=='cavendish' and cur['order'][:-1]==prev['order'] and cur['order'][-1][1]==name and not err,(case,cur,prev,err)
   results[case]={'unchangedDefault':cur['site'],'oldCount':len(prev['order']),'newCount':len(cur['order']),'oldOrderDigest':digest(prev['order']),'newLast':cur['order'][-1]}
   p.close();save()
  p,err,req=open(b,new,'&departure='+id);start=state(p)
  assert start['site']==id and start['order'][-1][1]==name
  p.locator('button#start').click()
  p.wait_for_function("([x,z])=>window.islandAirDiagnostics?.mode==='flight'&&window.islandAirDiagnostics?.site==='cape-egmont-coastal-pass'&&Math.hypot(window.islandAirDiagnostics.x-x,window.islandAirDiagnostics.z-z)>660",arg=[start['x'],start['z']],timeout=240000)
  end=state(p)
  # No new locale-specific art/grade asset should be requested by the ordinary route.
  assert not err and not any('cape-egmont' in v for v in req),(err,req)
  results['bookmark']={'start':[start['x'],start['z'],start['altitude']],'realFlightAt':[end['x'],end['z'],end['altitude']],
   'plainArtGradeRequests':[v for v in req if 'cape-egmont' in v],'errors':err}
  p.close();save()
  p,err,req=open(b,new,'');p.locator('#site').select_option(label=name)
  p.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site==='cape-egmont-coastal-pass'",timeout=55000)
  assert not err,err
  results['ordinarySelect']={'site':state(p)['site'],'errors':err};p.close();save()
  p,err,req=open(b,new,'');p.locator('#nav-map').click()
  p.locator('#map-site').select_option(label=name);p.locator('#fly-here').click()
  p.wait_for_function("window.islandAirDiagnostics?.mode==='flight'&&window.islandAirDiagnostics?.site==='cape-egmont-coastal-pass'",timeout=65000)
  assert not err,err
  results['atlas']={'site':state(p)['site'],'singleUserAction':'Fly from here','errors':err};p.close();save()
