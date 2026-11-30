#!/usr/bin/env python3
"""Independent no-browser read of a Gower original-only immutable receipt."""
import hashlib, io, json, math, sys
from pathlib import Path
from itertools import product
import numpy as np
from PIL import Image

H=lambda x:hashlib.sha256(x).hexdigest()
A,B,C='78da062137f3154c3ae5d18ec132b7afaf424aa9671cec81634843db2ff31369','586ebab2dadeeebf66461e240285ecfe20fa116aefad02ab147d99b288ba2361','cccb37fc064dd9a720ac9428c1f7874e040cd0818f3a6b1fb81e2becc0e334ff'
N=('original','neutral','roleA','roleB','restore'); W,HE=1080,700
assert __debug__
def verify(d,name,h,manifest=False):
    f=d/name;assert f.resolve().is_relative_to(d),name
    b=f.read_bytes();assert H(b)==h,name
    if manifest:
        rows=[s.split('  ',1)for s in b.decode().splitlines()]
        assert len({s[1]for s in rows})==len(rows)
        for sha,p in rows: assert (d/p).resolve().is_relative_to(d) and H((d/p).read_bytes())==sha,p
    return b
def matrix(v):
    m=np.array(v,dtype=np.float64).reshape(4,4,order='F');assert np.isfinite(m).all();return m
def plane_clip(p):
    for j,k in product(range(3),(-1,1)):
        if not len(p):return p
        s=p[:,3]+k*p[:,j];z=[]
        for i,x in enumerate(p):
            n=(i+1)%len(p);b=s[n];a=s[i]
            if a>=0:z.append(x)
            if(a<0)!=(b<0):z.append((p[n]*a-x*b)/(a-b))
        q=[]
        for x in z:
            if not q or not np.array_equal(q[-1],x):q.append(x)
        if len(q)>1 and np.array_equal(q[0],q[-1]):q.pop()
        p=np.asarray(q)
    return p
def screen(c):
    return np.column_stack(((1+c[:,0]/c[:,3])*W/2,(1-c[:,1]/c[:,3])*HE/2))
def panels(p,v,m,input,tri):
    u=[]
    for mode in range(3):
        mat=lambda a:a.astype(np.float64 if mode==0 else np.float32)
        p0,v0,m0,j0=map(mat,(p,v,m,input.T))
        x=m0@j0
        pieces=((p0@v0)@x if mode==2 else p0@(v0@x)).T.astype(np.float64)
        layers=[]
        for i,id in tri:
            f=plane_clip(pieces[i:i+3])
            if len(f)>=3:
                xy=screen(f)
                if abs(doubled_area(xy))>1e-13 and np.min(f[:,3])>0:layers.append((id,xy,f[:,3]))
        u.append(layers)
    return u
def doubled_area(v):
    q=np.roll(v,-1,axis=0)
    return float(np.sum(v[:,0]*q[:,1]-v[:,1]*q[:,0]))
def pixel_closure(layer,points,codes):
    has=np.zeros(len(points),bool); full=has.copy();dep=np.zeros(len(points))
    if not len(points):return has,full,dep
    for id,p,w in layer:
        lo=np.min(p,axis=0);hi=np.max(p,axis=0)
        nearby=np.flatnonzero(((points+1>=lo)&(points<=hi)).all(axis=1))
        if not len(nearby):continue
        pts=points[nearby]
        spans=np.roll(p,-1,axis=0)-p
        side=np.sign(doubled_area(p))
        if side==0:continue
        normals=side*np.column_stack((-spans[:,1],spans[:,0]))
        at=pts.astype(np.float64)@normals.T-np.sum(p*normals,axis=1)
        maybe=(at+np.maximum(normals,0).sum(axis=1)>=-1e-9).all(axis=1)
        yes=(at+np.minimum(normals,0).sum(axis=1)>1e-9).all(axis=1)
        has[nearby[maybe]]=True
        full[nearby[yes&(codes[nearby]==id)]]=True
        if yes.any():
            a=np.linalg.lstsq(np.column_stack((p,np.ones(len(p)))),1/w,rcond=None)[0]
            z=pts[yes]@a[:2]+a[2]+np.minimum(a[:2],0).sum()
            q=nearby[yes]; dep[q]=np.maximum(dep[q],np.divide(1,z,where=z>0,out=np.zeros_like(z)))
    return has,full,dep
def clipped_box(p):
    z=screen(p)
    return np.floor(z.min(axis=0)).astype(np.int64),np.ceil(z.max(axis=0)).astype(np.int64)
def any_rect(points,box):
    return ((points>=box[:2])&(points<box[2:])).all(axis=1)
