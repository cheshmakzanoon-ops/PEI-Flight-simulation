"""Reproject unchanged true triangles, verify actual x4 old and new role masks without dilation."""
from pathlib import Path
from hashlib import sha256
import base64,json,math,sys
from PIL import Image
import numpy as np

r,l,d1,d2,o=map(Path,sys.argv[1:])
a,b=[json.loads(p.read_bytes())for p in(r,l)]
H,W=600,984
def h(x):return sha256(x).hexdigest()
def packed(q,k):
    return base64.b64decode(q['packed']['subject']['attrs'][k],validate=True)
assert a['views']==b['views'] and a['recipe']==b['recipe']=={'frame':[W,H]} and a['retained']==b['retained']==15072
assert a['shading']==b['shading'] and a['packed']['floor']==b['packed']['floor'] and a['rev']==b['rev']=='187'
assert a['ornamentTriangles']==12080 and 1<=b['ornamentTriangles']<=720
# Whole unchanged body, then retained actual historic forging socket and shaft.
def pin(verts):
    schema={'position':3,'normal':3,'uv':2,'churchRole':1}
    out={}
    for k,n in schema.items():
        words=4*n*verts
        p,q=packed(a,k)[:words],packed(b,k)[:words]
        assert p==q and len(p)==words
        out[k]=h(p)
    return out
original16=pin(15552)
positionA=np.frombuffer(packed(a,'position'),'<f4').reshape(-1,3)[15072:]
positionB=np.frombuffer(packed(b,'position'),'<f4').reshape(-1,3)[15072:]
assert np.array_equal(positionA.min(0),positionB.min(0)) and np.array_equal(positionA.max(0),positionB.max(0))
limits=json.loads(Path('thresholds.json').read_bytes())
restore=json.loads((d1.parent/'restore.json').read_bytes());assert len(restore)==2
assert all(r['oldOffRestoreExactInSameNativeScene'] and r['newRepeatExact']for r in restore)
matrix=lambda m:np.array(m,float).reshape(4,4,order='F')
def project(q,V):
    m=matrix(V['pp'])@matrix(V['view'])
    p=np.frombuffer(packed(q,'position'),'<f4').reshape(-1,3)[q['retained']:]
    g=np.column_stack((p,np.ones(len(p))))@m.T
    assert np.all(np.abs(g[:,:3])<g[:,3,None])
    plane=((g[:,:2]/g[:,3,None])*[W/2,-H/2]+[W/2,H/2]).reshape(-1,3,2)
    proof=np.zeros((H,W),bool)
    for p in plane:
        x0=max(0,math.ceil(p[:,0].min()-1));x1=min(W-1,math.floor(p[:,0].max()))
        y0=max(0,math.ceil(p[:,1].min()-1));y1=min(H-1,math.floor(p[:,1].max()))
        if x1<x0 or y1<y0:continue
        area=np.sum(p[:,0]*np.roll(p[:,1],-1)-p[:,1]*np.roll(p[:,0],-1))
        if abs(area)<1e-13:continue
        y,x=np.arange(y0,y1+1)[:,None],np.arange(x0,x1+1)[None,:]
        sat=np.ones((y1-y0+1,x1-x0+1),dtype=bool)
        for u,w in zip(p,np.roll(p,-1,axis=0)):
            q,z=np.array((-(w-u)[1],(w-u)[0]))*np.sign(area)
            sat&=q*(x-u[0])+z*(y-u[1])+max(q,0)+max(z,0)>=-1e-8
        proof[y0:y1+1,x0:x1+1]|=sat
    return proof
def native(folder,kind,name):
    d=folder/kind; f=d/(name+'.webp');T=f.read_bytes()
    r=json.loads((d/'receipt.json').read_bytes())
    assert r['coverageSamples']==4 and r['artDraws']==1 and r['extraStudioGroundDraws']==1
    n=next(n for n in r['views']if n['image']==f.name)
    assert h(T)==n['SHA256'] and n['immediateOpaqueRerenderExact']
    m=np.asarray(Image.open(f).convert('RGBA'))
    assert m.shape==(H,W,4)
    return m,h(T),n['subjectNativeBBox']
