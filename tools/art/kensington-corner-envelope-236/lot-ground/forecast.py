"""Frozen-pose closed CPU sky-free geometry forecast; no canvas/New PNG."""
from pathlib import Path
from hashlib import sha256
import sys, json, numpy as np
D=Path('.'); old,lanes,V2=map(Path,sys.argv[1:4])
H=lambda b:sha256(b).hexdigest()
def issue(p,h):
    b=p.read_bytes();assert H(b)==h,(p,H(b),h);return b
p=json.loads((D/'PRELOCK.json').read_bytes());fit=json.loads((D/'FIT.json').read_bytes())
slots=fit['ground']['hashes']
matrix=fit['ground']['matrixTranslation']
P=np.frombuffer(issue(lanes/'ground-position.bin',slots['P']),'<f4').reshape(-1,3).astype('d')+matrix
E=np.frombuffer(issue(lanes/'ground-index.bin',slots['E']),'<u2').reshape(-1,3)
aeb0=json.loads(issue(old/'ROWS.json','3f7caeb166ef84fbc8ab6006c852b00af7db6250f4a9d571e3f5190cdb29b083'))
q=np.frombuffer(issue(old/'old.position',fit['inputSHA256']['AEBP']),'<f4').reshape(-1,3).astype('d')+aeb0['aebCPUAnchor']
R=np.frombuffer(issue(lanes/'road-position.bin','781b840e4e36db964e4cf2f54f00fb786b2e6521853222445d9e5a56a9a65423'),'<f4').reshape(-1,3).astype('d')+[-32500,0,7500]
blocks=np.concatenate([q.reshape(-1,3,3),R.reshape(-1,3,3)],axis=0)
chart=np.frombuffer(issue(D/'LOT-GROUND.rgba',fit['chart']['sha256']),np.uint8).reshape(fit['chart']['shape'])/255.
v=json.loads(issue(V2,'772cabfbf1b6856a3a71d2e0ebb502e57eff1d65334232f996f49fe8b519a31e'))
V3=fit['v3Camera']
pairs=[{'name':'V3 existing one actual 1x','d':V3['d'],'P':V3['projection'],'V':V3['inverse'],'C':V3['position']}]
for t in v['pairs']:
    pairs.append({'name':'V2 separate wall-only prior '+str(t['cut']),'d':t['d'],'P':t['matrix'][:16],'V':t['matrix'][16:],'C':t['camera']})
def lerp(x,y,t):return (1-t)*x+t*y
def smooth(a,b,x):
    q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
xy0=np.array(p['clampedSupport']['originXZ']);ex=np.array(p['clampedSupport']['extent'])
def sample(xz,k):
    uv=(xz-xy0)/ex;uv=np.clip(uv,0,1)
    xy=uv*256.-.5;ij=np.floor(xy).astype(int);f=xy-ij
    i,j=ij.T;u,v=f.T;F=chart[:,:,k]
    at=lambda x,y:F[np.clip(y,0,255),np.clip(x,0,255)]
    return lerp(lerp(at(i,j),at(i+1,j),u),lerp(at(i,j+1),at(i+1,j+1),u),v)
def screen(x):
    return (x[:,:2]/x[:,3,None]*[1,-1]+1)*[600,380]
def bbox(a,b,w=1200,h=760):return (max(0,int(np.floor(a[0]))),max(0,int(np.floor(a[1]))),min(w,int(np.ceil(b[0]))),min(h,int(np.ceil(b[1]))))
def inside(B,z):
    path=np.column_stack((B,np.ones(len(B))))
    return np.min(path@np.linalg.inv(np.column_stack((z,np.ones(3)))),axis=1)>=-1e-9
def worldeye(a,b,c,i):
    uv=np.column_stack([a/600-1,1-b/380,np.ones(len(a)),np.ones(len(a))])
    rays=uv@i.T
    return rays[:,:3]/rays[:,3,None]-c
def largest(a,b):
    # Integer four-connected components of selected center/corner score.
    remaining=set(zip(map(int,a),map(int,b)));top=0;parts=0
    while remaining:
        q=[remaining.pop()];n=1;parts+=1
        while q:
            x,y=q.pop()
            for u,v in ((x,y-1),(x+1,y),(x,y+1),(x-1,y)):
                if (u,v) in remaining:
                    remaining.remove((u,v));q.append((u,v));n+=1
        top=max(top,n)
    return [top,parts]
