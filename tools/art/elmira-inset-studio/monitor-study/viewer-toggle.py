"""Real viewer button: original, optional finish, unaltered original again."""
import base64,json,os,sys
from hashlib import sha256
from pathlib import Path
from playwright.sync_api import sync_playwright

URL=f'http://127.0.0.1:{sys.argv[1]}'
root=Path(sys.argv[2]);root.mkdir()
raw=Path(sys.argv[3]) if len(sys.argv)>3 else None
r={'scope':'Actual isolated studio viewer, trusted optional material toggle, not the in-flight app.', 'rows':[], 'errors':[]}
h=lambda b:sha256(b).hexdigest()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
    for w,y in ((1120,700),(414,844)):
        p=b.new_page(viewport={'width':w,'height':y},device_scale_factor=1,service_workers='block')
        p.on('pageerror',lambda e:r['errors'].append(str(e)));p.on('console',lambda e:r['errors'].append(e.text)if e.type=='error'else None)
        p.route('**/*',lambda z:z.continue_()if z.request.url.startswith(URL+'/')else z.abort())
        p.add_init_script("document.addEventListener('click',e=>{if(e.target?.closest('#monitor-finish'))(window.__qaTrustedMonitor??=[]).push(e.isTrusted)},true)")
        p.goto(URL+'/',wait_until='domcontentloaded')
        p.wait_for_function("window.elmiraStudioEvidence?.().completed>=1",timeout=75000)
        btn=p.get_by_role('button',name='Show dormer finish',exact=True)
        assert btn.is_enabled() and btn.get_attribute('aria-pressed')=='false'
        data=[]
        for cam in ('track','joinery'):
            p.locator(f'[data-pose="{cam}"]').click()
            def image():
                v=p.locator('#paired-view').evaluate("(c)=>c.toDataURL('image/png')")
                return base64.b64decode(v.split(',',1)[1],validate=True)
            old=image();btn.click()
            assert p.get_by_role('button',name='Use original dormer',exact=True).get_attribute('aria-pressed')=='true'
            assert p.evaluate("window.elmiraStudioEvidence().monitorOn") is True
            painted=image();assert old!=painted
            p.get_by_role('button',name='Use original dormer',exact=True).click()
            restored=image();assert restored==old
            expected=False
            if raw is not None and w==1120:
                assert old==(raw/cam/'old.png').read_bytes() and painted==(raw/cam/'next.png').read_bytes(),cam
                expected=True
            e=p.evaluate('window.elmiraStudioEvidence()')
            assert all(e['matches']) and not e['monitorOn']
            data.append({'pose':cam,'canvas':e['canvas'],'oldSHA256':h(old),'enabledSHA256':h(painted),'originalRestoredExactly':True,
                         'matchedReadOnlyNativeOpticalCapture':expected})
        assert p.evaluate('window.__qaTrustedMonitor')==[True]*4
        r['rows'].append({'width':w,'height':y,'ordinaryTrustedClick':True,'checked':data})
        p.close()
    b.close()
r['pass']=not r['errors'] and len(r['rows'])==2
(root/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
print(json.dumps(r,indent=2));assert r['pass']
