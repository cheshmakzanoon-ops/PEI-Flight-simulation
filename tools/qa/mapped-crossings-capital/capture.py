"""Two untouched Charlottetown Chase frames; native stock-road diagnostic only."""
import base64,json,os,sys,time
from pathlib import Path
from hashlib import sha256
from io import BytesIO
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

port=int(sys.argv[1]); out=Path(sys.argv[2]);out.mkdir();url=f'http://127.0.0.1:{port}'
pinhole=json.loads(Path('src/road-probe-roster.json').read_bytes())
receipt={'scope':'Genuine original 22-crossing game, fixed neutral waterfront Chase. Three additional roles marked for stock visibility only. No paint candidate installed.','frames':[],'errors':[]}
def save():(out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
def polyclip(t,fn):
    r=[]
    if not len(t):return r
    a=t[-1];v=fn(a)
    for b in t:
        u=fn(b)
        if (u>=0)!=(v>=0):r.append(a+(b-a)*(v/(v-u)))
        if u>=0:r.append(b)
        a,v=b,u
    return r
def closed(q,shape):
    f=lambda x:np.array(q[x],float).reshape(4,4,order='F')
    m=f('p')@f('v')@f('world');x,z,ux,uz=shape['axis'];basis=np.array([[ux,uz],[-uz,ux]])
    arr=np.array(shape['position']).reshape(2,3,3);out=np.zeros((640,1080),bool)
    for t in arr:
        poly=list(t)
        xy=lambda u:basis@(u[[0,2]]-[x,z])
        for k,w in enumerate((shape['halfLength'],1.2)):
            for sign in (-1,1):poly=polyclip(poly,lambda u:w+sign*xy(u)[k])
        c=[m@np.r_[v,1]for v in poly]
        for k in range(3):
            for other in (-1,1):c=polyclip(c,lambda p:p[3]+other*p[k])
        with np.errstate(divide='raise',invalid='raise'):
            a=[p[:2]/p[3]*[540,-320]+[540,320]for p in c if p[3]>0]
        if len(a)<3:continue
        bb=np.array(a);i0=max(0,int(np.ceil(bb[:,0].min()-1)));i1=min(1079,int(np.floor(bb[:,0].max())))
        j0=max(0,int(np.ceil(bb[:,1].min()-1)));j1=min(639,int(np.floor(bb[:,1].max())))
        for j in range(j0,j1+1):
            for i in range(i0,i1+1):
                p=a
                for k,x0,s in ((0,i,1),(0,i+1,-1),(1,j,1),(1,j+1,-1)):
                    p=polyclip(p,lambda v:s*(v[k]-x0))
                if len(p):out[j,i]=True
    return out
def score(j,q):
    d=out/str(j);d.mkdir()
    (d/'unexamined.json').write_text(json.dumps(q,separators=(',',':'))+'\n')
    A={};st={}
    for f in q.pop('frames'):
        png=base64.b64decode(f.pop('png').split(',',1)[1],validate=True)
        (d/(f['id']+'.png')).write_bytes(png);a=np.array(Image.open(BytesIO(png)).convert('RGBA'));assert a.shape==(640,1080,4)
        A[f['id']]=a;st[f['id']]={'png':sha256(png).hexdigest(),'rgba':sha256(a.tobytes()).hexdigest(),'draws':f['draws'],'triangles':f['tris'],'queue':sha256(json.dumps(f['queue'],separators=(',',':')).encode()).hexdigest()}
    orig=A['old'];assert np.array_equal(orig,A['restore']) and all(np.array_equal(x[:,:,3],orig[:,:,3])for x in A.values())
    roles=[]
    for i,row in enumerate(pinhole['rows']):
        delta=(A['A'+str(i)][:,:,:3].astype(np.int16)-A['B'+str(i)][:,:,:3])*[1,-1,1]
        mk=(delta!=0).any(2);pure=(delta==255).all(2);mask=closed(q['pose'],row)
        roles.append({'way':row['way'],'wholeSignedPixels':int(pure.sum()),'actualVisibleAny':int(mk.sum()),
            'exactClosedEnvelope':int(mask.sum()),'exterior':int((mk&~mask).sum()),'opposedSigns':bool(delta.min()==0 and delta.max()<=255)})
    q.update(hashes=st,roles=roles,passed=bool(q['trust'] and all(z['actualVisibleAny']>=2 and z['exterior']==0 and z['opposedSigns'] for z in roles)))
    (d/'record.json').write_text(json.dumps(q,indent=2)+'\n')
    receipt['frames'].append({k:q[k]for k in ('pose','trust','roles','passed')});save()
    print('STOCK',j,q['pose']['plane']['time'],q['roles'],flush=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
    p=b.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block')
    p.on('pageerror',lambda e:receipt['errors'].append(str(e)));p.on('console',lambda m:receipt['errors'].append(m.text)if m.type=='error'else None)
    p.route('**/*',lambda r:r.continue_()if r.request.url.startswith(url+'/')else r.abort())
    p.goto(url+'/?departure=harbour-low',wait_until='domcontentloaded')
    val='window.peiCoreRoadReadback'
    f=p.wait_for_function(f'()=>{val}?.ready||{val}?.fail',timeout=160000)
    q=p.evaluate(f'()=>{{const a={val};return [a.ready,a.fail]}}');assert q==[True,None],q
    p.get_by_role('button',name='Begin flight',exact=True).click()
    save()
    for i in range(2):
        start=time.monotonic()
        while True:
            st=p.evaluate(f'()=>{{const a={val};return [a.frames.length,a.fail,a.t,a.mode]}}')
            print('GAME',st,flush=True)
            assert not st[1] and not receipt['errors'],(st,receipt['errors'])
            if st[0]>i:break
            assert time.monotonic()-start<750
            time.sleep(1.75)
        score(i,p.evaluate(f'()=>{val}.frames[{i}]'))
    b.close()
receipt['pass']=all(f['passed']for f in receipt['frames'])and not receipt['errors']and len(receipt['frames'])==2
save();print(receipt['pass'],flush=True)
assert receipt['pass']
