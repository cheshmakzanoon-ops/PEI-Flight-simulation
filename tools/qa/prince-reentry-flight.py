"""Real UI same-route reentry; unrelated North Cape option cannot block terrain choice."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from hashlib import sha256
import sys,json,re,os
port=int(sys.argv[1]);url=f'http://127.0.0.1:{port}'
expected=-54577.632954816676 # coarse reference, exact same-page first x retained at runtime
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':760,'height':480},device_scale_factor=1,service_workers='block')
 p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda z:z.abort())
 errors=[];requests=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda q:requests.append(q.url)if '/terrain-adaptive/v1/' in q.url else None)
 p.goto(url+'/?departure=prince-grassland&diagnostics&northCapeStandReview&stockNorthCapeStandReview',wait_until='domcontentloaded')
 def ready():
  p.wait_for_function('''()=>{const d=window.islandAirDiagnostics;return d?.site==="prince-grassland"&&d.mode==="dispatch"&&d.princeLandscapeReady&&
    document.querySelector("#prince-landscape-info")?.textContent.startsWith("Measured terrain is ready.");}''',timeout=130000)
 def pos():
  return p.evaluate('''()=>{const d=window.islandAirDiagnostics;return {x:d.x,z:d.z,y:d.altitude,mode:d.mode,active:d.princeLandscape,ready:d.princeLandscapeReady};}''')
 def start(x,active):
  p.get_by_role('button',name='Begin flight',exact=True).click()
  p.wait_for_function('''([x,a])=>{const d=window.islandAirDiagnostics;return d?.mode==="flight"&&d.princeLandscape===a&&d.x>x+10}''',arg=[x,active],timeout=80000)
  return pos()
 def return_to_dispatch():
  p.keyboard.press('Escape')
  p.wait_for_function("window.islandAirDiagnostics?.mode==='paused'",timeout=40000)
  p.locator('#site-list').click()
  p.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'",timeout=40000)
 ready();first=pos()
 button=p.locator('#prince-landscape-switch')
 assert button.is_enabled()and button.inner_text()=='Use original ground'
 a=start(first['x'],True);return_to_dispatch()
 ready();second=pos()
 assert first==second and abs(first['x']-expected)<.1,(first,second)
 b2=start(second['x'],True);return_to_dispatch()
 ready()
 before=len(requests);button.click()
 p.wait_for_url(re.compile('stockPrinceLandscape'))
 p.wait_for_function("window.islandAirDiagnostics?.mode==='dispatch'&&window.islandAirDiagnostics?.site==='prince-grassland'",timeout=120000)
 assert 'northCapeStandReview' in p.url and 'stockNorthCapeStandReview'in p.url
 assert button.is_enabled()and button.inner_text()=='Use measured ground'
 physicalStock=pos()
 c=start(physicalStock['x'],False)
 assert not errors and len(requests)==before and not physicalStock['ready'],(errors,requests,physicalStock)
 output={'scope':'Real Standard app with unrelated North Cape keys, two genuine same-route Starts and original-ground veto. No graphics or controllers instrumented.','firstDispatch':first,'firstFlight':a,'returnedDispatch':second,'secondFlight':b2,'stockDispatch':physicalStock,'stockFlight':c,'newSignedReliefRequestsInStockMode':len(requests)-before,'pageErrors':errors,'completed':True}
 Path('reentry-receipt.json').write_text(json.dumps(output,indent=2)+'\n')
 b.close()
