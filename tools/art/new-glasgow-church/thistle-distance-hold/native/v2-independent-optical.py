"""Independent source-pin and signed 4x resolved coverage audit; existing lossless images only."""
import base64,json,math,sys
from pathlib import Path
from hashlib import sha256
import numpy as np
from PIL import Image

D,X=map(Path,sys.argv[1:])
U=D/'actual-v2'; C=D/'reference-calibration'
json_=lambda p:json.loads(p.read_bytes())
sha=lambda q:sha256(q).hexdigest()
P0,P1=[json_(p)for p in (D/'high.json',D/'low-v2.json')]
assert (D/'low-v2.json').read_bytes()==(X/'v2-native-src.packet').read_bytes()
assert P0['views']==P1['views'] and P0['shading']==P1['shading'] and P0['markers']==P1['markers']
scores=json_(U/'score.json'); prior=json_(C/'restore.json')
assert json_(U/'restore.json')==prior
assert all(q['oldOffRestoreExactInSameNativeScene'] and q['newRepeatExact'] for q in prior)
lims=json_(D/'thresholds.json')
assert lims['weightedCoverageIoUMinimum']==.70 and lims['nativeEquivalentOpaqueAreaRatio']==[.8,1.2] and lims['symmetricNativeSupportDistanceMaxPhysicalPixels']==1
HH,WW=600,984
def scene(label,arm,view):
    ref=U/label/arm; fp=(ref/(view['name']+'.webp'))
    z=json_(ref/'receipt.json')
    assert z['artDraws']==z['extraStudioGroundDraws']==1
    assert z['coverageSamples']==4
    spec=next(v for v in z['views']if v['image']==fp.name)
    assert spec['camera']==view and spec['SHA256']==sha(fp.read_bytes()) and spec['immediateOpaqueRerenderExact']
    a=np.asarray(Image.open(fp).convert('RGBA'),np.uint8)
    assert a.shape==(HH,WW,4)
    if label=='reference':
        # Old arms from the actual compare match the separate frozen calibration bit-for-bit.
        assert fp.read_bytes()==(C/label/arm/fp.name).read_bytes()
    return a,sha(a.tobytes())
def native(Q):
    A,B=Q
    d=(A[:,:,:3].astype('i2')-B[:,:,:3].astype('i2'))*[1,-1,1]
    assert d.min()>=0 and d.max()<=255
    labels=(d.astype(float)[:,:,:,None]-np.arange(5)*255/4)
    valid=(np.abs(labels)<=1.25).all(2)
    assert np.all(valid.sum(axis=-1)==1)
    w=np.argmax(valid,axis=-1)
    delta=np.max(np.abs(d-w[:,:,None]*255/4))
    return w,np.unique(d.reshape(-1,3),axis=0),float(delta)

def projected(v,pkt):
    q=pkt['packed']['subject']
    k=base64.b64decode(q['attrs']['position'],validate=True)
    assert sha(k)==q['sha256']['position']
    fp=np.frombuffer(k,'<f4').reshape(-1,3)[15072:]
    M=lambda f:np.asarray(v[f],float).reshape(4,4,order='F')
    U=np.c_[fp,np.ones(len(fp))]@(M('pp')@M('view')).T
    assert np.all(np.abs(U[:,:3])<U[:,3,None])
    T=(U[:,:2]/U[:,3,None]*[WW/2,-HH/2]+[WW/2,HH/2]).reshape(-1,3,2)
    P=np.zeros((HH,WW),bool)
    m=T.min((0,1));n=T.max((0,1))
    for y in range(max(0,int(np.ceil(m[1]-1))),min(HH,int(np.floor(n[1])+1))):
        for x in range(max(0,int(np.ceil(m[0]-1))),min(WW,int(np.floor(n[0])+1))):
            # Independent square-vs-tessellation closed separating-axis checks.
            centre=np.array([x+.5,y+.5])
            V=T-centre
            bounds=(V.max(1)>=-.5).all(1)&(V.min(1)<=.5).all(1)
            V=V[bounds]
            if len(V)==0:continue
            ed=np.roll(V,-1,axis=1)-V
            ax=np.stack((-ed[:,:,1],ed[:,:,0]),axis=-1)
            dot=np.einsum('ikd,ijd->ikj',ax,V)
            reach=.5*np.abs(ax).sum(-1)
            P[y,x]=bool(np.any(((dot.min(2)<=reach)&(dot.max(2)>=-reach)).all(1)))
    return P

