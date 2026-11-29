"""Independently replay actual stored Cape Tryon movie-frame arms. No browser or renderer."""
from pathlib import Path
from hashlib import sha256
import json,math,sys
import numpy as np
from PIL import Image

world=Path(sys.argv[1])
source=json.loads(world.read_bytes())
W,H=860,580
v=np.asarray(source['positions'],'<f4')
assert len(v)==55*9 and sha256(v.tobytes()).hexdigest()=='ad17e17e8e5c28483c12839b48c7fb35d46eba9d0d422f67acb63caf33b40bf6'
assert source['origin']==[-23443.888671875,0,-3876.2265625]
M=np.eye(4);M[:3,3]=source['origin']
pos=v.reshape(-1,3)
def clip_poly(poly,f):
    if not len(poly):return []
    r=[];a=poly[-1];x=f(a)
    for b in poly:
        y=f(b)
        if (x<0)!=(y<0):r.append(a+(b-a)*x/(x-y))
        if y>=0:r.append(b)
        a,x=b,y
    return r
def screen_polys(d,fp32=False):
    Q,V=[np.asarray(d[z],float).reshape(4,4,order='F')for z in ('projection','worldToView')]
    P=np.c_[pos,np.ones(len(pos))]
    A=V@M
    if fp32:C=((P.astype('f4')@A.astype('f4').T)@Q.astype('f4').T).astype(float)
    else:C=(P@A.T)@Q.T
    result=[]
    for j,tri in enumerate(C.reshape(-1,3,4)):
        q=list(tri)
        for i in range(3):
            for s in (-1,1):q=clip_poly(q,lambda t:t[3]+s*t[i])
        if len(q)<3:continue
        q=np.asarray(q);assert np.min(q[:,3])>0
        tt=q[:,:2]/q[:,3,None]*[W*.5,-H*.5]+[W*.5,H*.5]
        result.append((j,tt))
    return result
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
def signs(a,b):
    m=(a[:,:,:3]-b[:,:,:3])*[1,-1,1]
    u=np.rint(np.mean(m,axis=2)*(4/255))
    valid=(np.abs(m-u[:,:,None]*255/4)<=1.25).all(2)&(u>=0)&(u<=4)&(m>=0).all(2)
    return m,u.astype('i2'),valid

