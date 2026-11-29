import json,os,re,subprocess,sys,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
d=Path(sys.argv[1]);port=int(sys.argv[2]);url=f'http://127.0.0.1:{port}'
server=subprocess.Popen([sys.executable,str(d/'qa/serve.py'),'--port',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
receipt={'scope':'Actual World.surface method called by the flight solver in a local private browser fixture. No gameplay state is changed and the original function is restored immediately.','outsideRequests':[],'errors':[]}
target=d/'native-contact.json'
try:
 for _ in range(100):
  try:urllib.request.urlopen(url+'/').close();break
  except OSError:time.sleep(.15)
 with sync_playwright()as p:
  b=p.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  tab=b.new_page(viewport={'width':960,'height':560},device_scale_factor=1,service_workers='block')
  tab.on('pageerror',lambda e:receipt['errors'].append(str(e)))
  tab.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda a:(receipt['outsideRequests'].append(a.request.url),a.abort()))
  tab.add_init_script('window.__capeCohortQA=true')
  tab.goto(url+'/?departure=cape-bear-museum-low&diagnostics',wait_until='domcontentloaded')
  tab.wait_for_function("window.__capeCohortState?.().mode==='dispatch'&&window.__capeCohortState?.().ready",timeout=150000)
  tab.get_by_role('button',name='Begin flight',exact=True).click()
  tab.wait_for_function("window.__capeCohortState?.().mode==='flight'&&window.__capeCohortState().t>=.28&&window.__qaCapeContactReady?.()",timeout=120000)
  receipt['outcome']=tab.evaluate('window.__qaCapeContact()')
  b.close()
 assert not receipt['errors'] and not receipt['outsideRequests']
 print(json.dumps(receipt,indent=2),flush=True)
finally:
 target.write_text(json.dumps(receipt,indent=2)+'\n')
 server.terminate()
