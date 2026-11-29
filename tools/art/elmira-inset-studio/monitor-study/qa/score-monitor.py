"""Actual native detached Elmira old/new material and protected original roof role replay."""
import base64,json,math,os,sys
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

P=Path(sys.argv[2]);P.mkdir();url=f'http://127.0.0.1:{int(sys.argv[1])}'
v=Path('vendor/runtime/elmira.generated.ts').read_text()
packet=json.loads(v.split('export const ELMIRA_PACKET=',1)[1].split(' as const;',1)[0])
stock=np.frombuffer(base64.b64decode(packet['upper']['position']),'<f4').astype(float).reshape(-1,3)[108:]
assert stock.shape==(18,3)
result={'scope':'Same-frame comparison of original vs optional material on just five inherited unmeasured Elmira art-studio dormer closure triangles. No in-flight or asset photograph.', 'rows':[], 'errors':[]}
def clip(g,j,c,s):
    if len(g)==0:return g
    v=g[-1];a=s*(v[j]-c);o=[]
    for w in g:
        b=s*(w[j]-c)
        if (a>=0)!=(b>=0):o.append(v+(w-v)*(a/(a-b)))
        if b>=0:o.append(w)
        v,a=w,b
    return o
def mask(q,rows,i):
    transform=lambda k:np.array(q['vp'][k],dtype=float).reshape(4,4,order='F')
    world=np.array(rows['world'],dtype=float).reshape(4,4,order='F')
    w=q['viewer']['w']//2;h=q['viewer']['h'];assert (w*2,h)==(1044,336)
    assert np.array_equal(np.array(rows['position']).reshape(18,3),stock)
    exp=np.eye(4);exp[:3,3]=packet['origin'];assert np.array_equal(world,exp)
    T=transform('p')@transform('v')@world
    src=(np.column_stack((stock,np.ones(18)))@T.T)[3:]
    assert np.all(src[:,3]>0)
    screen=(src[:,:2]/src[:,3,None]*[w/2,-h/2]+[w/2,h/2]).reshape(-1,3,2)
    out=np.zeros((h,w),bool)
    for tri in screen:
        for y in range(max(0,math.ceil(tri[:,1].min()-1)),min(h,math.floor(tri[:,1].max())+1)):
            for x in range(max(0,math.ceil(tri[:,0].min()-1)),min(w,math.floor(tri[:,0].max())+1)):
                poly=tri
                for j,c,s in ((0,x,1),(0,x+1,-1),(1,y,1),(1,y+1,-1)):poly=clip(poly,j,c,s)
                if len(poly):out[y,x]=True
    return out
def score(q,floor):
    a=P/q['pose'];a.mkdir()
    (a/'unexamined.json').write_text(json.dumps(q,separators=(',',':'))+'\n')
    assert q['viewer']=={'w':1044,'h':336,'ms':4}
    frames={}; hashes={}
    for k,p in q.pop('shots').items():
        b=base64.b64decode(p.split(',',1)[1],validate=True);(a/(k+'.png')).write_bytes(b)
        data=np.asarray(Image.open(BytesIO(b)).convert('RGBA'));assert data.shape==(336,1044,4)
        frames[k]=data;hashes[k]=sha256(b).hexdigest()
    assert np.array_equal(frames['old'],frames['off']) and np.array_equal(frames['old'],frames['restore'])
    assert all(np.array_equal(frames['old'][:,:,3],a[:,:,3])for a in frames.values())
    arms=[]
    for i,v in enumerate(q['captured']):
        s=slice(522*i,522*(i+1))
        m=mask(q,v,i)
        Sig=(frames['A'][:,s,:3].astype('i2')-frames['B'][:,s,:3])*[1,-1,1]
        if Sig.min()<0:raise AssertionError('wrong resolved signed roles')
        support=(Sig>0).any(2)
        pure=(Sig==255).all(2)
        delta=np.max(np.abs(frames['next'][:,s,:3].astype('i2')-frames['old'][:,s,:3]),axis=2)
        allchanged=delta>0;strong=(delta>2)&pure
        row={'variant':[.9,1.5][i], 'nativeSignedAny':int(support.sum()),'nativeSignedPure':int(pure.sum()),
            'changed':int(allchanged.sum()),'strongFullyCovered':int(strong.sum()),'nativeOutsidePurePhysical':int((support&~m).sum()),
            'changedOutsideOldMask':int((allchanged&~support).sum()),'changedOutsidePhysical':int((allchanged&~m).sum()),
            'maximumRGBCodeStep':int(delta.max())}
        row['pass']=row['strongFullyCovered']>=floor and not any(row[k] for k in ('nativeOutsidePurePhysical','changedOutsideOldMask','changedOutsidePhysical'))
        arms.append(row)
    result['rows'].append({'pose':q['pose'],'viewer':q['viewer'],'arms':arms,'bufferSHA256s':hashes,
          'exactOriginalAndRestored':True,'fullAlphaUnchanged':True})
    (a/'physical-control.json').write_text(json.dumps(q,indent=2)+'\n')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
    p=b.new_page(viewport={'width':1120,'height':700},device_scale_factor=1,service_workers='block')
    def keep(req):
        if req.request.url.startswith(url+'/'):req.continue_()
        else:result['errors'].append('unexpected external asset');req.abort()
    p.route('**/*',keep);p.on('pageerror',lambda e:result['errors'].append(str(e)));p.on('console',lambda m:result['errors'].append(m.text)if m.type=='error'else None)
    p.goto(url+'/',wait_until='domcontentloaded')
    p.wait_for_function("window.elmiraStudioEvidence?.().completed>=1",timeout=80000)
    for camera,limit in (('track',20),('joinery',120)):
        p.locator(f'[data-pose="{camera}"]').click()
        p.wait_for_function('(x)=>window.elmiraStudioEvidence?.().pose===x',arg=camera,timeout=20000)
        score(p.evaluate('window.elmiraMonitorComparison()'),limit)
    b.close()
result['pass']=len(result['rows'])==2 and not result['errors'] and all(a['pass']for row in result['rows'] for a in row['arms'])
(P/'receipt.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2));assert result['pass']
