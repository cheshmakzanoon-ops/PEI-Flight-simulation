import base64, functools, hashlib, http.server, json, re, sys, threading
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

if sys.flags.optimize:
    raise SystemExit('Run without Python optimization so the comparison gates execute.')

d = Path(sys.argv[1]); chrome = sys.argv[2]; out = d/'receipt.json'; bands = (12,45,110)
s = json.loads((d/'SOURCES.json').read_text()); res = {'source':s,'native':[],'errors':[],'external':[]}
pin = (d/'src/render/borden-opaque-pins.ts').read_text()
allowed_body = set(re.findall("'([a-f0-9]{64})'",pin))
allowed_prefix = set(re.findall("'([a-f0-9]{64} [a-f0-9]{64})'",pin))
two_bodies = {'36a7637687409f31d19dbecb9acc0648def9d77af972fcf0c6d34f9800de35f8','a9f11d483349659ed8efcb5377ecba70bab832b9408a5ddf7aac0d6161bc6029'}

def save(): out.write_text(json.dumps(res,indent=2)+'\n')
def sha(raw): return hashlib.sha256(raw).hexdigest()

def archive(text):
    if text is None: return None
    raw=text.encode(); h=sha(raw); q=d/f'shader-{h}.txt'
    if not q.exists(): q.write_bytes(raw)
    return h

def compress(trace):
    for miss in trace['rejected']:
        for name in ('shaderBody','vertexPrefix','fragmentPrefix','linkedVertex','linkedFragment'):
            miss[name+'SHA256'] = archive(miss.pop(name))
        a,b=miss['vertexPrefixSHA256'],miss['fragmentPrefixSHA256']; body=miss['shaderBodySHA256']
        miss['sourcePinned'] = body in allowed_body; miss['prefixPinned'] = bool(a and b and a+' '+b in allowed_prefix)
        memo=miss.get('shaderMemo')
        if memo and memo['resolvedSHA'] is not None: assert memo['resolvedSHA'] == body,miss

def score(images):
    needed={'stock','repair','denied','restore','repairRestore','oldSky','newSky','foreignStock','foreignRepair','finalStock'}
    if len(images)<len(needed): return {'missing':sorted(needed-images.keys())}
    assert set(images)==needed
    px={key:np.array(Image.open(d/meta['file']).convert('RGBA'),dtype=np.uint8) for key,meta in images.items()}
    for arr in px.values(): assert arr.shape==(540,840,4)
    a,b=px['stock'],px['repair']; changed=np.any(a[:,:,:3]!=b[:,:,:3],axis=2)
    old_sky=np.any(a[:,:,:3]!=px['oldSky'][:,:,:3],axis=2); new_sky=np.any(b[:,:,:3]!=px['newSky'][:,:,:3],axis=2)
    stronger=np.any(np.abs(a[:,:,:3].astype(np.int16)-b[:,:,:3].astype(np.int16))>2,axis=2)
    same=lambda x,y: bool(np.array_equal(px[x],px[y]))
    ys,xs=np.where(changed)
    return {'changed':int(changed.sum()),'stronger':int(stronger.sum()),'outside':int((changed&~old_sky).sum()),
            'cleared':int((old_sky&~new_sky).sum()),'addedSky':int((~old_sky&new_sky).sum()),
            'alpha':int((a[:,:,3]!=b[:,:,3]).sum()),'bounds':None if not len(ys) else [int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)],
            'deniedEqualsStock':same('denied','stock'),'restoreStock':same('restore','stock'),
            'restoreRepair':same('repairRestore','repair'),'finalStock':same('finalStock','stock'),
            'foreignActuallyChanges':not same('foreignStock','stock'),'foreignGuardExact':same('foreignStock','foreignRepair')}

