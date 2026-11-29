"""Native hobby viewport capture for the detached Westerly Prince forestry workbench."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from hashlib import sha256
from functools import partial
from PIL import Image
from playwright.sync_api import sync_playwright
import argparse, base64, io, json, threading
import numpy as np
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path=='/favicon.ico':
   self.send_response(204);self.end_headers();return
  return super().do_GET()
 def log_message(self,*a):pass
F=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
def h(b):return sha256(b).hexdigest()
def aparse():
 a=argparse.ArgumentParser(description=__doc__)
 for k in ('dist','out','chromium','seal'):a.add_argument('--'+k,type=Path,required=True)
 return a.parse_args()
def main():
 a=aparse()
 assert a.dist.is_dir() and a.chromium.is_file()
 report={'scope':'Detached studio proxy/crown/finish from the same fixed previously measured virtual camera. Not player, true stock, survey of trees, or map placement.',
   'verifiedStudioSealSHA256':h(a.seal.read_bytes()),'viewportCSS':[1080,700],'frames':{},'errors':[],'originalRequests':[]}
 a.out.mkdir(parents=True,exist_ok=False)
 def close_report(): (a.out/'receipt.json').write_text(json.dumps(report,indent=2)+'\n')
 with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(a.dist))) as http,sync_playwright() as pw:
  t=threading.Thread(target=http.serve_forever,daemon=True);t.start()
  host=f'http://127.0.0.1:{http.server_port}'
  try:
   with pw.chromium.launch(executable_path=str(a.chromium),args=F) as br:
    page=br.new_page(viewport={'width':1080,'height':700},device_scale_factor=1,service_workers='block')
    err=report['errors']
    page.on('pageerror',lambda e:err.append(str(e)))
    page.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
    def response(r):
     if not r.url.startswith(host+'/'):err.append('Unrequested remote response: '+r.url);return
     if r.status>=400:err.append('HTTP '+str(r.status)+' '+r.url)
     report['originalRequests'].append([r.url.removeprefix(host),r.status])
    page.on('response',response)
    page.on('requestfailed',lambda r:err.append('Request failure '+r.url))
    page.goto(host,wait_until='domcontentloaded')
    page.wait_for_function("window.woodlandStudy?.ready === true",timeout=50000)
    for cut in ('300','650'):
     q=report['frames'][cut]={}
     for key,stage in [('reference','reference'),('crown','crown'),('finish','finish'),('again','finish'),('restore','reference')]:
      f=page.evaluate("""async ([cut,arm])=>{
       const api=window.woodlandStudy,c=document.querySelector('#woodland');
       const stats=api.set(cut,arm);
       const g=c.getContext('webgl2');
       if(!g||g.isContextLost())throw Error('actual WebGL2 missing');
       const rgba=new Uint8Array(c.width*c.height*4);
       g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,rgba);
       if(g.getError()!==g.NO_ERROR)throw Error('actual RGBA readback failure');
       const size=[c.width,c.height,window.devicePixelRatio,g.getParameter(g.SAMPLES)];
       const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',rgba)),h=>h.toString(16).padStart(2,'0')).join('');
       return {size,stats,sha,png:c.toDataURL('image/png')};
      }""",[cut,stage])
      assert not err and f['size']==[1080,700,1,4],f.get('size')
      stats=f['stats']
      assert (stats['frame'],stats['look'],stats['width'],stats['height'],stats['SAMPLES'])==(cut,stage,1080,700,4)
      if 'reference' in q:
       pin=q['reference']['stats']
       assert all(stats[k]==pin[k] for k in ('p','v','eye','localView','origin','crop'))
      b=base64.b64decode(f.pop('png').split(',',1)[1],validate=True)
      raw=np.asarray(Image.open(io.BytesIO(b)).convert('RGBA'))
      assert raw.shape==(700,1080,4) and h(raw[::-1].tobytes())==f['sha']
      f['asset']=f'{cut}-{key}.png';f['pngSHA256']=h(b);(a.out/f['asset']).write_bytes(b)
      q[key]=f;close_report()
     assert q['reference']['sha']==q['restore']['sha'] and q['finish']['sha']==q['again']['sha']
     assert not err
     print(cut, *[q[k]['stats']['actual'] for k in ('reference','crown','finish')],flush=True)
  finally:http.shutdown();t.join(3);close_report()
if __name__=='__main__':main()