traces=[]
for f in pairs:
    v,p0=[np.array(f[k]).reshape(4,4).T for k in ('V','P')];vp=p0@v;inverse=np.linalg.inv(vp)
    oldHUD=aeb0['reported'][0 if '190' in f['name'] else 1]['hud']
    # Historical HUD only, not authorizing this later V3 build. Protect the
    # full footer and a 4px conservative halo around every leaf/label.
    ui=[box['rect'] for box in oldHUD if not box['container'] and box['computedOpacity']>0]
    c=np.array(f['C']);assert np.linalg.norm(c-np.linalg.inv(v)[:3,3])<1e-6
    pv=lambda x:np.column_stack((x,np.ones(len(x))))@vp.T
    wB=pv(blocks.reshape(-1,3)).reshape(-1,3,4)
    # No potentially near-straddling AEB triangle is ignored: restrict first
    # by all vertices outside one physical projection clip side.
    clip=np.logical_or.reduce([np.all(s*wB[:,:,i]>wB[:,:,3],axis=1) for i in range(3) for s in (-1,1)])
    assert not np.any(np.any(wB[:,:,3]<=0,axis=1)&~clip)
    b=wB[~clip];flat=b.reshape(-1,4);xyB=screen(flat).reshape(-1,3,2)
    mnB=xyB.min(1);mxB=xyB.max(1);zB=b[:,:,2]/b[:,:,3]
    ob=[]
    for role in fit['roles']:
        assert len(role['shippedFloorChecks'])==1
        id=role['lot'];layer=(0 if id==85 else 1);fac=role['shippedFloorChecks'][0]['facet'];g=P[E[fac]]
        # Rectangle is only a proposal accelerator; all positive closed
        # counts use original N112 ray hits and the actual four-tap bytes.
        x0,z0,x1,z1=role['supportBoundsXZ']
        bound=np.array([[x0,z0],[x1,z0],[x1,z1],[x0,z1]])
        g2=g[:,[0,2]];coef=np.linalg.solve(np.column_stack((g2,np.ones(3))),g[:,1])
        glob=lambda a:np.column_stack((a[:,0],np.column_stack((a,np.ones(len(a))))@coef,a[:,1]))
        B=screen(pv(glob(bound)));fr=bbox(B.min(0),B.max(0));x,y=np.meshgrid(np.arange(fr[0],fr[2]),np.arange(fr[1],fr[3]))
        x=x.ravel()+.5;y=y.ravel()+.5
        normal=np.array([-coef[0],1.,-coef[1]])
        k=coef[2]-c@normal
        def ground(dx,dy):
            rays=worldeye(x+dx,y+dy,c,inverse).reshape(-1,3)
            t=k/(rays@normal);o=c+rays*t[:,None]
            w=o[:,[0,2]];q0=sample(w,layer);positive=(q0>0.)&inside(w,g2)&(t>0)
            return o,q0,positive
        pts,center,yes=ground(0,0)
        keep=yes.copy()
        footprint=np.maximum(np.linalg.norm((ground(1,0)[0]-pts)[:,[0,2]],axis=1),
                             np.linalg.norm((ground(0,1)[0]-pts)[:,[0,2]],axis=1))
        cam=np.linalg.norm(pts-c,axis=1)
        F=(1-smooth(103,151,cam))*(1-smooth(.4,.93,footprint))
        pure=yes.copy();lower=center.copy()
        for src in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]:
            _,gxy,bnd=ground(*src);pure &= bnd;lower=np.minimum(lower,gxy)
        permitted=pure&(F>.05)&(lower>.12)
        basic=int(np.count_nonzero(permitted))
        under=np.zeros(len(x),bool)
        # Conservative test: any known old block with projected closed square
        # overlap could hide part (a 0.000002 NDC depth reserve). Bounds from
        # nearby attributed AEB/road only, canopy/aircraft/HUD still missing.
        ground4=pv(pts);ndcg=ground4[:,2]/ground4[:,3]
        for j in np.flatnonzero(np.all(mnB<=[fr[2],fr[3]],axis=1)&np.all(mxB>=[fr[0],fr[1]],axis=1)):
            Q=xyB[j]
            try:iv=np.linalg.inv(np.column_stack((Q,np.ones(3))))
            except np.linalg.LinAlgError:continue
            if not np.all(np.isfinite(iv)):continue
            ix=np.flatnonzero(permitted&~under&(x+.5>=mnB[j,0])&(x-.5<=mxB[j,0])&
                               (y+.5>=mnB[j,1])&(y-.5<=mxB[j,1]))
            if not len(ix):continue
            bary=np.column_stack((x[ix],y[ix],np.ones(len(ix))))@iv
            rad=.5*(np.abs(iv[0])+np.abs(iv[1]))
            maybe=np.all(bary+rad>=-1e-9,axis=1)
            zz=bary@zB[j]-.5*(abs(iv[0]@zB[j])+abs(iv[1]@zB[j]))
            under[ix] |= maybe&(zz<=ndcg[ix]+2.e-6)
        score=permitted&~under
        hud=np.logical_or.reduce([(x+.5>=l-4.)&(x-.5<=r+4.)&(y+.5>=t-4.)&(y-.5<=b+4.)for l,t,r,b in ui])
        possible=score&~hud
        ob.append(dict(lot=id,facet=fac,screenRect=fr,positiveCentres=int(np.count_nonzero(keep)),
            closedWithLODNoCoowner=basic,pureCellsAfterTypedOriginalAEBAndRoad=int(score.sum()),
            componentLargestAndNumber=largest(x[score]-.5,y[score]-.5),historicalUIProxyAndTypedPeers=int(possible.sum()),
            historicalUIProxyLargestAndNumber=largest(x[possible]-.5,y[possible]-.5),
            footprintQ10Q50Q90M=np.quantile(footprint[score],[.1,.5,.9]).tolist() if np.any(score) else [],
            visibleBlendQ10Q50Q90=np.quantile((lower*F)[score],[.1,.5,.9]).tolist() if np.any(score) else [],
            modelMeetsWeakCapacityFloor=bool(score.sum()>=p['prospectiveNative']['pureStrongMinByLot'][str(id)])))
    traces.append(dict(name=f['name'],d=f['d'],rows=ob))
print(json.dumps({'scope':'Archived 1x perspective only; physical four-corner chart extent + conservative analytic existing AEB/NRN occlusion. No current trees, aircraft, alpha or retime. The recorded historical UI boxes plus 4px are also shown separately as a proxy, not the live V3 UI. Modeled cut capacity is not actual optical eligibility.',
 'testedV3FootageReceipt':fit['inputSHA256']['V3'],'sameNoBrowserSource':H((D/'LOT-GROUND.rgba').read_bytes()),'results':traces,'native':False},indent=2))