rows=[]
for view,saved in zip(P0['views'],scores['rows']):
    refs,refsHash=zip(*(scene('reference',a,view) for a in ('image','A','B')))
    lows,lowsHash=zip(*(scene('lod',a,view) for a in ('image','A','B')))
    assert all(np.array_equal(r[:,:,3],refs[0][:,:,3])for r in (*refs,*lows))
    assert refsHash[0].startswith({'scale-only':'a4747e7f','scale-companion':'330fc2b5'}[view['name']])
    old,prevCodes,e0=native(refs[1:]);new,nextCodes,e1=native(lows[1:])
    B0,B1=projected(view,P0),projected(view,P1)
    M0,M1=old>0,new>0
    S0,S1=np.argwhere(M0),np.argwhere(M1)
    hit=(lows[0][:,:,:3]!=refs[0][:,:,:3]).any(2)
    sq=np.square(S0[:,None,:]-S1[None,:,:]).sum(2)
    min_,max_=int(np.minimum(old,new).sum()),int(np.maximum(old,new).sum())
    ratio=float(new.sum()/old.sum());iou=min_/max_;drift=float(math.sqrt(max(sq.min(0).max(),sq.min(1).max())))
    spill0,spill1=(int((m&~p).sum())for m,p in ((M0,B0),(M1,B1)))
    external=int((hit&~(B0|B1)).sum());ghost=int((hit&~(M0|M1)).sum())
    assert external==saved['rgbChangedOutsideBothPhysicalSupports'] and ghost==saved['rgbChangedOutsideBothNativeRoles']
    assert [spill0,spill1]==saved['sourceCoverageRoleOutsidePhysical']
    assert int(hit.sum())==saved['rgbChangedPixels']
    assert abs(iou-saved['weightedIou'])<1e-13 and abs(ratio-saved['oldCoarseMassRatio'])<1e-13
    assert abs(drift-saved['symmetricSupportDistancePx'])<1e-13
    state=iou>=.70 and .8<=ratio<=1.2 and drift<=1 and not any([external,ghost,spill0,spill1])
    assert state==saved['passed']
    rows.append({'view':view['name'],'originalResolvedNativeRGBA_SHA256':refsHash[0],'coarseResolvedNativeRGBA_SHA256':lowsHash[0],
      'originalPhaseRGBAAndBothMarkersMatchCalibration':True,'oldAndNewEquivalentOpaquePixels':[int(old.sum())/4,int(new.sum())/4],
      'oldAndNewNativeSignedPixels':[len(S0),len(S1)],'nativeOutsideIndependentClosedOwnMasks':[spill0,spill1],
      'closedOldAndNewMaskSize':[int(B0.sum()),int(B1.sum())],
      'RGBAAlphaExact':True,'changedRGB':int(hit.sum()),'changedOutsideIndependentClosedUnion':external,
      'changedOutsideActualSignedUnion':ghost,'nativeWeightedIoUNumeratorDenominatorInSamples':[min_,max_],
      'nativeWeightedIoU':iou,'nativeEquivalentOpaqueAreaRatio':ratio,'symmetricNativeSupportPx':drift,
      'referenceAndCoarsePaletteQuantizationWorstResidualTo4xCode':[e0,e1],
      'pass':state})
res={'sourceCaptureReceiptSHA256':sha((U/'score.json').read_bytes()),'predeclaredThresholdsSHA256':sha((D/'thresholds.json').read_bytes()),
     'geometryReferenceAndCoarsePinExact':True,
     'retainedSameContextRestoreWitnessSHA256':sha((U/'restore.json').read_bytes()),
     'scope':'Only two independent saved 984x600 4x detached frames of old dense art versus one seven-part downsamples V2, no scenes rerendered. Restore summary from true same-context driver; no separate after image was needed for this scorer. No product scene, movement or hill point claims.',
     'rows':rows,'terminal':'PASS'if all(r['pass']for r in rows)else 'HOLD'}
print(json.dumps(res,indent=2))