def weights(folder,name,shape):
    m,a,_=native(folder,'A',name);p,b,_=native(folder,'B',name)
    Q=(m[:,:,:3].astype('i2')-p[:,:,:3])*[1,-1,1]
    assert Q.min()>=0 and Q.max()<=255 and np.array_equal(m[:,:,3],p[:,:,3])
    number=np.rint(np.average(Q.astype(float),axis=2)*4/255)
    # The opposed endpoint colors convert a real fully-opaque 4x resolve into
    # the observable 0/1/2/3/4 support class without classifying the base pigment.
    assert np.max(np.abs(Q-number[:,:,None]*(255/4)))<=1.25
    mark=number>0
    assert np.array_equal(mark,(Q!=0).any(2))
    return number/4,mark,int((mark&~shape).sum()),[a,b]
def bbox(m):
    y,x=np.nonzero(m)
    assert len(x)
    return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
rows=[]
for V in a['views']:
    name=V['name']; O,oh,box0=native(d1,'image',name);N,nh,box1=native(d2,'image',name)
    Y,X=project(a,V),project(b,V)
    w,p,spillOld,st=weights(d1,name,Y);z,q,spillNew,ct=weights(d2,name,X)
    alpha=np.array_equal(N[:,:,3],O[:,:,3]);delta=(O[:,:,:3]!=N[:,:,:3]).any(2)
    stats={'view':name,'originalSubjectBounds':box0,'coarseSubjectBounds':box1,
        'actualOriginalRolePixelBounds':bbox(p),'actualCoarseRolePixelBounds':bbox(q),'sourceCoverageRoleOutsidePhysical':[spillOld,spillNew],
        'rgbChangedPixels':int(delta.sum()),'rgbChangedOutsideBothNativeRoles':int((delta&~(p|q)).sum()),
        'rgbChangedOutsideBothPhysicalSupports':int((delta&~(X|Y)).sum()),'alphaUnchanged':bool(alpha),
        'oldArtMass':float(w.sum()), 'coarseArtMass':float(z.sum()),
        'oldNativeRolePixels':int(p.sum()),'coarseNativeRolePixels':int(q.sum()),
        'weightedIou':float(np.minimum(w,z).sum()/np.maximum(w,z).sum()),
        'pngOrLosslessWebpHashes':{'render':[oh,nh],'referenceMarkers':st,'coarseMarkers':ct}}
    xg,yg=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5)
    stats['oldCoarseMassRatio']=stats['coarseArtMass']/stats['oldArtMass']
    stats['centroidDriftPx']=float(math.hypot(*[float((z*f).sum()/z.sum()-(w*f).sum()/w.sum())for f in (xg,yg)]))
    s0,s1=[np.argwhere(m)for m in (p,q)]
    valid=np.sum((s0[:,None,:]-s1[None,:,:])**2,axis=2)
    stats['symmetricSupportDistancePx']=float(np.sqrt(max(np.min(valid,axis=1).max(),np.min(valid,axis=0).max())))
    stats['passed']=bool(stats['weightedIou']>=limits['weightedCoverageIoUMinimum']
      and limits['nativeEquivalentOpaqueAreaRatio'][0]<=stats['oldCoarseMassRatio']<=limits['nativeEquivalentOpaqueAreaRatio'][1]
      and stats['symmetricSupportDistancePx']<=limits['symmetricNativeSupportDistanceMaxPhysicalPixels']
      and alpha and not any([spillOld,spillNew,stats['rgbChangedOutsideBothNativeRoles'],stats['rgbChangedOutsideBothPhysicalSupports']]))
    rows.append(stats)
p={'scope':'Standalone geometry silhouette comparison in two frozen art-view cameras. Not a place survey, normal aircraft view, model promotion or FPS check.',
 'unchangedBodyAndTwoLiteralForgingPartsThrough15552':original16,
 'ornamentTriangles':[a['ornamentTriangles'],b['ornamentTriangles']],
 'originalAndCoarseUseSameMaterialAndFloor':True,'sameSessionRestore':restore,
 'lockedThresholds':limits,'rows':rows,'passed':all(r['passed']for r in rows)}
o.write_text(json.dumps(p,indent=2)+'\n');print(json.dumps(p,indent=2))
