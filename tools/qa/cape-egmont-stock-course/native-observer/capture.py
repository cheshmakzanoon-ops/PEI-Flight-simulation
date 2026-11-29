"""One locked original flight; run only when the authorized native lock owner is ready."""
from pathlib import Path
import argparse,base64,hashlib,json,os,re,time
from io import BytesIO
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright
from endpoints import decode

HERE=Path(__file__).resolve().parent
SITE='cape-egmont-coastal-pass'
WINDOWS=[(420,426.5),(535,541.5),(820,826.5)]
ROSTER=['old','off','subject-A','subject-B','control-A','control-B','restore']
H=lambda b:hashlib.sha256(b).hexdigest()
CONFIG=[json.loads((HERE/n).read_bytes()) for n in ('cpu-normal.json','cpu-alternate.json')]
W,HGT=1080,700
def clip(v,f):
    if not v:return []
    out=[];p=v[-1];dp=f(p)
    for q in v:
        dq=f(q)
        if (dp>=0)!=(dq>=0):out.append(p+(q-p)*(dp/(dp-dq)))
        if dq>=0:out.append(q)
        p,dp=q,dq
    return out
def support(f,polys,bits):
    dtype=np.float64 if bits==64 else np.float32
    matrices=[np.array(f[k],dtype=dtype).reshape(4,4,order='F') for k in ('world','viewMatrix','projection')]
    mask=np.zeros((HGT,W),bool)
    for poly in polys:
        allpoints=np.c_[poly,np.ones(3)].astype(dtype).T
        for mat in matrices:allpoints=mat@allpoints
        vs=[a.astype('f8') for a in allpoints.T]
        for ax in range(3):
            for sign in (-1.,1.):vs=clip(vs,lambda a:a[3]+sign*a[ax])
        if len(vs)<3:continue
        vs=np.array(vs);p=(1+vs[:,:2]/vs[:,3,None]*[1,-1])*[W/2,HGT/2]
        low=np.maximum(0,np.ceil(p.min(axis=0)-1).astype(int))
        hi=np.minimum([W,HGT],np.floor(p.max(axis=0)).astype(int)+1)
        if np.any(hi<=low):continue
        if (p[:,0]*np.roll(p[:,1],-1)-p[:,1]*np.roll(p[:,0],-1)).sum()<0:p=p[::-1]
        x0,y0=low;x1,y1=hi;yy,xx=np.mgrid[y0:y1,x0:x1]
        keep=np.ones(xx.shape,bool)
        for a,b in zip(p,np.roll(p,-1,axis=0)):
            u,v=b-a
            keep&=u*(yy-a[1])-v*(xx-a[0])+max(0.,u)+max(0.,-v)>=0.
        mask[y0:y1,x0:x1]|=keep
    return mask
def largest4(m):
    yy,xx=np.where(m);left=set(zip(xx,yy));largest=0
    while left:
        q=[left.pop()]
        for x,y in q:
            for n in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                if n in left:left.remove(n);q.append(n)
        largest=max(largest,len(q))
    return largest
def unpack(r,prefix,out):
    s=[p['key'] for p in r]
    assert s==ROSTER
    A=[];assets={}
    for x in r:
        raw=base64.b64decode(x['png'].split(',',1)[1],validate=True)
        pixels=np.array(Image.open(BytesIO(raw)).convert('RGBA'))
        assert pixels.shape==(HGT,W,4)
        name=f"{prefix}-{x['key']}.png"
        (out/name).write_bytes(raw)
        A.append(pixels)
        assets[x['key']]={'png':H(raw),'rgba':H(pixels.tobytes())}
    return np.stack(A),assets
def scope(arms,f):
    O=arms[0]['queue']
    assert all(x['calls']==arms[0]['calls'] and x['triangles']==arms[0]['triangles'] and len(x['queue'])==len(O) for x in arms)
    required={'owner','land','water','hull'}
    assert {k for k in required if len([i for i in O if i[0]==k])==1}==required
    for entry,x in enumerate(arms):
        for curr,old in zip(x['queue'],O):
            assert curr[:4]==old[:4]
            authored=old[0]=='owner' if entry in (2,3) else old[0] in required-{'owner'} if entry in (4,5) else False
            if authored:assert curr[4]>=0 and curr[4]!=old[4] and curr[5]>=0
            else:assert curr==old
    return {'matched':True,'ownerAndControls':{k:next(r[1:] for r in O if r[0]==k)for k in sorted(required)},'draws':arms[0]['calls'],'tris':arms[0]['triangles'],'queue':H(json.dumps(O,separators=(',',':')).encode())}
def decode_exact(a,b,original):
    rgb=(a[:,:,:3]!=b[:,:,:3]).any(2)
    hi=(a[:,:,:3]==255)&(b[:,:,:3]==0)
    lo=(a[:,:,:3]==0)&(b[:,:,:3]==255)
    full=(hi|lo).all(2)
    codes,good=decode([(a,b)],original[:,:,3],bits=3,allowed=(1,2,3))
    assert np.array_equal(full,good),'unknown fully signed code'
    mark=((a!=original).any(2)|(b!=original).any(2))
    assert not (mark&~rgb).any(),'noncausal overlay'
    return codes,rgb
