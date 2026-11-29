"""Detached local art viewer smoke and real matched Three.js review screenshots."""
from PIL import Image
import base64
from pathlib import Path
from hashlib import sha256
from io import BytesIO
import json,os,sys
import numpy as np
from playwright.sync_api import sync_playwright

base=f'http://127.0.0.1:{int(sys.argv[1])}'
out=Path(sys.argv[2]);out.mkdir()
record={'scope':'Detached 3D artwork comparison only; no game scene or field measurements.', 'conditions':[],'errors':[]}
def save(): (out/'receipt.json').write_text(json.dumps(record,indent=2)+'\n')
def H(x):return sha256(x).hexdigest()
def guard(report):
    assert report['completed']>=1 and len(report['reports'])==2 and len(report['worldPoses'])==2
    assert report['matches'] and all(report['matches'])
    assert report['worldPoses'][0]==report['worldPoses'][1]
    a,b=report['canvas'];assert a>=200 and b>=200
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
    for css in ((1120,700),(414,844)):
        p=b.new_page(viewport={'width':css[0],'height':css[1]},device_scale_factor=1,service_workers='block')
        def route(x):
            if x.request.url.startswith(base+'/'):x.continue_()
            else:record['errors'].append('Non-local asset request');x.abort()
        p.route('**/*',route)
        p.on('pageerror',lambda e:record['errors'].append(str(e)))
        p.on('console',lambda m:record['errors'].append(m.text)if m.type=='error'else None)
        p.goto(base+'/',wait_until='domcontentloaded')
        p.wait_for_function("window.elmiraStudioEvidence?.().completed>=1",timeout=100000)
        results=[]
        for idx,pose in enumerate(('track','opposite','joinery')):
            if idx:
                if css[0]>=800:p.keyboard.press(str(idx+1))
                else:p.locator(f'[data-pose="{pose}"]').click()
            p.wait_for_function('(x)=>window.elmiraStudioEvidence?.().pose===x',arg=pose,timeout=20000)
            p.wait_for_function('()=>document.querySelectorAll("button[aria-pressed=true]").length===1')
            assert p.locator(f'[data-pose="{pose}"]').get_attribute('aria-pressed')=='true'
            proof=p.evaluate('window.elmiraStudioEvidence()');guard(proof)
            raster=p.locator('#paired-view').evaluate("(canvas)=>canvas.toDataURL('image/png')")
            raw=base64.b64decode(raster.split(',',1)[1],validate=True)
            data=np.asarray(Image.open(BytesIO(raw)).convert('RGB'))
            assert data.ndim==3 and data.shape[1]==proof['canvas'][0]
            left,right=data[:, :data.shape[1]//2],data[:, data.shape[1]//2:]
            assert left.shape==right.shape
            # Role check only: both images render substantial geometry and are not identical.
            strong=int((np.max(np.abs(left.astype(np.int16)-right.astype(np.int16)),axis=2)>4).sum())
            assert strong>max(50,int(left.shape[0]*left.shape[1]*.007))
            path=f'{css[0]}-{pose}.png';(out/path).write_bytes(raw)
            results.append({'pose':pose,'imageSHA256':H(raw),'imagePixels':[int(data.shape[1]),int(data.shape[0])],
                'changedPixelsBetweenDifferentBodyOptions':strong,'matchingCameraProjection':all(proof['matches'])})
        record['conditions'].append({'css':list(css),'frames':results,'noHorizontalOverflow':p.evaluate('document.documentElement.scrollWidth<=innerWidth')})
        p.close();save()
    b.close()
record['pass']=not record['errors'] and len(record['conditions'])==2 and all(x['noHorizontalOverflow'] for x in record['conditions'])
save();print(json.dumps(record,indent=2));assert record['pass']
