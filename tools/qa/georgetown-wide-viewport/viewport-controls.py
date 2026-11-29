"""Uninstrumented real viewer controls for exact 16:9 1x profile."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,re,os,json

port=int(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir();base=f'http://127.0.0.1:{port}'
opts='/?departure=georgetown-low&georgetownWoodlandAir=1&diagnostics'
j={'scope':'Real viewer only, third exact viewport prospectively; no shader override or browser camera posing',
   'pass':False,'cases':{},'errors':[]}
def save():(out/'receipt.json').write_text(json.dumps(j,indent=2,allow_nan=False)+'\n')
with sync_playwright() as run:
    br=run.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
    def tab(w=1280,h=720,ratio=1):
        pg=br.new_page(viewport={'width':w,'height':h},device_scale_factor=ratio,service_workers='block')
        pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda request:request.abort())
        pg.on('pageerror',lambda e:j['errors'].append(str(e)))
        return pg
    try:
        p=tab()
        p.goto(base+'/?departure=georgetown-low&diagnostics',wait_until='domcontentloaded')
        p.wait_for_function("typeof islandAirDiagnostics!=='undefined'",timeout=90000)
        j['cases']['plainHasNoOptionalController']=p.evaluate('window.islandAirGeorgetownWoodland??null') is None
        assert j['cases']['plainHasNoOptionalController']
        card=p.get_by_role('button',name='Preview Georgetown distant woodland',exact=True)
        assert '1,280 × 720' in p.locator('#landmark-preview-info').inner_text()
        p.add_init_script("document.addEventListener('click',e=>{if(e.target?.closest?.('#start')&&e.isTrusted)sessionStorage.setItem('qaTrustedBegin','true')},true)")
        card.click()
        p.wait_for_url('**georgetownWoodlandAir=1**',timeout=90000)
        p.wait_for_function("window.islandAirGeorgetownWoodland?.phase==='ready'",timeout=90000)
        j['cases']['manualCardNavigation']=True
        exact=p.evaluate("""()=>{const a=document.querySelector('#world');return [innerWidth,innerHeight,devicePixelRatio,a.width,a.height];}""")
        assert exact==[1280,720,1,1280,720],exact
        j['cases']['requestedExactViewer']=exact
        ready=p.evaluate('islandAirGeorgetownWoodland');assert ready['draws']==0 and ready['admitted'] is False
        j['cases']['deviceReadyNoPaintInDispatch']=ready;save()
        p.get_by_role('button',name='Begin flight',exact=True).click()
        assert p.evaluate("sessionStorage.getItem('qaTrustedBegin')")== 'true'
        j['cases']['trustObservedOnBegin']=True
        p.wait_for_function("window.islandAirGeorgetownWoodland?.draws>=4&&window.islandAirGeorgetownWoodland?.admitted===true",timeout=90000)
        j['cases']['liveAfterRealReady']=p.evaluate('islandAirGeorgetownWoodland');save()
        p.set_viewport_size({'width':1281,'height':720})
        p.wait_for_function("window.islandAirGeorgetownWoodland?.admitted===false",timeout=25000)
        j['cases']['onePixelResizeRetires']=p.evaluate('islandAirGeorgetownWoodland')
        p.set_viewport_size({'width':1280,'height':720});p.wait_for_timeout(3000)
        last=p.evaluate('islandAirGeorgetownWoodland')
        assert last['draws']==0 and last['admitted'] is False
        j['cases']['returnCannotRearm']=last;save();p.close()
        p=tab()
        p.goto(base+opts,wait_until='domcontentloaded')
        p.wait_for_function("window.islandAirGeorgetownWoodland?.phase==='ready'",timeout=90000)
        p.get_by_role('button',name='Begin flight',exact=True).click()
        p.wait_for_function("window.islandAirGeorgetownWoodland?.draws>=3&&window.islandAirGeorgetownWoodland?.admitted===true",timeout=90000)
        p.set_viewport_size({'width':1200,'height':760})
        p.wait_for_function("window.islandAirGeorgetownWoodland?.admitted===false",timeout=25000)
        j['cases']['anotherSupportedProfileStillRetiresThisFlight']=p.evaluate('islandAirGeorgetownWoodland')
        assert j['cases']['anotherSupportedProfileStillRetiresThisFlight']['draws']==0
        p.close()
        p=tab()
        p.goto(base+opts,wait_until='domcontentloaded')
        p.wait_for_function("window.islandAirGeorgetownWoodland?.phase==='ready'",timeout=90000)
        p.get_by_role('button',name='Begin flight',exact=True).click()
        p.wait_for_function("window.islandAirGeorgetownWoodland?.draws>=3&&window.islandAirGeorgetownWoodland?.admitted===true",timeout=90000)
        cdp=p.context.new_cdp_session(p)
        cdp.send('Emulation.setDeviceMetricsOverride',{'width':1280,'height':720,'mobile':False,'deviceScaleFactor':1.25})
        p.wait_for_function("window.devicePixelRatio===1.25&&window.islandAirGeorgetownWoodland?.admitted===false",timeout=25000)
        j['cases']['wideLiveDeviceRatioMismatchRetires']=p.evaluate("({devicePixelRatio, rendererWidth:document.querySelector('#world').width, ...islandAirGeorgetownWoodland})")
        assert j['cases']['wideLiveDeviceRatioMismatchRetires']['draws']==0
        p.close()
        p=tab(1280,719)
        p.goto(base+opts,wait_until='domcontentloaded')
        p.wait_for_function("window.islandAirGeorgetownWoodland?.phase==='stock'",timeout=90000)
        last=p.evaluate('islandAirGeorgetownWoodland')
        assert last['draws']==0 and last['admitted'] is False
        j['cases']['unsupportedDialogUsesStock']=last
        p.close()
        p=tab(1280,720,1.25)
        p.goto(base+opts,wait_until='domcontentloaded')
        p.wait_for_function("window.islandAirGeorgetownWoodland?.phase==='stock'",timeout=90000)
        last=p.evaluate("({devicePixelRatio, rendererWidth:document.querySelector('#world').width, ...islandAirGeorgetownWoodland})")
        assert last['devicePixelRatio']==1.25 and last['draws']==0 and last['admitted'] is False
        j['cases']['sameCssAtWrongStartDprUsesStock']=last
        assert not j['errors'];j['pass']=True
    except BaseException as ex:j['errors'].append(str(ex));raise
    finally:save();br.close()
