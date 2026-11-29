#!/usr/bin/env python3
"""Independent raw stock recipient replay for the three already-existing wall triangles."""
import base64, hashlib, io, json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image
root,raw=map(Path,sys.argv[1:])
b=(root/'src/render/elmira-station/elmira.generated.ts').read_bytes()
j=json.loads(b.decode().split('export const ELMIRA_PACKET=')[1].split(' as const;')[0]); cert=raw/'receipt.json'; meta=json.loads(cert.read_text())
sha=lambda v:hashlib.sha256(v).hexdigest()
assert sha(b)=='326a41a839c27b92d07508053e6d80cbada71de0a3d6068530c2056ac3bf2d5c'
# Six literal production stream sections, all independent of the recorded fixture data.
P=np.frombuffer(base64.b64decode(j['body']['position']),'<f4').reshape(-1,3)[:9]
UV=np.frombuffer(base64.b64decode(j['body']['uv']),'<f4').reshape(-1,2)[:9]
N=np.frombuffer(base64.b64decode(j['body']['normal']),'<f4').reshape(-1,3)[:9]
assert P.shape==(9,3) and np.all(N==N[0]) and j['span']==[12006,12048] and j['lowerNewVertices']==132
fixed_world=np.eye(4);fixed_world[:3,3]=[88941.43916029067,0,8612.871930334744]
w,h=1080,640
def matrix(q,k):return np.asarray(q[k],float).reshape(4,4,order='F')

def clip(poly,c,k,sense):
    ans=[]
    A=poly[-1];a=sense*(A[k]-c)
    for B in poly:
        b=sense*(B[k]-c)
        if (a>=0)!=(b>=0): ans.append(A+(B-A)*(a/(a-b)))
        if b>=0: ans.append(B)
        A,a=B,b
    return ans

def covered(points):
    # Compute literal closed-square intersection via four polygon clips.
    whole=np.zeros((h,w),bool)
    for t in points.reshape(-1,3,2):
        for y in range(max(0,math.ceil(t[:,1].min()-1)),min(h,math.floor(t[:,1].max())+1)):
            for x in range(max(0,math.ceil(t[:,0].min()-1)),min(w,math.floor(t[:,0].max())+1)):
                p=list(t)
                for c,k,sense in ((x,0,1),(x+1,0,-1),(y,1,1),(y+1,1,-1)):
                    if not p:break
                    p=clip(p,c,k,sense)
                if p:whole[y,x]=True
    return whole

