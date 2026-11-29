"""Capture original Elmira trackward lower face in the unchanged first 1.6s of flight."""
import base64,json,os,sys
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

out=Path(sys.argv[2]);out.mkdir();base=f'http://127.0.0.1:{int(sys.argv[1])}'
W,H=1080,640
def auth(q):
    b=base64.b64decode(q.pop('png').split(',',1)[1],validate=True)
    a=np.asarray(Image.open(BytesIO(b)).convert('RGBA'))
    assert a.shape==(H,W,4)
    return b,a
def projected(q):
    matrix=lambda k:np.asarray(q[k],float).reshape(4,4,order='F')
    v=np.array(q['local']);assert v.shape==(9,3)
    src=np.column_stack((v,np.ones(len(v))))@(matrix('projection')@matrix('view')@matrix('world')).T
    assert np.all(src[:,3]>0) and np.all(np.abs(src[:,:3])<src[:,3,None])
    pts=((src[:,:2]/src[:,3,None])*[W/2,-H/2]+[W/2,H/2]).reshape(-1,3,2)
    mask=np.zeros((H,W),bool)
    for p in pts:
        x0,x1=max(0,int(np.ceil(p[:,0].min()-1))),min(W-1,int(np.floor(p[:,0].max())))
        y0,y1=max(0,int(np.ceil(p[:,1].min()-1))),min(H-1,int(np.floor(p[:,1].max())))
        y=np.arange(y0,y1+1)[:,None];x=np.arange(x0,x1+1)[None,:]
        area=np.sum(p[:,0]*np.roll(p[:,1],-1)-p[:,1]*np.roll(p[:,0],-1))
        assert abs(area)>1e-8
        f=np.ones((len(y),x.shape[1]),bool)
        for a,b in zip(p,np.roll(p,-1,axis=0)):
            u,z=np.array((-(b-a)[1],(b-a)[0]))*np.sign(area)
            f&=u*(x-a[0])+z*(y-a[1])+max(u,0)+max(z,0)>=-1e-8
        mask[y0:y1+1,x0:x1+1]|=f
    return mask
def score(q,k):
    folder=out/str(k);folder.mkdir()
    (folder/'unexamined.json').write_text(json.dumps(q,separators=(',',':'))+'\n')
    frames={}; hashes={}
    for f in q.pop('frames'):
        b,a=auth(f);frames[f['id']]=a
        (folder/(f['id']+'.png')).write_bytes(b)
        hashes[f['id']]={'png':sha256(b).hexdigest(),'image':sha256(a.tobytes()).hexdigest(),
           'queue':sha256(json.dumps(f['queue'],separators=(',',':')).encode()).hexdigest(),'tris':f['tris'],'calls':f['calls']}
    O,A,B,R=(frames[n]for n in ('old','A','B','restore'))
    diff=(A[:,:,:3].astype(np.int16)-B[:,:,:3])*[1,-1,1]
    eligible=(diff!=0).any(2);pure=(diff==255).all(2);proj=projected(q)
    q.update(hashes=hashes,pure=int(pure.sum()),mixed=int((eligible&~pure).sum()),envelope=int(proj.sum()),
        exterior=int((eligible&~proj).sum()),alphaPreserved=all(np.array_equal(O[:,:,3],x[:,:,3])for x in(A,B,R)),
        offAndRestore=bool(np.array_equal(O,R)),markerSigns=bool(diff.min()==0 and diff.max()==255))
    q['pass']=q['pure']>=250 and not q['exterior'] and q['alphaPreserved'] and q['offAndRestore'] and q['markerSigns'] and q['neutral'] and q['trust']
    C=frames['paint'];Z=frames['off']
    pa,pb=frames['paintA'],frames['paintB']
    band=(pa[:,:,:3].astype(np.int16)-pb[:,:,:3])*[1,-1,1]
    paintEligible=(band>0).any(2);paintPure=(band==255).all(2)
    D=np.abs(C[:,:,:3].astype(np.int16)-O[:,:,:3]).max(2)
    strong=(D>2)&paintPure
    q['paint']={'nativeEligibleAny':int(paintEligible.sum()),'nativeEligiblePure':int(paintPure.sum()),
      'strongOwned':int(strong.sum()),'changed':int((D>0).sum()),'changedOutsidePaint':int(((D>0)&~paintEligible).sum()),
      'changedOutsideExactFaceSupport':int(((D>0)&~proj).sum()),'eligibleOutsideTrack':int((paintEligible&~eligible).sum()),
      'eligibleOutsideProjection':int((paintEligible&~proj).sum()),'fullTrackWithoutPaint':int((pure&~paintEligible).sum()),
      'alphaEveryPass':all(np.array_equal(O[:,:,3],z[:,:,3])for z in(C,Z,pa,pb)),'emptyOffIsStock':bool(np.array_equal(O,Z)),
      'markerSigns':bool(band.min()==0 and band.max()==255)}
    qp=q['paint']
    q['pass']&=(qp['strongOwned'] >= [160,250][k] and qp['fullTrackWithoutPaint']>=40 and
        all(qp[v]==0 for v in ['changedOutsidePaint','changedOutsideExactFaceSupport','eligibleOutsideTrack','eligibleOutsideProjection']) and
        qp['emptyOffIsStock'] and qp['alphaEveryPass'] and qp['markerSigns'])
    (folder/'record.json').write_text(json.dumps(q,indent=2)+'\n')
    return {k:q[k]for k in ['pos','pure','mixed','envelope','exterior','alphaPreserved','offAndRestore','markerSigns','paint','pass']}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
    p=b.new_page(viewport={'width':W,'height':H},device_scale_factor=1,service_workers='block')
    errors=[];p.on('pageerror',lambda ex:errors.append(str(ex)));p.on('console',lambda m:errors.append(m.text)if m.type=='error' else None)
    def track(r):
        if r.request.url.startswith(base+'/'):r.continue_()
        else:errors.append('unexpected offsite request');r.abort()
    p.route('**/*',track);p.goto(base+'/?departure=elmira-station-low',wait_until='domcontentloaded')
    js='window.elmiraSelectedWall?.state'
    p.wait_for_function(f'()=>{{const s={js};return s?.ready||s?.error;}}',timeout=115000)
    q=p.evaluate(js);assert q['ready'] and not q['error'],q
    print('Original owner ready',flush=True)
    p.get_by_role('button',name='Begin flight',exact=True).click()
    print('Trusted Begin clicked',flush=True)
    p.wait_for_function(f'()=>{{const s={js};return s?.frames.length===2||s?.error;}}',timeout=75000)
    q=p.evaluate(js);assert not q['error'],q['error']
    (out/'unexamined-both.json').write_text(json.dumps(q,separators=(',',':'))+'\n')
    result={'scope':'Elmira matched detached optics on the exact three original trackward wall triangles. Original geometry, measured roof and flight unchanged.',
       'frames':[score(x,i)for i,x in enumerate(q['frames'])],'errors':errors}
    result['passed']=not errors and all(f['pass']for f in result['frames'])
    (out/'receipt.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result),flush=True)
    assert result['passed']
    b.close()
