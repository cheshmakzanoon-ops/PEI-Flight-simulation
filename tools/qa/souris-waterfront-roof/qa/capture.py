"""Actual native original polygon witness; no candidate/downstream roof geometry."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from time import monotonic,sleep
import argparse,base64,json,os,re
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

WIDTH,HEIGHT=1200,760
FIXED_TIMES=(18,22,26)
TARGETS={'spinnakers-low':('q0320021',91),'souris-waterfront-pass':('q130333',39)}
H=lambda b:sha256(b).hexdigest()


def footprint(f,triangles):
    p=np.asarray(f['P']).reshape(4,4).T;v=np.asarray(f['V']).reshape(4,4).T
    support=np.zeros((HEIGHT,WIDTH),dtype=bool)
    for tri in triangles:
        clip=(p@v@np.c_[np.asarray(tri),np.ones(3)].T).T
        if not np.isfinite(clip).all() or np.any(clip[:,3]<=0):
            raise ValueError('original roof has an uncertifiable near-plane projection')
        xy=clip[:,:2]/clip[:,3,None]
        points=(xy*np.array([1,-1])+1)*np.array([WIDTH/2,HEIGHT/2])
        left,upper=np.min(points,axis=0)
        right,lower=np.max(points,axis=0)
        a,b=max(0,int(np.ceil(left-1))),min(WIDTH,int(np.floor(right)+1))
        u,d=max(0,int(np.ceil(upper-1))),min(HEIGHT,int(np.floor(lower)+1))
        if a>=b or u>=d:continue
        ys,xs=np.mgrid[u:d,a:b]+.5
        centres=np.stack((xs,ys),-1)
        inside=np.ones((d-u,b-a),dtype=bool)
        edges=np.roll(points,-1,axis=0)-points
        # Separating axes: the bounding box above checks pixel x/y.
        # The three original closed edge-axis projections check the rest.
        for ex,ey in edges:
            n=np.asarray((ey,-ex))
            window=points@n
            screen_dots=centres@n
            radius=(abs(ex)+abs(ey))/2
            inside &= (screen_dots+radius>=window.min()) & (screen_dots-radius<=window.max())
        support[u:d,a:b] |= inside
    return support


def arm(packet,output):
    raw=base64.b64decode(packet.pop('png').split(',',1)[1],validate=True)
    im=np.asarray(Image.open(BytesIO(raw)).convert('RGBA'))
    if im.shape!=(HEIGHT,WIDTH,4):raise ValueError('wrong literal native shape')
    output.write_bytes(raw)
    return im,{'png':H(raw),'RGBA':H(im.tobytes()),'calls':packet['calls'],'tris':packet['tris'],
      'queue':H(json.dumps(packet['queue'],separators=(',',':')).encode())}


def score(k,frame,out,origins):
    if not frame['seal']['match'] or frame['begin']!={'id':'start','trusted':True}:
        raise ValueError('original program/geometry or trusted Begin not witnessed')
    row=next(x for x in origins if x['route']==frame['route'] and x['sourceWorld']==frame['sourceWorld'])
    if len(row['triangles'])!=frame['triangleCount']:raise ValueError('wrong original target lane')
    readbacks={name:arm(frame.pop(name),out/f'{k}-{name}.png') for name in ('old','A','B','restore')}
    images={n:v[0] for n,v in readbacks.items()};old=images['old']
    rec={n:v[1] for n,v in readbacks.items()}
    if rec['old']!=rec['restore'] or any(rec[n]['queue']!=rec['old']['queue'] or rec[n]['calls']!=rec['old']['calls'] or rec[n]['tris']!=rec['old']['tris'] for n in ('A','B')):
        raise ValueError('changed original restore/queue/triangles')
    if any(not np.array_equal(x[:,:,3],old[:,:,3]) for x in images.values()):
        raise ValueError('original alpha changed')
    delta=images['A'][:,:,:3].astype('i2')-images['B'][:,:,:3].astype('i2')
    if np.any(delta[:,:,[0,2]]<0) or np.any(delta[:,:,1]>0):
        raise ValueError('wrong native signed diagnostic palette')
    any_role=np.any(delta,axis=2);full=np.all(delta==[255,-255,255],axis=2)
    frame['reads']=rec
    (out/f'{k}-observed-metadata.json').write_text(json.dumps(frame,indent=2,allow_nan=False)+'\n')
    if np.any(any_role & ~footprint(frame,row['triangles'])):
        raise ValueError('role escapes undilated original triangle projection')
    for k in ('A','B'):
        if np.any(np.any(images[k]!=old,axis=2)&~any_role):
            raise ValueError('colour-only role affected another owner')
    frame['reads']=rec;frame['roofPixels']=int(any_role.sum());frame['fullyCovered']=int(full.sum())
    return frame


def main(a):
    out,base,route=a.out,f'http://127.0.0.1:{a.port}',a.route
    out.mkdir()
    data=[]
    for p in a.pins:
        for row in json.loads(p.read_bytes())['rows']:
            if row['route']==route:
                data.append({'route':route,'sourceWorld':row['world'],'triangles':row['triangles']})
    if not data:raise ValueError('declare exact original geometry inputs')
    report={'scope':'Registered stock only, no changes to PEI, no estimated visibility inferred from camera ranges.',
      'route':route,'frames':[],'errors':[],'complete':False,'everyApertureVisible':False}
    def save():(out/'receipt.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n')
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ['PEI_CHROME'],
          args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
        try:
            page=br.new_page(viewport={'width':WIDTH,'height':HEIGHT},device_scale_factor=1,service_workers='block')
            page.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda r:r.abort())
            page.on('pageerror',lambda e:report['errors'].append(str(e)))
            page.goto(base+'/?departure='+route,wait_until='domcontentloaded')
            page.wait_for_function("window.__ordinaryTownState?.()?.mode==='dispatch' && window.__ordinaryTownState?.()?.exists===true",timeout=120000)
            report['dispatch']=page.evaluate('__ordinaryTownState()');save()
            page.get_by_role('button',name='Begin flight',exact=True).click()
            start=monotonic()
            for i,t in enumerate(FIXED_TIMES):
                while True:
                    st=page.evaluate('__ordinaryTownState()')
                    if st.get('error') or report['errors'] or monotonic()-start>1100:
                        raise RuntimeError(f'fixed witness refused at {t}: {st}')
                    print('TRACK',route,st.get('t'),st.get('frames'),st.get('begin'),flush=True)
                    if st['frames']>i:break
                    if st['t']>t+.2:raise RuntimeError(f'missed prescribed frame: {st}')
                    sleep(2)
                f=page.evaluate('async i=>{const x=__ordinaryTownFrames[i];return {...x,seal:await x.seal}}',i)
                if not t<=f['f']['time']<=t+.16 or (f['tile'],f['ordinal'])!=TARGETS[route]:
                    raise ValueError('wrong fixed receiver/window')
                result=score(i,f,out,data)
                report['frames'].append(result);save()
                print(route,f['f']['time'],result['roofPixels'],result['fullyCovered'],flush=True)
            report['complete']=True
            report['everyApertureVisible']=all(f['roofPixels']>0 for f in report['frames'])
        except BaseException as e:
            report['errors'].append(str(e));raise
        finally:save();br.close()


if __name__=='__main__':
    x=argparse.ArgumentParser(description=__doc__)
    x.add_argument('port',type=int);x.add_argument('out',type=Path)
    x.add_argument('route',choices=TARGETS);x.add_argument('pins',nargs='+',type=Path);main(x.parse_args())