def frame(pred,q,i):
    d=raw/str(i)
    assert q['source']=={'tile':'q1331','ordinal':195,'first':12006,'count':9,'samples':4,'viewport':[w,h]}
    assert q['neutral'] is True and q['trust'] is True and q['pos']['status']=='flying'
    assert np.array_equal(matrix(q,'world'),fixed_world)
    assert np.array_equal(np.asarray(q['local']),P.astype(float))
    p=matrix(q,'projection');v=matrix(q,'view')
    assert abs(p[1,1]-1.0/math.tan(math.radians(53)/2.0))<1e-14 and abs(p[0,0]*w/h-p[1,1])<1e-14
    # CP source expression projection × view × world, already-shipped P as native words.
    pos=np.column_stack((P,np.ones(9)))
    model=(fixed_world@pos.T).T
    assert np.linalg.matrix_rank(v)==4
    vp=p@v; clipfour=(vp@model.T).T
    assert np.all(clipfour[:,3]>0) and np.all(np.abs(clipfour[:,:3])<clipfour[:,3,None])
    screen=((clipfour[:,:2]/clipfour[:,3,None])*[.5,-.5]+.5)*[w,h]
    region=covered(screen)
    arrays={}
    true_receipt=json.loads((d/'unexamined.json').read_text())
    assert all(np.array_equal(q[k],true_receipt[k]) for k in ('local','world','view','projection'))
    assert [f['id'] for f in true_receipt['frames']]==['old','A','B','restore']
    queues=[f['queue'] for f in true_receipt['frames']];assert queues.count(queues[0])==4
    assert all(len(set(f['queue']))>4 and f['calls']==len(f['queue']) for f in true_receipt['frames'])
    for f in true_receipt['frames']:
        arm=f['id']; rawpn=(d/(arm+'.png')).read_bytes()
        png0=base64.b64decode(f['png'].partition(',')[2],validate=True)
        assert rawpn==png0 and sha(png0)==q['hashes'][arm]['png']
        a=np.asarray(Image.open(io.BytesIO(rawpn)).convert('RGBA'))
        assert a.shape==(h,w,4) and sha(a.tobytes())==q['hashes'][arm]['image']
        assert f['calls']==q['hashes'][arm]['calls'] and f['tris']==q['hashes'][arm]['tris']
        assert sha(json.dumps(f['queue'],separators=(',',':')).encode())==q['hashes'][arm]['queue']
        arrays[arm]=a
    O,A,B,R=(arrays[k] for k in ('old','A','B','restore')); rgb=np.s_[:,:,:3]
    assert np.array_equal(O,R) and all(np.array_equal(O[:,:,3],a[:,:,3]) for a in (A,B))
    assert (d/'old.png').read_bytes()==(d/'restore.png').read_bytes()
    support=np.any(A[rgb]!=B[rgb],axis=2);a=(A[rgb]==[255,0,255]).all(2); b=(B[rgb]==[0,255,0]).all(2); pure=a&b
    spills={f'{k}VsOldOutsideClosed':int((np.any(X[rgb]!=O[rgb],2)&~region).sum()) for k,X in [('A',A),('B',B),('restored',R)]}
    assert pure.sum()==pred['pure'] and (support&~pure).sum()==pred['mixed'] and max(spills.values())==0
    assert not (support&~region).any()
    vdelta=[x for x in np.unique((A[rgb].astype(int)-B[rgb])[support],axis=0).tolist()]
    # No separately captured actual GL per-sample fwidth; symmetric unit-pixel derivatives are a descriptive centre forecast only.
    xm=np.linalg.inv(vp);E=np.linalg.inv(v)[:3,3]; s0=model[0,:3]; n=N[0]; unit=np.array([-n[2],0.,n[0]]);unit/=np.linalg.norm(unit)
    y,x=np.where(pure); xy=np.vstack((x,y)).T+.5
    def pixel_uv(xy):
        c=np.column_stack((xy*[2/w,-2/h]+[-1,1],np.ones(len(xy)),np.ones(len(xy))))
        world=(xm@c.T).T; dd=world[:,:3]/world[:,3,None]-E
        g=E+dd*(((s0-E)@n)/(dd@n))[:,None]
        return np.column_stack(((g-s0)@unit,g[:,1]-s0[1]))
    centre=pixel_uv(xy); dx=np.abs(pixel_uv(xy+[.5,0])-pixel_uv(xy-[.5,0])); dz=np.abs(pixel_uv(xy+[0,.5])-pixel_uv(xy-[0,.5]))
    g=(centre/[2.62,3.08]).T; wx=np.maximum(.001, (dx+dz)/[2.62,3.08]).T
    def integral(u,a,b):
        return np.floor(u)*(b-a)+np.clip(np.mod(u,1.)-a,0.,b-a)
    def band(u,z,a,b):return (integral(u+z/2,a,b)-integral(u-z/2,a,b))/z
    window=np.zeros(len(centre),bool)
    for a,b,c,d in [(.17,.79,.23,.82),(.145,.815,.19,.24),(.135,.84,.81,.86),(.465,.495,.25,.80)]:
        window|=band(g[0],wx[0],a,b)*band(g[1],wx[1],c,d)>1.e-10
    eligible=~window
    return {'actualSimulationS':q['pos']['time'],'fixedRateStep':round(q['pos']['time']*90),
        'viewportSamples':[w,h,4],'closedGeometryPixels':int(region.sum()),'pureActualOpposedEndpoint':int(pure.sum()),
        'nonemptyNotPureActualOpposedEndpoint':int((support&~pure).sum()),'markerOutsideExactClosedGeometry':int((support&~region).sum()),**spills,
        'markerSignedDeltaWords':vdelta,'rawPngAndRasterHashesConfirmed':True,'expectedNativeOwnerArraySet':{'first':12006,'count':9,'positionSHA256':sha(P.tobytes()),'uvSHA256':sha(UV.tobytes())},
        'queueExactAllArms':True,'counts':[q['hashes']['old']['calls'],q['hashes']['old']['tris']],
        'alphaExactAllArms':True,'restoredRGBAAndEncodedPNGExact':True,'diagnosticApproxOldOpeningFreePureWallCentres':int(eligible.sum()),
        'diagnosticApproxOldOpeningFreePureWallCentresBelow0p65M':int((eligible&(centre[:,1]<.65)).sum()),
        'diagnosticApproxOldOpeningFreePureWallCentresByAxialQuartile':np.histogram(centre[eligible,0],bins=np.linspace(0.,float(UV.max(axis=0)[0]),5))[0].tolist()}
rows=[json.loads((raw/str(i)/'record.json').read_text()) for i in range(2)]
dist=math.hypot(rows[1]['pos']['x']-rows[0]['pos']['x'],rows[1]['pos']['z']-rows[0]['pos']['z'])
assert dist>=55 and meta['passed'] and meta['errors']==[]
assert .18<=rows[0]['pos']['time']<=.36 and 1.40<=rows[1]['pos']['time']<=1.60
O={'result':'old-only PASS (scope eligibility, no finish or game change certified)','producerReceiptSHA256':sha(cert.read_bytes()),
'artifactPositionAndCameraSourceIsActualCapturedCurrentRegisteredOwner':True,
'ordinaryRealFlightHorizontalTravelM':dist,'captureIsOriginalMatchedReplayNotSeparatePreObserverCompositorRead':True,
'nativeRoleLambda':'Exact A coordinates [255,0,255] plus B complementary [0,255,0] for pure; mixed neither promoted nor counted for pass.',
'independentClosedUnionMethod':'Exact three already-shipped Float32 local POSITION primitives, literal recorded current world matrix, full homogeneous ordinary P/V, four sequential clips against every closed native square. No bubble/AA allowance; unrounded source geometry.',
'limitations':'One known Chromium/r187 device; opening-free counts are only a perspective-centre/analytic-band forecast, not actual material-specific native evidence. Queues are renderBufferDirect calls, not independent full GL telemetry.',
'rows':[frame(q,p,i) for i,(q,p) in enumerate(zip(meta['frames'],rows))]}
print(json.dumps(O,indent=2,sort_keys=True))
