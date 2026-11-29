from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os,json,time,re
D=Path(sys.argv[2]);D.mkdir();report={'cases':{},'userAgent':'real local Chromium, public product code without QA hooks','errors':[]}
def save():(D/'receipt.json').write_text(json.dumps(report,indent=2)+'\n')
base='http://127.0.0.1:'+sys.argv[1];route=base+'/?departure=georgetown-low';on=route+'&georgetownWoodlandAir=1&diagnostics'
with sync_playwright()as p:
 br=p.chromium.launch(executable_path=os.getenv('PEI_CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 try:
  def tab(w=1200,h=760):
   b=br.new_page(viewport={'width':w,'height':h},device_scale_factor=1,service_workers='block');b.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda rt:rt.abort());b.on('pageerror',lambda e:report['errors'].append(str(e)));return b
  for case,uri in [('plain',route+'&diagnostics'),('conflict',on+'&woodland3D')]:
   b=tab();b.goto(uri,wait_until='domcontentloaded');b.wait_for_function('window.islandAirDiagnostics!==undefined',timeout=90000);card=b.locator('#landmark-preview-switch').get_attribute('aria-label')
   flag=b.evaluate('window.islandAirGeorgetownWoodland??null');assert flag is None;report['cases'][case]={'controller':flag,'card':card};save();b.close()
  b=tab();seen=[];b.on('response',lambda r:seen.append([r.url.replace(base,''),r.status,r.request.resource_type])if 'canopy.webp'in r.url else None);b.goto(on,wait_until='domcontentloaded')
  b.wait_for_function("['ready','stock'].includes(window.islandAirGeorgetownWoodland?.phase)",timeout=90000)
  st=b.evaluate('window.islandAirGeorgetownWoodland');note=b.locator('#local-scenery').inner_text();report['cases']['genuineDispatch']={'state':st,'note':note,'atlasRequests':seen};save();print('PRODUCT DISPATCH',st,note,flush=True);assert st['phase']=='ready'and not st['admitted']and st['draws']==0 and'ready'in note
  b.get_by_role('button',name='Begin flight',exact=True).click();b.wait_for_function('window.islandAirGeorgetownWoodland?.draws>=4',timeout=70000)
  report['cases']['trueBegin']=b.evaluate('window.islandAirGeorgetownWoodland');save();print('FLY',report['cases']['trueBegin'],flush=True)
  b.keyboard.press('p');b.wait_for_timeout(650);report['cases']['paused']=b.evaluate('window.islandAirGeorgetownWoodland');assert report['cases']['paused']['admitted']
  b.keyboard.press('p');b.wait_for_timeout(300);b.keyboard.press('v');b.wait_for_function('window.islandAirGeorgetownWoodland?.admitted===false',timeout=20000)
  report['cases']['cameraRetired']=b.evaluate('window.islandAirGeorgetownWoodland');save();b.close()
  assert not report['errors'];report['pass']=True
 except BaseException as e:report['failure']=str(e);raise
 finally:save();br.close()