class Local(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Local,directory=str(d/'dist'))) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start(); origin=f'http://127.0.0.1:{server.server_port}'; save()
    try:
        browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':840,'height':540},device_scale_factor=1,service_workers='block')
        def err(e): res['errors'].append(str(e)); save()
        page.on('pageerror',err); page.on('console',lambda m:err(m.text) if m.type=='error' else None)
        page.route(re.compile(r'^(?!'+re.escape(origin)+r'/)https?://'),lambda q:(res['external'].append(q.request.url),q.abort()))
        site=s['route']['id']
        assert page.goto(origin+'/?diagnostics&departure='+site,wait_until='domcontentloaded').ok
        page.wait_for_function("site=>window.islandAirDiagnostics?.site===site&&window.islandAirDiagnostics.mode==='dispatch'",arg=site,timeout=105000)
        start=page.evaluate('[islandAirDiagnostics.x,islandAirDiagnostics.z]'); res['dispatchStart']=start; save()
        page.evaluate('''start=>{const bands=[12,45,110];window.__bordenLineageCaptured={};requestAnimationFrame(function run(){
          const q=window.islandAirDiagnostics;
          if(q?.mode==='flight'&&q?.camera==='Chase'&&typeof window.__bordenLineageFrame==='function'){
            const travel=Math.hypot(q.x-start[0],q.z-start[1]);
            for(const band of bands) if(travel>=band&&!window.__bordenLineageCaptured[band]){
              const row=window.__bordenLineageFrame(band===110);row.ordinaryTravelM=travel;row.ordinaryAerial=!!q.aerialPerspective;
              window.__bordenLineageCaptured[band]=row;
            }
          }
          if(!window.__bordenLineageCaptured[110])requestAnimationFrame(run);
        });}''',start)
        page.get_by_role('button',name='Begin flight',exact=True).click(timeout=105000)
        for q in bands:
            page.wait_for_function('band=>!!window.__bordenLineageCaptured?.[band]',arg=q,timeout=145000,polling=220)
            row=page.evaluate('band=>window.__bordenLineageCaptured[band]',q); row['band']=q
            compress(row); detail=row.get('detail')
            if detail:
                compress(detail['denied'])
                if detail.get('foreign'): compress(detail['foreign']['trace'])
            images={}
            for name,data in row.pop('buffers').items():
                assert re.fullmatch('[A-Za-z]+',name) and data.startswith('data:image/png;base64,')
                raw=base64.b64decode(data.split(',',1)[1],validate=True); path=f'{q}-{name}.png'; (d/path).write_bytes(raw)
                images[name]={'file':path,'sha256':sha(raw)}
            if images:
                row['images']=images; row['rawScore']=score(images)
            assert row['trueFlight'] and row['exactRestore'] and row['msaa']==4 and row['renderer']=='187' and row['gl']==0
            res['native'].append(row); save()
            print(q,row['ordinaryTravelM'],row['air'],row['sameRGB'],row.get('stages'),row.get('rawScore'),flush=True)
        assert not res['errors'] and not res['external']
        early=res['native'][:2]; last=res['native'][-1]; raw=last.get('rawScore',{}); detail=last.get('detail',{})
        legacy=any(not r['sameRGB'] and r['after'][0]==r['before'][0]+2 and r['after'][2]>r['before'][2] for r in early)
        # This receipt does not replace the underlying stock legacy gate requiring quantitative early positives.
        res['legacyMechanicalEarlyPositive']=legacy
        deny=detail['denied']; deny_hits=[m for m in deny['rejected'] if m['why'].startswith('explicit QA denial')]
        admitted = set(m['shaderBodySHA256'] for m in deny_hits)==two_bodies and all(m['sourcePinned'] and m['prefixPinned'] for m in deny_hits)
        foreign=detail.get('foreign',{}); foreign_trace=foreign.get('trace',{})
        if raw.get('changed',0)>=100 and raw['cleared']>0 and raw['outside']==raw['alpha']==raw['addedSky']==0:
            assert admitted and not last['rejected'] and last['custody']['earlier'] and last['late']['ok']
            assert all(raw[k] for k in ('deniedEqualsStock','restoreStock','restoreRepair','finalStock','foreignActuallyChanges','foreignGuardExact'))
            assert last['after'][0]==last['before'][0]+2 and last['after'][1]==last['before'][1]+58 and last['after'][2]>last['before'][2]
            assert detail['countsDenied']==last['before'] and detail['deniedSameAsStock'] and detail['finalStockExact'] and detail['repairRestoreExact']
            assert foreign.get('sameWithRepair') and foreign.get('exercised') and foreign.get('sameCounts') and not foreign_trace['late']['ok']
            for k in ('changed','outside','cleared','alpha','addedSky'): assert raw[k]==detail[k]
            res['status']='NATIVE COUNTERFACTUAL VERIFIED; EARLY REGRESSION STILL HOLD' if not legacy else 'NATIVE COUNTERFACTUAL VERIFIED; CHECK EXISTING LEGACY SUITE SEPARATELY'
        else:
            res['status']='HOLD: predeclared later ordinary frame did not produce audited old-sky-only restoration'
        browser.close(); save(); print(res['status'],flush=True)
    except BaseException as exc:
        res['status']='HOLD '+repr(exc)
        try:
            state=page.evaluate('window.islandAirDiagnostics'); res['last']={k:state.get(k) for k in ('mode','camera','site','x','z','aerialPerspective')}
        except Exception: pass
        save(); raise
    finally: server.shutdown()
