"""Recheck the actual stock toggle, older opt-in roof/wall views and both-option refusal."""
from pathlib import Path
import json,sys,os,re,shutil
from playwright.sync_api import sync_playwright
u=sys.argv[1].rstrip('/');dst=Path(sys.argv[2]);R={'observations':{},'errors':[]}
def save():dst.write_text(json.dumps(R,indent=1)+'\n')
with sync_playwright()as w:
 b=w.chromium.launch(executable_path=os.getenv('PEI_CHROME')or shutil.which('chromium')or None,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disk-cache-size=4194304'])
 p=b.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block');p.set_default_timeout(85000)
 def err(x):R['errors'].append(str(x)[:1500]);save()
 p.on('pageerror',err);p.on('console',lambda m:err(m.text)if m.type=='error'else None);p.route(re.compile(r'^(?!'+re.escape(u)+r'/)https?://'),lambda q:(err('foreign '+q.request.url),q.abort()))
 def wait(s):p.wait_for_function(s)
 def rec(k,v):R['observations'][k]=v;save();print(k,v,flush=True)
 def actualflat():return p.evaluate('window.__erDelayed()')
 def state():return p.evaluate('window.__erState()')
 def begin():p.get_by_role('button',name='Begin flight',exact=True).click();wait('window.__erState?.().mode==="flight"')
 def go(s):p.goto(u+'/?departure=east-light&diagnostics'+s,wait_until='domcontentloaded');wait('window.__erState?.().mode==="dispatch"&&window.__erState().count===11988')
 go('&stockEastPointRoofs=1');a=actualflat();assert not a['state']['standard'] and not a['state']['promoted']and a['count']==11988 and a['drawn']==1
 rec('flatOriginal',{'route':p.url.split('?')[-1],'action':p.get_by_role('button',name='Use Standard roof form',exact=True).inner_text(),'real':a});p.get_by_role('button',name='Use Standard roof form',exact=True).click()
 wait('window.__erState?.().mode==="dispatch"&&window.__erState().count===12090&&window.__erState().promoted')
 assert state()['standard'];rec('normalViaButton',{'route':p.url.split('?')[-1],'action':p.get_by_role('button',name='Use original flat roof',exact=True).inner_text(),'real':state()})
 p.get_by_role('button',name='Use original flat roof',exact=True).click();wait('window.__erState?.().count===11988&&!window.__erState().standard');a=actualflat();assert a['drawn']==1;rec('roundTripOriginal',{'route':p.url.split('?')[-1],'real':a})
 go('&eastPointRimPreview=1');wait('window.islandAirEastPointRimPreview?.phase==="ready"');assert not state()['standard'];begin();wait('window.islandAirEastPointRimPreview?.submitted===true');rec('legacyTwoRoof',{'state':state(),'preview':p.evaluate('window.islandAirEastPointRimPreview'),'renderedNativeByExistingGuard':True});assert state()['count']==11988
 go('&eastPointWallPreview=1');wait('window.islandAirDiagnostics?.eastPointWalls?.phase==="ready"');assert not state()['standard'];begin();wait('window.islandAirDiagnostics?.eastPointWallSubmitted');rec('legacyFittedWall',{'state':state(),'preview':p.evaluate('window.islandAirDiagnostics.eastPointWalls')});assert state()['count']==11988
 go('&eastPointRimPreview=1&eastPointWallPreview=1');assert not state()['standard'];a=actualflat();assert a['drawn']==1 and not a['state']['promoted'];wait('window.islandAirDiagnostics!==undefined');assert p.evaluate('!window.islandAirEastPointRimPreview&&!window.islandAirDiagnostics.eastPointWallSubmitted');rec('conflictingLegacyOptions',{'real':a,'bothOriginal':True});b.close();assert not R['errors'];print('complete',flush=True)
