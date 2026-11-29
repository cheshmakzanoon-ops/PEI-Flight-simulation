"""Pin real original Kings ground and read-only diagnostic arms at fixed flight windows."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from time import monotonic,sleep
import base64,json,os,re,sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
H=lambda b:sha256(b).hexdigest()
port=int(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir()
base=f'http://127.0.0.1:{port}'
names=['old','off','roleA0','roleB0','settledA0','settledB0','roleA1','roleB1','settledA1','settledB1','raw','baseOnly','restore']
r={'scope':'Original Kings field-edge diagnosis only; no correction installed. A candidate atlas is not in this build.',
 'sourceIds':['28-12','29-12','28-13','29-13'],'complete':False,'frames':[],'errors':[]}
def save():(out/'receipt.json').write_text(json.dumps(r,indent=2,allow_nan=False)+'\n')
def intdelta(a,b):return a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')
def archive(i,q):
    d=out/str(i);d.mkdir()
    x=q.pop('arms')
    assert set(x)==set(names)
    images={};m={}
    for k in names:
        a=x[k];png=base64.b64decode(a.pop('png').split(',',1)[1],validate=True)
        values=np.asarray(Image.open(BytesIO(png)).convert('RGBA'))
        assert values.shape==(760,1200,4)and H(values[::-1].tobytes())==a['nativeRGBAFromBottom']
        a['pngSHA256']=H(png);a['topDownSHA256']=H(values.tobytes())
        a['queueSHA256']=H(json.dumps(a.pop('ordered'),separators=(',',':')).encode());m[k]=a
        images[k]=values;(d/f'{k}.png').write_bytes(png)
    q['reads']=m
    (d/'raw-metadata.json').write_text(json.dumps(q,indent=2,allow_nan=False)+'\n')
    old=m['old'];assert old==m['restore'] and images['old'].shape==(760,1200,4)
    assert m['off']['topDownSHA256']==old['topDownSHA256']
    for a in m.values():
        assert all(a[k]==old[k]for k in ('queueSHA256','calls','tris'))
        assert len(a['linked'])==2 and {j[0]for j in a['linked']}==set(r['sourceIds'][-2:])
        assert all(j[-2] and j[-1]for j in a['linked'])
        assert {j[3]for j in a['linked']}=={j[3]for j in old['linked']}
    assert all(np.array_equal(v[:,:,3],images['old'][:,:,3])for v in images.values())
    supported=[]
    for i in (0,1):
        w=intdelta(images['roleA'+str(i)],images['roleB'+str(i)])
        v=intdelta(images['settledA'+str(i)],images['settledB'+str(i)])
        for z in (w,v):assert (z[:,:,[0,2]]>=0).all() and(z[:,:,1]<=0).all()
        W=np.any(w,axis=2);S=np.any(v,axis=2)
        assert not(S&~W).any()
        supported.append(S)
    for k in ('baseOnly','raw'):
        assert not(np.any(intdelta(images[k],images['old']),axis=2)&~(supported[0]|supported[1])).any()
    q['exactOriginalAlphaQueueAndRestores']=True;q['readySettledNativeSupport']=[int(s.sum())for s in supported]
    return q

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],
      args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
    try:
        p=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
        p.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda x:x.abort())
        p.on('pageerror',lambda e:r['errors'].append(str(e)))
        p.on('console',lambda e:r['errors'].append(e.text)if e.type=='error'else None)
        p.goto(base+'/?departure=kings-woodland-view',wait_until='domcontentloaded')
        p.wait_for_function("__kingsOriginalEdge()?.mode==='dispatch'",timeout=130000)
        r['dispatch']=p.evaluate('__kingsOriginalEdge()');save()
        p.get_by_role('button',name='Begin flight',exact=True).click()
        first=monotonic()
        for i in range(2):
            while True:
                st=p.evaluate('__kingsOriginalEdge()');print('TRACK',st,flush=True)
                if st.get('error') or r['errors'] or monotonic()-first>900:
                    raise ValueError('closed original witness refused: '+repr(st))
                if st['frames']>i:break
                sleep(2)
            q=p.evaluate("""async i=>{const f=__kingsOriginalEdgeFrames[i];return {...f,
                signatures:await f.signatures,
                arms:Object.fromEntries(await Promise.all(Object.entries(f.arms).map(async ([k,v])=>
                    [k,{...v,nativeRGBAFromBottom:await v.nativeRGBAFromBottom}])))};}""",i)
            assert q['begin']=={'id':'start','trusted':True}
            r['frames'].append(archive(i,q));save()
        r['complete']=True
    except BaseException as e:r['errors'].append(str(e));raise
    finally:save();b.close()
