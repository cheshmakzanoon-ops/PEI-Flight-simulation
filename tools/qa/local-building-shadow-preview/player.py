"""Drive the opt-in shadow preview through the ordinary compiled player."""
import argparse,functools,hashlib,http.server,json,re,threading
from pathlib import Path
from urllib.parse import parse_qs,urlsplit
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser(description=__doc__)
for s in ('dist','chromium','out'):p.add_argument('--'+s,type=Path,required=True)
p.add_argument('--flag',required=True)
p.add_argument('--enable-label',default='Preview local building shadows|Preview shadows|Enable local building shadows|Open local building shadows|Use local building shadows')
p.add_argument('--disable-label',default='Turn off|Turn off local building shadows|Close local building shadows|Use standard lighting')
p.add_argument('--site',default='charlottetown-north-roofs')
p.add_argument('--toggle',default='#local-building-shadows-toggle')
p.add_argument('--probe-conflicts',action='store_true')
p.add_argument('--site-label',default='Charlottetown · northern rooftops')
o=p.parse_args();o.out.mkdir(parents=True,exist_ok=False)
BASE='/PEI-Flight-simulation/'
class Server(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
 def translate_path(self,path):
    prefix=urlsplit(path).path
    return super().translate_path('/'+prefix.removeprefix(BASE) if prefix.startswith(BASE) else '/unavailable')
report={'scope':'Compiled ordinary player with genuine Dispatch controls, cloud software Chromium; no user-GPU performance claim.',
 'errors':[],'steps':{}}
def save():(o.out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=str(o.dist.resolve())))as srv,sync_playwright()as pw:
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 root=f'http://127.0.0.1:{srv.server_port}{BASE}'
 flags=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
 def add(page):
    page.on('pageerror',lambda e:report['errors'].append(str(e)))
    page.on('console',lambda e:report['errors'].append(e.text) if e.type=='error' else None)
    page.set_default_timeout(130000)
 def state(tab):
    return tab.evaluate("""()=>{const d=window.islandAirDiagnostics;return {site:d.site,mode:d.mode,camera:d.camera,x:d.x,z:d.z,altitude:d.altitude,heading:d.heading,
      ground:d.groundY,draw:d.drawCalls,triangles:d.triangles,scenery:d.buildingShadows,buildingTiles:d.buildingTiles,issues:d.layerWarnings};}""")
 def dispatch(tab,site=None):
    tab.wait_for_function("""s=>{const d=window.islandAirDiagnostics;return d?.mode==='dispatch'&&(!s||d.site===s)
      &&d.buildingTiles?.ready>0&&d.buildingTiles.pending===0&&d.buildingTiles.loading===0;}""",arg=site,timeout=145000)
    return state(tab)
 def reveal(tab):
    menu=tab.locator('details.scenery-reviews')
    if not menu.evaluate('(node)=>node.open'):
        menu.locator('summary').click()
 def switch(tab,label):
    reveal(tab)
    b=tab.locator(o.toggle); assert b.count()==1 and b.is_visible() and b.is_enabled()
    assert re.search(label,b.get_attribute('aria-label') or b.inner_text(),re.I),(label,b.inner_text())
    return b
 def pars(tab):return parse_qs(urlsplit(tab.url).query,keep_blank_values=True)
 def screenshot(tab,name):
    x=o.out/(name+'.png');tab.screenshot(path=str(x),timeout=130000)
    return {'name':x.name,'sha256':hashlib.sha256(x.read_bytes()).hexdigest()}
 try:
  with pw.chromium.launch(executable_path=str(o.chromium),args=flags)as b:
   t=b.new_page(viewport={'width':1180,'height':760},device_scale_factor=1); add(t)
   t.goto(root+'?departure='+o.site+'&diagnostics#dispatch',wait_until='domcontentloaded')
   old=dispatch(t,o.site)
   assert old['scenery'] is None and o.flag not in pars(t) and 'buildingShadows'not in pars(t)
   assert t.locator('#site option:checked').inner_text()==o.site_label
   enable=switch(t,o.enable_label)
   report['steps']['stock']={'diagnostics':old,'selector':enable.inner_text(),'image':screenshot(t,'stock-dispatch')}
   save()
   with t.expect_navigation(wait_until='domcontentloaded'):
    enable.focus();t.keyboard.press('Enter')
   entered=dispatch(t,o.site)
   assert entered['scenery'] is not None and o.flag in pars(t) and 'buildingShadows'not in pars(t)
   assert pars(t)['departure']==[o.site] and urlsplit(t.url).fragment=='dispatch' and urlsplit(t.url).path==BASE
   assert t.locator('#site option:checked').inner_text()==o.site_label
   t.wait_for_function("()=>{const s=window.islandAirDiagnostics?.buildingShadows;return s?.active&&s.updates>0&&s.depthDraws>0&&s.depthTriangles>0}",timeout=95000)
   dispatch_on=state(t)
   disable=switch(t,o.disable_label)
   report['steps']['applied']={'diagnostics':dispatch_on,'selector':disable.inner_text(),'image':screenshot(t,'new-preview-dispatch')}
   save()
   t.get_by_role('button',name='Begin flight',exact=True).click()
   t.wait_for_function("()=>window.islandAirDiagnostics?.mode==='flight'&&window.islandAirDiagnostics?.camera==='Chase'",timeout=120000)
   a=state(t)
   t.wait_for_function("""([x,z,u])=>{const d=window.islandAirDiagnostics;
      return d?.mode==='flight'&&Math.hypot(d.x-x,d.z-z)>=110&&d.buildingShadows?.active&&d.buildingShadows.depthDraws>0&&d.buildingShadows.updates>u;}""",arg=[a['x'],a['z'],a['scenery']['updates']],timeout=155000)
   report['steps']['flown']={'diagnostics':state(t),'image':screenshot(t,'new-preview-flight')};save()
   t.keyboard.press('p');t.wait_for_function("window.islandAirDiagnostics?.mode==='paused'")
   t.get_by_role('button',name='Choose departure',exact=True).click()
   returned=dispatch(t,o.site);assert returned['scenery'] is not None
   with t.expect_navigation(wait_until='domcontentloaded'):switch(t,o.disable_label).click()
   removed=dispatch(t,o.site)
   assert removed['scenery'] is None and o.flag not in pars(t) and 'buildingShadows'not in pars(t)
   assert pars(t)['departure']==[o.site] and t.locator('#site option:checked').inner_text()==o.site_label
   report['steps']['removed']={'diagnostics':removed,'preservedDeparture':True,'image':screenshot(t,'stock-restored-dispatch')};save()
   t.close()
   # Existing valued legacy URL remains active without owning the new control.
   v=b.new_page(viewport={'width':980,'height':695},device_scale_factor=1);add(v)
   v.goto(root+'?departure='+o.site+'&diagnostics&buildingShadows=legacy',wait_until='domcontentloaded')
   legacy=dispatch(v,o.site)
   assert pars(v).get('buildingShadows')==['legacy'] and o.flag not in pars(v) and legacy['scenery'] is not None
   reveal(v);legacy_toggle=v.locator(o.toggle)
   assert not legacy_toggle.count() or not legacy_toggle.is_visible() or legacy_toggle.is_disabled()
   report['steps']['legacy']={'configuration':pars(v),'diagnostics':legacy};v.close()
   if o.probe_conflicts:
    x=b.new_page(viewport={'width':390,'height':760},device_scale_factor=1);add(x)
    x.goto(root+'?departure='+o.site+'&diagnostics&'+o.flag+'&cropRowsReview#coexist',wait_until='domcontentloaded')
    denied=dispatch(x,o.site)
    assert denied['scenery'] is None and 'cropRowsReview' in pars(x) and o.flag in pars(x)
    reveal(x)
    assert x.evaluate('document.documentElement.scrollWidth===innerWidth')
    report['steps']['conflict']={'preservedExplicitStudy':True,'previewNotMounted':True,'image':screenshot(x,'conflict-mobile')};x.close()
   assert report['errors']==[]
 finally:save()