out=[]
for path in map(Path,sys.argv[2:]):
    parent=path/'moving.json'
    data=json.loads(parent.read_bytes())
    for kk,d in data.items():
        target=int(kk)
        f=math.hypot(d['x']-d['start'][0],d['z']-d['start'][1])
        assert abs(f-d['m'])<1e-9 and target<=f<=target+6.5
        assert d['viewport']==[860,580,1] and d['samples']==4 and d['err']==0 and not d['errors']
        assert d['site']==('harbour-low'if d['case']=='cold'else'cape-tryon-coast') and d['view']==0
        A={}; imageHashes={}
        calls=d['pairStats'];assert isinstance(calls,list)and len(calls)==3 and d['realStats']==calls[1]
        for role in ['actual',*(f'{a}-{b}' for a in ('before','after','rollback')for b in ('beauty','skyA','skyB'))]:
            q=path/(kk+'-'+role+'.png')
            imageHashes[role]=sha256(q.read_bytes()).hexdigest()
            with Image.open(q) as img: u=np.asarray(img.convert('RGBA')).astype('i2')
            assert u.shape==(H,W,4); A[role]=u
        assert np.array_equal(A['actual'],A['after-beauty'])
        assert all(np.array_equal(A['before-'+z],A['rollback-'+z])for z in ('beauty','skyA','skyB'))
        beauty0,beauty1=[A['%s-beauty'%z]for z in ('before','after')]
        delta=np.max(np.abs(beauty1[:,:,:3]-beauty0[:,:,:3]),axis=2); R=delta>0
        alpha=int((beauty0[:,:,3]!=beauty1[:,:,3]).sum())
        old,U,B=signs(A['before-skyA'],A['before-skyB'])
        new,V,C=signs(A['after-skyA'],A['after-skyB'])
        O,N=(np.abs(x).max(2)for x in (old,new))
        polys=screen_polys(d)
        exact=pixel_mask(polys); actual32=pixel_mask(screen_polys(d,True))
        line=np.any(old!=new,axis=2)
        oldmasked=(O==0); changingAtOldZero=int((R&oldmasked).sum())
        refdelta=int((N>O+1).sum())
        wasPure=(old==255).all(2)
        leftPure=(new==255).all(2)
        # These track exact native phase/raw occupancy separately from the
        # original prelocked max-channel 247 classifier.
        skyLost=(U>V)&B&C
        sampleShift=(U-V)[B&C]
        rec={
          'case':d['case'],'nominationM':target,'actualDistanceFromFirstCompletedPaintM':f,
          'actualCasePlaneXYZ':[d['x'],d['y'],d['z']],'firstCompletedChaseXZ':d['start'],
          'originalMovingJsonSHA256':sha256(parent.read_bytes()).hexdigest(),'archivedArmPNGSha256':imageHashes,
          'equalActualBeforeAfterControls':True,'rgbaAllRestoresMatch':True,'allNamedControlsSameSize':True,
          'originalOpaqueForegroundPixelLeak':changingAtOldZero,
          'rawFullFrameAlphaChanges':alpha,'rawActualPaintEqPairedRGBA':True,
          'actualRenderedAliveAddition':list(map(lambda a:a[1]-a[0],zip(calls[0],calls[1]))),
          'changedRGBPixels':int(R.sum()),'strongRGBMin10':int((delta>=10).sum()),
          'oldLockedPureMin247Removed':int(((O>=247)&(N<247)).sum()),
          'independentExactPure255Removed':int((wasPure&~leftPure).sum()),
          'oldLockedMaxChannelIncreaseOverOne':refdelta,
          'unclassifiableCoverageWhereRGBChanged':int((R&~(B&C)).sum()),
          'independentExactFourSampleSkyIncrease':int(((V>U)&B&C).sum()),
          'independentFourSampleSkyLossSamples':int(sampleShift[sampleShift>0].sum()),
          'RGBChangedWithoutIndependentSignedSkyLoss':int((R&~skyLost).sum()),
          'unexpandedClosedProjectedPhysicalPixels':int(exact.sum()),
          'RGBOutsideProjectedExactPhysicalPixels':int((R&~exact).sum()),
          'RGBOutsideProjectedRoundedGPUFloatAssociations':int((R&~actual32).sum()),
          'signedSkyChangesOutsideExactCandidateProjection':int((line&~exact).sum()),
          'changedRGBWithChangedAlphaAnyArm':any(np.any(x[:,:,3]!=beauty0[:,:,3])for x in A.values()),
          'scopeControlWasOriginallyWet':d.get('capeWetState'),
        }
        assert rec['changedRGBPixels']==d['changed'] and rec['strongRGBMin10']==d['strong']
        assert rec['oldLockedPureMin247Removed']==d['removedPure']
        assert changingAtOldZero==d['occupiedChanged']==alpha==d['alphaChanged']==refdelta==d['increasedSky']==0
        if d['case']=='standard':
            assert d['actualState']=='mounted' and rec['actualRenderedAliveAddition']==[1,55] and rec['oldLockedPureMin247Removed']>=15 and rec['strongRGBMin10']>=15
        elif d['case']=='legacy':
            assert d['actualState']=='mounted' and rec['actualRenderedAliveAddition']==[1,55]
        else:
            assert d['actualState']!='mounted' and rec['actualRenderedAliveAddition']==[0,0] and not R.any()
        out.append(rec)
print(json.dumps({'scope':'Read-only verification of full raw same-RAF 860x580 4x standard/control arms. Physical support rebuilt exactly from the signed 55 candidate faces, posed P/V and actual Three model origin with no crop padding. Scene draw/program counts are recorder witnesses, not inferred from shaders or stills. Independent signed-sample diagnostics separately labelled; no unsupported claim of explicit per-sample repair ID without arm.','rows':out},indent=2))
