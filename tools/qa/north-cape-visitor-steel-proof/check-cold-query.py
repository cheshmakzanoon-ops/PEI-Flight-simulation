#!/usr/bin/env python3
"""Compare cold malformed/foreign queries against the literal old bundle."""
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import argparse,http.server,functools,threading,json
q=argparse.ArgumentParser()
for k in ('baseline','candidate','out'):q.add_argument('--'+k,type=Path,required=True)
q.add_argument('--chromium',required=True);a=q.parse_args()
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
FLAGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
states={}
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.baseline)))as old,http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.candidate)))as new,sync_playwright()as pw:
 for host in (old,new):threading.Thread(target=host.serve_forever,daemon=True).start()
 with pw.chromium.launch(executable_path=a.chromium,args=FLAGS)as browser:
  for probe,tail in {
   'foreign-kings':'departure=kings-sand-dunes&northCapeVisitorSteel',
   'byte-alias':'departure=northcape-light-low&%6eorthCapeVisitorSteel',
   'duplicate':'departure=northcape-light-low&northCapeVisitorSteel&northCapeVisitorSteel',
   'payload':'departure=northcape-light-low&northCapeVisitorSteel=1',
  }.items():
   got=[]
   for host in (old,new):
    page=browser.new_page(viewport={'width':1080,'height':700},device_scale_factor=1)
    errors=[];requests=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text)if e.type=='error' else None)
    page.on('request',lambda e:requests.append(urlsplit(e.url).path))
    page.goto(f'http://127.0.0.1:{host.server_port}/?diagnostics&'+tail,wait_until='domcontentloaded')
    page.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.detail?.ready>0",timeout=60000)
    result=page.evaluate("""()=>({site:window.islandAirDiagnostics.site,
     light:window.islandAirNorthCapeLightPreview?.phase??null,roof:window.islandAirNorthCapeVisitorSteel??null,
     cue:document.querySelector('#local-scenery')?.textContent||'',
     departureOptions:[...document.querySelectorAll('#site option')].map(x=>x.textContent)})""")
    assert not errors,errors
    assert result['roof'] is None and not any(Path(p).name.startswith('visitor-steel-') for p in requests)
    got.append(result);page.close()
   assert got[0]==got[1],(probe,got)
   states[probe]={'unchanged':True,'site':got[0]['site'],'lighthousePhase':got[0]['light'],'optionCount':len(got[0]['departureOptions'])}
   (a.out/'cold-query-replay.json').write_text(json.dumps(states,indent=2)+'\n')
