"""Private native stock shoreline attribution, no corrections or new art."""
import base64,hashlib,json,math,re,sys,time
from pathlib import Path
from playwright.sync_api import TimeoutError, sync_playwright
root=Path(__file__).resolve().parent.parent
out=root/sys.argv[1];out.mkdir()
browser=sys.argv[2];url=f'http://127.0.0.1:{int(sys.argv[3])}'
sha=lambda b:hashlib.sha256(b).hexdigest()
M=(root/'BUILD.sha256').read_bytes()
assert sha(M)==sys.argv[4]
for row in M.decode().splitlines():
    k,n=row.split(maxsplit=1);assert sha((root/n).read_bytes())==k,n
pre=json.loads((root/'PRELOCK.json').read_text())
site=pre['departure']
result={'status':'incomplete','build':sha(M),'prelock':sha((root/'PRELOCK.json').read_bytes()),'windows':[],'outside':[],'errors':[],'paths':[]}
def save():
    (out/'receipt.json').write_text(json.dumps(result,indent=2)+'\n')
def blob(b,ext):
    k=sha(b);name=k+ext
    if not (out/name).exists():(out/name).write_bytes(b)
    return {'file':name,'sha256':k,'bytes':len(b)}
save()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=browser,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
    page.set_default_timeout(480000)
    page.add_init_script("""Object.defineProperty(window,'__woodCoastOnly',{value:'wood-product-v3-paired'});
      addEventListener('click',e=>{
       if(e.isTrusted&&e.target.closest('button#start')) {
         const d=window.islandAirDiagnostics;
         window.__woodCoastTrusted={site:d?.site,mode:d?.mode,camera:d?.camera,x:d?.x,z:d?.z,altitude:d?.altitude,w:window.__woodCoastProof?.status()};
       }
      },true);""")
    def blocked(r):
       result['outside'].append(r.request.url);r.abort()
    page.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),blocked)
    page.on('pageerror',lambda e:result['errors'].append(str(e)))
    page.on('console',lambda m:result['errors'].append(m.text) if m.type=='error' else None)
    def resp(r):
        if r.url.endswith(('/world/buildings/tiles.pack','/world/cover.bin.gz','/world/height.bin.gz')):
            result['paths'].append({'name':r.url.split('/')[-1],'HTTP':r.status,'range':r.headers.get('content-range')})
    page.on('response',resp)
    try:
        page.goto(url+'/?departure=wood-islands-harbour&woodIslandsShoreJoin=1&diagnostics',wait_until='domcontentloaded')
        page.wait_for_function("""site=>{const d=window.islandAirDiagnostics,w=window.__woodCoastProof?.status();return !!w?.refused||
          (d?.site===site&&d.mode==='dispatch'&&w?.armed&&w?.ready);}""",arg=site,polling=180,timeout=95000)
        start=page.evaluate('window.__woodCoastProof.status()')
        assert start['armed'] and start['ready'] and not start['refused'],start
        result['ready']=start;save()
        page.get_by_role('button',name='Begin flight',exact=True).click()
        result['launch']=page.evaluate('window.__woodCoastTrusted')
        assert result['launch']['site']==site and result['launch']['mode']=='dispatch',result['launch'];save()
        for step,band in enumerate(pre['travelBandsM']):
            deadline=time.monotonic()+480
            while True:
                try:
                    page.wait_for_function("""()=>{const w=window.__woodCoastProof?.status();return w?.queued||w?.refused||window.islandAirDiagnostics?.mode==='crash';}""",polling=180,timeout=35000)
                    break
                except TimeoutError:
                    if time.monotonic()>=deadline:raise
                    d=page.evaluate("window.islandAirDiagnostics")
                    d0=result['launch'];travel=math.hypot(d['x']-d0['x'],d['z']-d0['z'])
                    result['lastRealProgress']={'travelM':travel,'mode':d['mode'],'heightM':d['altitude']};save()
                    print(f'actual neutral Wood Islands shore flight: {travel:.1f} m [{d["mode"]}]',flush=True)
            f=page.evaluate('window.__woodCoastProof.take()')
            assert f and f['id']==step and band[0]<=f['travel']<=band[1],page.evaluate('window.__woodCoastProof.status()')
            for k,v in f['images'].items():
                assert v.startswith('data:image/png;base64,')
                f['images'][k]=blob(base64.b64decode(v.split(',',1)[1],validate=True),'.png')
            for k,o in f['wire'].items():
                data=base64.b64decode(o['data'],validate=True);assert len(data)==o['bytes'];f['wire'][k]=blob(data,'.typed')
            for peers in f['record'].values():
                for program in peers.values():
                    program['shaders']={str(kind):blob(src.encode(),'.linked.glsl') for kind,src in program['shaders']}
            geom=f['clipGuard'];raw=base64.b64decode(geom.pop('data'),validate=True)
            assert len(raw)==geom.pop('bytes')==192*12
            geom['words']=blob(raw,'.f32')
            result['windows'].append(f);save();print(f"native stock phase {step} at {f['travel']:.3f} m",flush=True)
        result['ordinaryContinuity']=page.evaluate('window.__woodCoastProof.continuity()');save()
        page.keyboard.press('Escape')
        page.wait_for_function("window.islandAirDiagnostics?.mode==='paused'",polling=180,timeout=15000)
        assert not result['outside'] and not result['errors'],result
        assert all(any(x['name']==name and x['HTTP']==200 for x in result['paths']) for name in ['cover.bin.gz','height.bin.gz']),result['paths']
        assert any(x['name']=='tiles.pack' and x['HTTP']==206 for x in result['paths']),result['paths']
        result['status']='CAPTURED isolated underlay challenge, literal sample audit pending'
    except Exception as e:
        result['status']='HOLD '+repr(e)
        try:result['last']=page.evaluate("({w:window.__woodCoastProof?.status(),diag:window.islandAirDiagnostics})")
        except Exception:pass
        try:result['ordinaryContinuity']=page.evaluate('window.__woodCoastProof?.continuity()')
        except Exception:pass
        try:result['productDebug']=page.evaluate('window.__woodProductReadOnly?.()')
        except Exception:pass
        raise
    finally:save();b.close()
