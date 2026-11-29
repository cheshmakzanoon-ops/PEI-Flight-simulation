"""Independent closed-pixel support and signed native North Cape replay."""
from pathlib import Path
from hashlib import sha256
import json,math,sys
import numpy as np
from PIL import Image
src=Path(sys.argv[1]);P=json.loads((src/'phases.json').read_bytes())
model=json.loads((src/'geometry.json').read_bytes())
W,H=1080,700
screen=json.loads((Path(__file__).parent/'../offline/inputs/geometry-screen.json').read_text())
manifest=json.loads((Path(__file__).parent/'../offline/inputs/local-field-review.json').read_text())
receiver=np.asarray(screen['receivers'][0]['vertices'])
plane=np.linalg.solve(np.c_[receiver[:,0],receiver[:,2],np.ones(3)],receiver[:,1])
xxx,zzz,r,b=manifest['boundsXZ']
ax,az=screen['anchorXZ']
def matrix(x):return np.asarray(x,dtype=float).reshape(4,4,order='F')
def clip_poly(poly,f):
    if not len(poly):return []
    r=[];a=poly[-1];x=f(a)
    for b in poly:
        y=f(b)
        if (x<0)!=(y<0):r.append(a+(b-a)*x/(x-y))
        if y>=0:r.append(b)
        a,x=b,y
    return r
def pixel_mask(polys):
    # Independently intersect every closed physical square with the exact clipped polygon.
    result=np.zeros((H,W),bool)
    for _,poly in polys:
        lo=np.maximum(np.ceil(poly.min(0)-1),0).astype(int)
        hi=np.minimum(np.floor(poly.max(0))+1,[W,H]).astype(int)
        if (lo>=hi).any():continue
        yy,xx=np.indices((hi-lo)[::-1],dtype=float)
        c=np.stack((xx+.5+lo[0],yy+.5+lo[1]),axis=2)
        edge=np.roll(poly,-1,axis=0)-poly;axes=np.r_[np.eye(2),np.c_[-edge[:,1],edge[:,0]]]
        mk=np.ones_like(yy,bool)
        for a in axes:
            span=poly@a;mid=c@a;reach=np.abs(a).sum()/2
            mk &= (mid+reach>=span.min())&(mid-reach<=span.max())
        result[lo[1]:hi[1],lo[0]:hi[0]]|=mk
    return result

def polygons(part,d,drawing):
    Q,V,M=map(matrix,(d['prj'],d['view'],drawing['matrix']))
    arr=np.asarray(part['pos'],dtype='f4').reshape(-1,3)
    src=np.c_[arr,np.ones(len(arr))]
    pts=(src@(V@M).T)@Q.T
    if part['index'] is not None:pts=pts[np.asarray(part['index'],dtype=np.int64)]
    begin,n=drawing['draw'];pts=pts[begin:]if n is None else pts[begin:begin+n]
    result=[]
    for i,t in enumerate(pts.reshape(-1,3,4)):
        p=list(t)
        for a in range(3):
            for sg in (-1,1):p=clip_poly(p,lambda q:q[3]+sg*q[a])
        if len(p)<3:continue
        p=np.asarray(p)
        assert np.all(p[:,3]>0)
        xy=p[:,:2]/p[:,3,None]*[W/2,-H/2]+[W/2,H/2]
        result.append((i,xy))
    return result
