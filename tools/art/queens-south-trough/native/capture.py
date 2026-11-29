"""First two original-only native Queens trough roles; no modified geometry or colour."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from time import monotonic,sleep
import base64,json,sys,os,re
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright
port=int(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir();url=f'http://127.0.0.1:{port}'
H=lambda a:sha256(a).hexdigest()
r={'scope':'Genuine trusted no-input Standard Queens meadow route. During unscored transit the detached diagnostic does sparse original submission only, no time scale, model or game art changes.','frames':[],'complete':False,'passedVisibleMarker':False,'errors':[]}
def save():(out/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
def score(q,d):
    assert q['trust'] and q['neutral'] and 0<q['skipped'] and q['drew']>50
    hashes=dict(q['authentic'])
    for name,a in q.pop('arrays'):
        data=base64.b64decode(a,validate=True);assert H(data)==hashes[name]
        (d/(name+'.bin')).write_bytes(data)
    ro=q['runs'];assert sum(a['count']for a in ro)==75264 and sum(a['count']for a in ro if a['tag'])==6*19
    z=0
    for a in ro:
        assert a['first']==z;z+=a['count']
    I={};rec=q['reads']
    for k,v in rec.items():
        b=base64.b64decode(v.pop('png').split(',',1)[1],validate=True)
        a=np.asarray(Image.open(BytesIO(b)).convert('RGBA'))
        assert a.shape==(760,1200,4) and H(a[::-1].tobytes())==v['nativeBottom']
        (d/(k+'.png')).write_bytes(b);v['pngSHA256']=H(b);v['orderHash']=H(json.dumps(v.pop('order'),separators=(',',':')).encode());I[k]=a
    (d/'native.json').write_text(json.dumps(q,indent=2)+'\n')
    a=rec['old'];assert a==rec['restore']
    assert I['old'].tobytes()==I['disabledSplit'].tobytes()==I['restore'].tobytes()
    for k,v in rec.items():
        assert v['nativeCalls']==(1 if k in ['old','restore']else len(ro))
        assert all(v[z]==a[z]for z in ['orderHash','calls','tris'])
        assert np.array_equal(I[k][:,:,3],I['old'][:,:,3])
        x=v['submissions'][0];y=a['submissions'][0]
        assert x['range']==[4,75264,5123,0] and x['depth'] is True and x['write'] is True
        for n in ['range','depth','write','elements']:assert x[n]==y[n]
        assert [u[:4]for u in x['stamps']]==[u[:4]for u in y['stamps']]
    assert rec['disabledSplit']['submissions'][0]['program']!=a['submissions'][0]['program']
    d=I['A'][:,:,:3].astype('i2')-I['B'][:,:,:3].astype('i2'); assert ((d*[1,-1,1])>=0).all()
    n=int(((d==[255,-255,255]).all(-1)).sum())
    mask=(d!=0).any(-1);persistent={}
    for cell in (1029,1030,1141,1142):
        single=I[f'pA{cell}'][:,:,:3].astype('i2')-I[f'pB{cell}'][:,:,:3].astype('i2')
        assert ((single*[1,-1,1])>=0).all() and not ((single!=0).any(-1)&~mask).any()
        persistent[cell]=int(((single==[255,-255,255]).all(-1)).sum())
    return {'simSeconds':q['f']['time'],'renderCalls':a['calls'],'triangles':a['tris'],'fixedStepsFromStart':round(q['f']['time']*90),
        'pureSignedPixels':n,'mixedSignedPixels':int((d!=0).any(-1).sum())-n,'scopeNeedsIndependentOriginalClosedProjection':True,
        'splitBenchNativeOwnerCalls':len(ro),'skippedTransitFrames':q['skipped'],'drawnRuntimeFramesBeforeAndAtView':q['drew'],'sameFourNativeParentPurePixels':persistent,'markerGate':n>=12000 and min(persistent.values())>=64}
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
 try:
    p=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
    p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda z:z.abort())
    p.on('pageerror',lambda e:r['errors'].append(str(e)))
    p.on('console',lambda e:r['errors'].append(e.text)if e.type=='error'else None)
    p.goto(url+'/?departure=queens-meadow-low&diagnostics',wait_until='domcontentloaded')
    p.wait_for_function('''()=>{const d=window.islandAirDiagnostics;return d?.site==="queens-meadow-low"&&d.mode==='dispatch'&&d.mainland===true&&window.__queensTroughState?.()?.mode==="dispatch"}''',timeout=130000)
    r['dispatch']=p.evaluate('window.__queensTroughState()');save()
    p.get_by_role('button',name='Begin flight',exact=True).click()
    natural=monotonic()
    for i,t in enumerate((127.65,129.50)):
      while True:
        s=p.evaluate('window.__queensTroughState()');print('TRACK',s,flush=True)
        assert not s.get('fail') and not r['errors'] and monotonic()-natural<1300,s
        if s['count']>i:break
        sleep(3 if s['t']<120 else 1)
      q=p.evaluate('''async i=>{const q=window.__queensTroughFrames[i];return{...q,authentic:await q.authentic,reads:Object.fromEntries(await Promise.all(Object.entries(q.reads).map(async([k,o])=>[k,{...o,nativeBottom:await o.nativeBottom}])))};}''',i)
      assert t<=q['f']['time']<=t+.16
      d=out/str(i);d.mkdir();(d/'unexamined-delivery.json').write_text(json.dumps(q))
      r['frames'].append(score(q,d));save()
    r['complete']=True;r['passedVisibleMarker']=all(x['markerGate']for x in r['frames'])
 except BaseException as e:r['errors'].append(repr(e));raise
 finally:save();b.close()
