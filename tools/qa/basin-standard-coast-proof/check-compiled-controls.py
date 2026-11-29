"""Observe the unmodified compiled opt-in and its all-or-original boot controls."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright
Q=argparse.ArgumentParser()
for n in ('dist','out'):Q.add_argument('--'+n,type=Path,required=True)
Q.add_argument('--chromium',required=True)
Q.add_argument('--cases',default='candidate,candidate-sand-off,stock,legacy,bank404,channelCorrupt,foreignDispatch,foreignAtlas')
a=Q.parse_args();a.out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
FLAGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
paths=('basin-head-channel.rg.gz','basin-bank-terrain-v2.cm.gz')
read="""()=>({mode:window.islandAirDiagnostics.mode,site:window.islandAirDiagnostics.site,
 x:window.islandAirDiagnostics.x,z:window.islandAirDiagnostics.z,y:window.islandAirDiagnostics.altitude,
 local:window.islandAirBasinStandardCoast??null,
 sand:window.islandAirDiagnostics.basinSandStandard??null,
 shore:window.islandAirDiagnostics.basinShoreline??null,
 actors:[window.islandAirDiagnostics.basinFootbridge,window.islandAirDiagnostics.basinCannery,window.islandAirDiagnostics.basinWharf]})"""
r={}
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as host,sync_playwright()as pw:
 threading.Thread(target=host.serve_forever,daemon=True).start()
 with pw.chromium.launch(executable_path=a.chromium,args=FLAGS)as browser:
  for case in a.cases.split(','):
   page=browser.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);requests=[];errors=[]
   page.on('request',lambda v:requests.append(urlsplit(v.url).path) if '/world/' in v.url else None)
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda e:errors.append(e.text)if e.type=='error' else None)
   if case=='bank404':
    page.route('**/basin-bank-terrain-v2.cm.gz',lambda q:q.fulfill(status=404,body='fixture not available'))
   if case=='channelCorrupt':
    def corrupt(q):
     d=bytearray((a.dist/urlsplit(q.request.url).path.lstrip('/')).read_bytes());d[40]^=8
     q.fulfill(status=200,body=bytes(d),content_type='application/octet-stream')
    page.route('**/basin-head-channel.rg.gz',corrupt)
   tail={'stock':'','legacy':'&basinChannel','candidate-sand-off':'&basinStandardCoast&stockBasinSand'}.get(case,'&basinStandardCoast')
   page.goto(f'http://127.0.0.1:{host.server_port}/?departure=basin-head-low&diagnostics'+tail,wait_until='domcontentloaded')
   page.wait_for_function("window.islandAirDiagnostics?.site==='basin-head-low'&&window.islandAirDiagnostics?.mode==='dispatch'",timeout=155000)
   is_good=case in ('candidate','candidate-sand-off','foreignDispatch','foreignAtlas')
   if is_good:
    page.wait_for_function("window.islandAirBasinStandardCoast?.phase==='ready'&&window.islandAirBasinStandardCoast.lod===112 && /ready/i.test(document.querySelector('#local-scenery')?.textContent??'')",timeout=55000)
   if case in ('bank404','channelCorrupt'):
    page.wait_for_function("window.islandAirBasinStandardCoast?.phase==='stock'",timeout=40000)
   first=page.evaluate(read);counts_before=len(requests)
   if case in ('foreignDispatch','foreignAtlas'):
    if case=='foreignAtlas':
     page.locator('#nav-map').click()
     page.wait_for_function("window.islandAirDiagnostics?.mode==='map'")
     page.locator('#map-site').select_option(index=0)
     with page.expect_navigation(wait_until='domcontentloaded'):page.locator('#fly-here').click()
    else:
     with page.expect_navigation(wait_until='domcontentloaded'):page.locator('#site').select_option(index=0)
    page.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site!=='basin-head-low'",timeout=100000)
    assert 'basinStandardCoast' not in parse_qs(urlsplit(page.url).query,keep_blank_values=True)
    assert not any(p.endswith(paths) for p in requests[counts_before:])
   else:
    page.locator('button#start').click()
    page.wait_for_function("""([x,z])=>window.islandAirDiagnostics?.mode==='flight'&&
      Math.hypot(window.islandAirDiagnostics.x-x,window.islandAirDiagnostics.z-z)>=105""",arg=[first['x'],first['z']],timeout=100000)
   last=page.evaluate(read)
   used=[p for p in requests if p.endswith(paths)]
   if is_good:assert len(used)==2 and first['local']['inlet'] and first['local']['groundSafe'],(case,first,used,errors)
   if case=='stock':assert not used and first['local'] is None
   if case in ('bank404','channelCorrupt'):assert len(used)==2 and not last['local']['inlet'] and not last['local']['groundSafe']
   if case=='candidate-sand-off':assert last['sand'] is None
   if case=='candidate':assert last['sand']['active'],last
   benign=(case=='bank404' and [e for e in errors if '404' not in e]) or (case!='bank404' and errors)
   assert not benign,(case,benign)
   r[case]={'initial':first,'last':last,'packRequests':used,'worldRequestsAfterControl':requests[counts_before:],'errors':errors}
   (a.out/'compiled-controls.json').write_text(json.dumps(r,indent=2)+'\n');print(case,r[case],flush=True)
   page.close()