def clear_mask(row,lock,points,far,raw):
    # Entire potential actual shadow card, no silhouette guess or color subtraction.
    P,V=map(matrix,(pick(row['phases']['original'],'shadow')['proof'][k]for k in ('P','V')))
    shades=pick(row['phases']['original'],'shadow')
    assert all(s in '\n'.join(shades['proof']['linkedSources'])for s in (
        'vec2 off=vec2(.43,.21)*shape.x','position.x*shape.y*1.42,.46','gl_Position=projectionMatrix*viewMatrix*vec4(p,1.)',
        'ramp*(.10+.18*mask)','log2( vFragDepth ) * logDepthBufFC * 0.5'))
    tables={}
    for k,n in (('stem',3),('shape',4),('hedgeGround',4)):
        v=row['forest'][k];x=verify(raw,v['file'],v['sha'])
        assert len(x)==v['bytes']==n*4*shades['params'][-1]==shades['proof'][k]['activeBytes']
        assert shades['proof'][k]['versions']==v['version']
        tables[k]=np.frombuffer(x,dtype='<f4').reshape(-1,n).astype(np.float64)
        assert np.isfinite(tables[k]).all()
    xyz,shape,y=tables['stem'],tables['shape'],tables['hedgeGround']
    dirs=np.array([[-.5,.5],[.5,.5],[-.5,-.5],[.5,-.5]])
    cards=np.ones((len(xyz),4,4))
    cards[:,:,0]=xyz[:,None,0]+.43*shape[:,None,0]+dirs[None,:,0]*1.42*shape[:,None,1]
    cards[:,:,2]=xyz[:,None,2]+.21*shape[:,None,0]+dirs[None,:,1]*1.19*shape[:,None,1]
    cards[:,:,1]=np.where((y==0).all(axis=1)[:,None],xyz[:,None,1]+.46,y[:,[2,3,0,1]])
    q=(cards@V.T)@P.T
    whole=(q[:,:,3]>0).all(axis=1);cross=(q[:,:,3]>0).any(axis=1)&~whole
    may=np.zeros(len(points),bool)
    if len(points):
        lo,hi=points.min(axis=0),points.max(axis=0)+1
        ink=q[whole];s=screen(ink.reshape(-1,4)).reshape(-1,4,2)
        l=np.floor(np.min(s,axis=1))-1.;h=np.ceil(np.max(s,axis=1))+1.
        nearest=ink[:,:,3].min(axis=1)
        ix=np.where(((h>lo)&(l<hi)).all(axis=1))[0]
        for i in ix:may|=any_rect(points,(*l[i],*h[i]))&(far+1>=nearest[i])
        for quad in q[cross]:
            for t in ([0,2,1],[2,3,1]):
                c=plane_clip(quad[t])
                if len(c)>=3:
                    l,h=clipped_box(c);may|=any_rect(points,(*(l-1),*(h+1)))
    air=may.copy()&False; hud=air.copy()
    for q in row['phases']['original']['calls']:
        if q.get('safeBox') is not None:
            assert q['role']=='airframe'
            a=np.array([[x,y,z,1]for x,y,z in product(*zip(q['safeBox'][:3],q['safeBox'][3:]))])
            c=(a@V.T)@P.T
            if (c[:,3]<0).all():continue
            assert (c[:,3]>0).all(), 'airframe crosses eye'
            l,h=clipped_box(c);air|=any_rect(points,(*l,*h))
    for x0,y0,x1,y1 in lock['hudGuard']+row['hud']:
        hud|=any_rect(points,(math.floor(x0),math.floor(y0),math.ceil(x1),math.ceil(y1)))
    return ~(may|air|hud),[int(k.sum())for k in (may,air,hud)]
def pick(phase,role):
    r=[q for q in phase['calls']if q['role']==role];assert len(r)==1,role;return r[0]
def png(raw,ph):
    data=verify(raw,ph['file'],ph['sha256'])
    src=np.asarray(Image.open(io.BytesIO(data)).convert('RGBA'))
    assert src.shape==(HE,W,4)and H(src.tobytes())==ph['rgbaSha256']and H(src[:,:,3].tobytes())==ph['alphaSha256']
    assert np.all(src[:,:,3]==255)and ph['fbo']==[W,HE,4,24,8]
    return src[:,:,:3]
