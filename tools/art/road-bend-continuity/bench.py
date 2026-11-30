"""Detached stock-vs-bevel WebGL comparisons. Call only with no full flight open."""
from io import BytesIO
from pathlib import Path
import argparse,base64,hashlib,http.server,json,threading,os
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

R=Path(__file__).resolve().parent
PIN='ed65d54a43663fa60ed8a277329fe73f307c31dd5b5db8dcfe91fda4274cf963'
BROWSER=Path(os.environ['CHROMIUM_EXECUTABLE']) if os.environ.get('CHROMIUM_EXECUTABLE') else None
SHA=lambda b:hashlib.sha256(b).hexdigest()
SELECTION=(('Charlottetown',23,1),('O’Leary',17130,1),('Souris',12905,2),('Kensington',3764,2))

def mask(points):
    """Conservatively eligible only within one physical pixel of the projected triangle."""
    xy=np.array(points,dtype=np.float64)
    assert xy.shape==(3,2) and np.isfinite(xy).all()
    u,v=xy[1]-xy[0],xy[2]-xy[0]
    winding=u[0]*v[1]-v[0]*u[1]
    assert abs(winding)>1e-6
    z,y=np.indices((640,960),dtype=np.float64)
    allowed=np.ones(z.shape,dtype=bool)
    for start,end in zip(xy,np.roll(xy,-1,axis=0)):
        vx,vy=end-start
        signed=np.sign(winding)*((y+.5-start[0])*(-vy)+(z+.5-start[1])*vx)
        allowed&=signed>=-np.hypot(vx,vy)
    return allowed

def connected4(mask):
    queue=set(map(tuple,np.argwhere(mask))); biggest=0
    while queue:
        stack=[queue.pop()]; count=0
        while stack:
            i,j=stack.pop();count+=1
            for x in ((i-1,j),(i+1,j),(i,j-1),(i,j+1)):
                if x in queue:
                    queue.remove(x);stack.append(x)
        biggest=max(count,biggest)
    return biggest

def run(dist,out):
    assert BROWSER and SHA(BROWSER.read_bytes())==PIN,"Use the reference Chromium in CHROMIUM_EXECUTABLE"
    seal=json.loads((dist.parent/'BENCH-INPUT.json').read_text())
    found={q.relative_to(dist).as_posix():SHA(q.read_bytes()) for q in dist.rglob('*') if q.is_file()}
    assert found==seal['dist'] and len(found)==2
    out.mkdir(exist_ok=False)
    class Host(http.server.SimpleHTTPRequestHandler):
        def __init__(self,*a,**kw):super().__init__(*a,directory=dist,**kw)
        def log_message(self,*a):pass
    results=[]; errors=[]
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),Host) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/'
        args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
        with pw.chromium.launch(executable_path=str(BROWSER),args=args) as chromium,chromium.new_context(viewport={'width':960,'height':640},device_scale_factor=1) as cx:
            cx.route('**/*',lambda a:a.continue_() if a.request.url.startswith(url) else a.abort())
            page=cx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
            assert page.goto(url).status==200
            page.wait_for_function("()=>typeof window.detachedRoadBench==='function'")
            for town,road,num in SELECTION:
                for pose in ('near','pass'):
                    shots=[]
                    for art in (False,True,True,False):
                        stamp=page.evaluate("([row,p,eye,art])=>({stamp:window.detachedRoadBench(row,p,eye,art),png:document.querySelector('canvas').toDataURL('image/png').split(',')[1]})",[road,num,pose,art])
                        desc=stamp['stamp']; data=base64.b64decode(stamp['png'],validate=True)
                        assert (desc['width'],desc['height'],desc['samples'])==(960,640,4)
                        image=Image.open(BytesIO(data)).convert('RGBA')
                        shots.append((desc,data,np.asarray(image)))
                    a,b,c,d=shots
                    assert np.array_equal(a[2],d[2]) and np.array_equal(b[2],c[2])
                    assert b[0]['triangles']-a[0]['triangles']==1 and b[0]['calls']-a[0]['calls']==1
                    assert all(v[0]['footprint']==a[0]['footprint'] and v[0]['position']==a[0]['position'] and v[0]['orientation']==a[0]['orientation'] for v in shots)
                    allowed=mask(a[0]['footprint'])
                    diff=np.abs(a[2].astype(np.int16)-b[2])
                    assert np.array_equal(a[2][:,:,3],b[2][:,:,3])
                    peaks=diff[:,:,:3].max(axis=2)
                    changed=(peaks>0)
                    assert changed.sum()>0 and not changed[~allowed].any()
                    big=connected4(peaks>12)
                    assert big>=4, ('imperceptible/fragmented at direct test size',town,pose,big)
                    filename=f'{road}-{num}-{pose}'
                    for tag,v in [('stock',a),('bevel',b)]:
                        (out/(filename+'-'+tag+'.png')).write_bytes(v[1])
                    results.append(dict(town=town,road=road,point=num,pose=pose,properScope=True,
                       changed=int(changed.sum()),strong=int((peaks>12).sum()),connectedStrong=big,old=SHA(a[1]),bevel=SHA(b[1]),geometry=a[0]))
    assert not errors,errors
    (out/'input.json').write_text(json.dumps(seal,indent=2)+'\n')
    (out/'results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n')
    for x in results:print(x['town'],x['pose'],x['changed'],x['strong'])

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('out',type=Path)
    p.add_argument('--dist',type=Path,required=True)
    a=p.parse_args();run(a.dist.resolve(),a.out)
