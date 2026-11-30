from pathlib import Path
import argparse,functools,json,threading,http.server,hashlib
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
for s in ('dist','chromium','out'):p.add_argument('--'+s,type=Path,required=True)
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=False)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(a.dist)))as srv:
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 flags=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
 with sync_playwright()as p,p.chromium.launch(executable_path=str(a.chromium),args=flags)as browser:
    q=browser.new_page(viewport={'width':1180,'height':712},device_scale_factor=1)
    errs=[]
    q.on('pageerror',lambda e:errs.append(str(e)));q.on('console',lambda e:errs.append(e.text)if e.type=='error' else None)
    q.goto(f'http://127.0.0.1:{srv.server_port}/',wait_until='networkidle')
    q.wait_for_function('window.readonlyReady?.length===2')
    native=q.evaluate('window.readonlyReady')
    assert [n['triangles']for n in native]==[5,1685] and all(n['actualSamples']==4 for n in native)
    assert native[0]['w']==native[1]['w'] and native[0]['h']==native[1]['h']
    output=a.out/'studio.png'
    q.screenshot(path=str(output))
    assert not errs,errs
    (a.out/'receipt.json').write_text(json.dumps({'scope':'Real standalone Three.js model render only; no simulated flight or optical/roof approval.',
      'native':native,'view':[1180,712],'errors':errs,'studioPNG':hashlib.sha256(output.read_bytes()).hexdigest()},indent=2)+'\n')