def digest(path):return sha256(path.read_bytes()).hexdigest()
result={}
allparts=set()
for key,d in P.items():
    actual_names={c['role']for c in d['a']['actual']['calls']}
    A={name:np.asarray(Image.open(src/f'{key}-{name}.png').convert('RGBA')).astype(np.int16) for name in d['a']}
    assert all(x.shape==(H,W,4)for x in A.values())
    assert all((x[:,:,3]==A['stock'][:,:,3]).all()for x in A.values())
    assert np.array_equal(A['stock'],A['stockRestore']) and np.array_equal(A['actual'],A['normal']) and np.array_equal(A['actual'],A['normalRestore'])
    expected=[c for c in d['a']['actual']['calls']if c['role']!='ground']
    windows=np.zeros((H,W),bool)
    by_role={}
    for role in expected:
        assert model[str(role['mid'])]['role']==role['role']
        mm=pixel_mask(polygons(model[str(role['mid'])],d,role))
        allparts.add(role['mid']);by_role[role['role']]=mm;windows|=mm
    rgb=np.max(abs(A['stock'][:,:,:3]-A['actual'][:,:,:3]),axis=2)
    strong=rgb>2
    masks={r:np.any(A[n+'W'][:,:,:3]!=A[n+'B'][:,:,:3],axis=2)for r,n in [('solid','solid'),('pane','pane')]}
    rec={'scopePixels':int(windows.sum()),'stockWorldPixelsChanged':int((rgb>0).sum()),'strongPixels':int(strong.sum()),
          'beautyOutsideExactScreenSpaceDraws':int(((rgb>0)&~windows).sum()),
          'byRole':{q:{'projectedPixels':int(by_role.get(q,np.zeros_like(windows)).sum()),
                       'signedPixels':int(m.sum()),'signedPixelsOutsideClosedProjection':int((m&~by_role.get(q,np.zeros_like(windows))).sum())} for q,m in masks.items()},
          'linkedOriginalPrograms':[c['pid']for c in expected],
          'absoluteTravelM':math.hypot(d['pose'][0]+60641.94124825952,d['pose'][2]+61909.001129262324),
          'actualPNG_SHA256':digest(src/f'{key}-actual.png'),'rawPNG_SHA256':{k:digest(src/f'{key}-{k}.png')for k in d['a']}}
    assert abs(rec['absoluteTravelM']-d['d'])<1e-9 and int(key)<=d['d']<=int(key)+6.5
    assert rec['strongPixels']==d['score']['strong']
    assert rec['beautyOutsideExactScreenSpaceDraws']==0 and all(not v['signedPixelsOutsideClosedProjection']for v in rec['byRole'].values())
    if 'shade' in A:
        aa,bb,cc=plane
        corners=np.asarray([[x+ax,aa*x+bb*z+cc,z+az,1.]for x,z in ((xxx,zzz),(r,zzz),(r,b),(xxx,b))])
        q=(corners@matrix(d['view']).T)@matrix(d['prj']).T
        projected=list(q)
        for p in range(3):
            for sg in (-1,1):projected=clip_poly(projected,lambda a:a[3]+sg*a[p])
        e=np.asarray(projected)
        G=pixel_mask([(0,e[:,:2]/e[:,3,None]*[W/2,-H/2]+[W/2,H/2])]) if len(e)>=3 else np.zeros((H,W),bool)
        shade=np.max(abs(A['normal'][:,:,:3]-A['shade'][:,:,:3]),axis=2)
        palette=np.any(A['role-a'][:,:,:3]!=A['role-b'][:,:,:3],axis=2)
        metrics={'brightenedAnyByMoreThanOneCode':int((np.max(A['shade'][:,:,:3]-A['normal'][:,:,:3],axis=2)>1).sum()),'changed':int((shade>0).sum()),'strong':int((shade>2).sum()),
                 'nativeSigned':int(palette.sum()),'outsideProjectedRegion':int(((shade>0)&~G).sum()),
                 'outsideSignedOpticalMask':int(((shade>0)&~palette).sum()),
                 'alphaExact':bool((A['shade'][:,:,3]==A['normal'][:,:,3]).all()),
                 'stockRestoreExact':bool(np.array_equal(A['normal'],A['restore'])),
                 'censusExact':d['a']['normal']['stats']==d['a']['shade']['stats']}
        assert metrics['strong']==d['contactScore']['strong']
        assert metrics['alphaExact'] and metrics['stockRestoreExact'] and metrics['censusExact']
        assert not metrics['brightenedAnyByMoreThanOneCode']
        metricMode={x:d['a'][x]['result']for x in ('variant-off','shade','role-a','role-b','repeat')}
        metrics['allShadeModesAndNativeSingleOwner']=metricMode
        assert np.array_equal(A['actual'],A['variant-off']) and np.array_equal(A['shade'],A['repeat'])
        assert not metrics['outsideProjectedRegion'] and not metrics['outsideSignedOpticalMask']
        rec['shadowIndependent']=metrics
    result[key]=rec
print(json.dumps({'phases':result,'fullGeometrySHA256':digest(src/'geometry.json'),'originalReceiptSHA256':digest(src/'phases.json')},indent=2))