def run(root,raw):
    verify(root,'GOWER-OLD-SOURCE.sha256',A,True);verify(root,'GOWER-OLD-BUILD.sha256',B,True)
    L=json.loads(verify(root,'STOCK-LOCK.json',C));role=json.loads(verify(root,'ROLES.json',L['rolesSHA256']))
    b=(raw/'receipt.json').read_bytes();meta=json.loads(b)
    assert meta['mode']=='old-only'and not meta['candidatePlayback']and meta['source']==A and meta['build']==B
    S={'scope':'independent Gower original wall evidence only','receiptSHA256':H(b),'terminal':meta.get('terminalPhase'),'reportedErrors':meta['errors'],'marks':{}}
    if not meta['nativeCompleted'] or meta['errors']:
        for k,r in meta['cuts'].items():
            S['marks'][k]=[n for n,x in r['phases'].items()if verify(raw,x['file'],x['sha256'])]
        S['verdict']='no complete qualified source run; technical data only';return S
    assert meta['windows']==L['windows']==[[748,756],[848,856],[948,956]]
    original=verify(root,'original-P.f32',role['whole']['position'])
    xyz=np.frombuffer(original,dtype='<f4').reshape(-1,3);ps=np.column_stack((xyz,np.ones(len(xyz))))
    names=[r['id']for r in role['houses']];lookup={int(k.split('/')[1]):i+1 for i,k in enumerate(names)}
    tri=[(z,lookup[d['ordinal']])for d in role['faces']for z in range(d['start'],d['end'],3)]
    assert len(tri)==74 and len(set(i for i,g in tri))==74
    common=np.ones(len(names),bool); exitOK=False
    for i,j in L['windows']:
        r=meta['cuts'][str(i)];f=r['flight'];assert r['completed']and f['trusted']and f['neutral'] and f['view']=='Chase'
        assert f['priorDistance']<i<=f['distance']<j and f['priorTime']<f['time'] and f['agl']>=34
        phases=r['phases'];assert set(phases)==set(N)
        q=pick(phases['original'],'held-wall');f0=q['proof']
        assert q['params']==[0,4,0,role['n']]and q['native']and q['depthWrite']and q['depthTest']and not q['blend']
        P,V,M=[matrix(f0[s])for s in ('P','V','M')]
        assert np.array_equal(M[:3,3],np.array(role['centre'],dtype=np.float32))
        assert np.array_equal(P,matrix(r['P']).astype(np.float32))and np.array_equal(V,matrix(r['V']).astype(np.float32))
        assert np.array_equal(M,matrix(r['actualQModel']).astype(np.float32)) and np.array_equal(M[:3,:3],np.eye(3))
        T={n:png(raw,phases[n])for n in N}; old=T['original']
        assert np.array_equal(old,T['neutral']) and np.array_equal(old,T['restore'])
        for n,m in zip(N,(None,0,1,2,None)):
            ph=phases[n];w=pick(ph,'held-wall'); f=w['proof']
            assert len(ph['calls'])==len(phases['original']['calls']) and f['oldMode']==m
            for oldcall,newcall in zip(phases['original']['calls'],ph['calls']):
                if oldcall['role']!='held-wall':assert oldcall==newcall
            for k in ('P','V','M'): assert f[k]==f0[k]
            assert f['lanes']==f0['lanes']
            assert (w['link']==q['link'])is(m is None)
            if m is None:assert w==q
        a,b1=T['roleA'],T['roleB']; changed=((a!=old)|(b1!=old)).any(axis=2)
        yy,xx=np.nonzero(changed);pts=np.column_stack((xx,yy));mark=np.zeros(len(pts),np.int32)
        dl=np.array([11,19,117]);du=np.array([248,244,143])
        for k in range(1,7):
            v=np.where(np.array([(k>>m)&1 for m in range(3)]),du,dl)
            ghost=((a[yy,xx]==v)&(b1[yy,xx]==dl+du-v)).all(axis=1)
            assert not (ghost&(mark!=0)).any()
            mark[ghost]=k
        pp=panels(P,V,M,ps,tri)
        z=[pixel_closure(g,pts,mark)for g in pp]
        allScope=np.logical_or.reduce([v[0]for v in z]);pure=np.logical_and.reduce([v[1]for v in z])&(mark>0)
        assert bool(allScope.all()), (i,'exterior',int((~allScope).sum()))
        fard=np.maximum.reduce([v[2]for v in z])[pure]
        available,lost=clear_mask(r,L,pts[pure],fard,raw)
        n=[int((mark[pure][available]==k).sum())for k in range(1,7)]
        if i<948:common&=(np.array(n)>=128)
        else:exitOK=not any(pp) and not changed.any()
        S['marks'][str(i)]={'travel':r['flight']['distance'],'counts':dict(zip(names,n)),'purePreExclusion':int(pure.sum()),'anyChanges':int(changed.sum()),
          'protectedShadeAirHud':lost,'nativeCalls':len(phases['original']['calls']),'independentProjectedTriangles':[len(g)for g in pp]}
    S['strictExit']=exitOK;S['commonSameRoots']=[n for n,v in zip(names,common)if v];S['qualified']=bool(common.sum()>=4 and exitOK)
    S['verdict']='ORIGINAL WALL PREREQUISITE PASS' if S['qualified'] else 'HOLD fixed shared-wall/exit capacity'
    return S
if __name__=='__main__':
    r,d=(Path(p).resolve()for p in sys.argv[1:]);print(json.dumps(run(r,d),indent=2))