def frame(fid,f,out,report):
    arms=f.pop('arms');raw,assets=unpack(arms,fid,out);f['raw']=assets
    report['frames'].append(f)
    assert fid in range(3);lo,hi=WINDOWS[fid]
    assert f['route']==SITE and f['mode']=='flight' and lo<=f['distance']<hi
    assert f['flight']['status']=='flying' and f['flight']['time']>0
    assert f['surface']['land']==(fid==2) and not f['surface']['runway']
    c=CONFIG[f['key']];fold=f['landSeal']
    assert fold['match'] and fold['seams'].startswith('112:') and f['attr']==c['owners']['whole'] and f['world']==c['owners']['objectWorld']
    assert len({assets[k]['png']for k in ('old','off','restore')})==1
    assert np.array_equal(raw[0],raw[1]) and np.array_equal(raw[0],raw[6])
    assert np.array_equal(raw[:,:,:,3],np.broadcast_to(raw[0,:,:,3],raw[:,:,:,3].shape))
    f['scope']=scope(arms,f)
    (roles,changes),(controls,_)=decode_exact(*raw[2:4],raw[0]),decode_exact(*raw[4:6],raw[0])
    counts=[int((roles==i).sum())for i in (1,2,3)];co=[int((controls==i).sum())for i in (1,2,3)]
    f['counts']={'roofWallsNeighbor':counts,'oceanGroundHull':co,'roofLargest4':largest4(roles==1)}
    assert all(i>=64 for i in co),f['counts']
    assert not (changes&(controls!=0)).any()
    owner=c['owners']['roles']
    faces=[[v['local']for v in owner['258']['faces']if v['role']==r]for r in ('roof','wall')]
    faces.append([v['local']for v in owner['38']['faces']])
    f['physical']={}
    for bits in (64,32):
        p=[support(f,x,bits)for x in faces]
        union=np.logical_or.reduce(p)
        stats={'exterior':int((changes&~union).sum()),'roleExterior':[int(((roles==i+1)&~p[i]).sum())for i in range(3)],
               'unoccludedSupport':[int(m.sum()) for m in p]}
        f['physical'][str(bits)]=stats
        assert not stats['exterior'] and stats['roleExterior']==[0,0,0]
        if fid==2:assert stats['unoccludedSupport']==[0,0,0]
    if fid==2:assert counts==[0,0,0] and not changes.any() and np.array_equal(raw[0],raw[2]) and np.array_equal(raw[0],raw[3])
    else:assert counts[0]>=6 and f['counts']['roofLargest4']>=3 and counts[1]>=96 and counts[2]>=12,f['counts']

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--port',required=True,type=int);parser.add_argument('--out',required=True,type=Path)
    a=parser.parse_args();out=a.out;out.mkdir();final=out/'receipt.json'
    base='http://127.0.0.1:'+str(a.port);url=base+'/?departure='+SITE
    result={'scope':'Original stock Egmont virtual route; native markers only','pass':False,'frames':[],'errors':[]}
    def save(): final.write_text(json.dumps(result,indent=2)+'\n')
    selected=[]
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
            page=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1,service_workers='block')
            page.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda r:r.abort())
            page.on('pageerror',lambda e:result['errors'].append(str(e)))
            page.on('console',lambda c:result['errors'].append(c.text) if c.type=='error' else None)
            def tap(r):
                if r.url==base+'/world/buildings/index.json' or \
                   r.url==base+'/world/buildings/tiles.pack' and r.request.headers.get('range')=='bytes=188124-221212':
                    selected.append(r)
            page.on('response',tap)
            page.goto(url,wait_until='domcontentloaded')
            page.wait_for_function('window.__capeEgmontState?.()?.ready === true || !!window.__capeEgmontState?.()?.error',timeout=120000,polling=350)
            ready=page.evaluate('__capeEgmontState()')
            assert ready['ready'] and ready['mode']=='dispatch' and ready['view']==0 and ready['t']==0 and not result['errors'],ready
            result['dispatch']=ready
            result['stockHTTP']=[{'object':r.url.removeprefix(base),'status':r.status,'body':H(r.body()),
                'contentRange':r.headers.get('content-range'),'lengthHeader':r.headers.get('content-length')} for r in selected]
            stock=CONFIG[0]['source'];i=[r for r in result['stockHTTP']if r['object'].endswith('index.json')]
            q=[r for r in result['stockHTTP']if r['object'].endswith('tiles.pack')]
            assert len(i)==2 and all(r['status']==200 and r['body']==stock['index'] and
                r['lengthHeader']=='56569' and r['contentRange'] is None for r in i), i
            assert len(q)==1 and q[0]['status']==206 and q[0]['body']==stock['wire'] and q[0]['lengthHeader']=='33089'
            assert re.fullmatch(r'bytes 188124-221212/\d+',q[0]['contentRange'] or '')
            page.get_by_role('button',name='Begin flight',exact=True).click()
            result['begin']=page.evaluate('__capeEgmontBegin()')
            assert result['begin']['sawTrusted'] and result['begin']['beginTimestamp']>0
            save()
            deadline=time.monotonic()+600
            for j in range(3):
                while True:
                    status=page.evaluate('__capeEgmontState()')
                    print('STOCK',status['t'],status['distance'],status['frames'],status.get('error'),flush=True)
                    if status.get('error') or any(isinstance(e,str) for e in result['errors']):raise ValueError(status)
                    if status['frames']>j:break
                    if time.monotonic()>deadline:raise TimeoutError('unmet immutable aperture')
                    time.sleep(1.)
                f=page.evaluate('async j=>{const f=__capeEgmontFrames[j];return {...f,landSeal:await f.landSeal};}',j)
                try:frame(j,f,out,result)
                except AssertionError as e:
                    # A legitimate numeric failure must not cause retiming of
                    # subsequent registrations. Keep all actual fixed windows.
                    result['errors'].append({'frame':j,'type':'score','detail':str(e)})
                save()
            b.close()
        result['pass']=len(result['frames'])==3 and not result['errors']
    except Exception as e:
        result['errors'].append(str(e));raise
    finally:save()
    if not result['pass']:raise SystemExit(2)
if __name__=='__main__':main()
