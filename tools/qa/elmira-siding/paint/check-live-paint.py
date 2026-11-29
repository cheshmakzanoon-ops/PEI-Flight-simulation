#!/usr/bin/env python3
"""Independent, no-padding replay of the frozen detached Elmira siding receipt."""
import numpy as np, math, hashlib, base64, json, sys, io
from pathlib import Path
from PIL import Image
R,D=map(Path,sys.argv[1:3])
sha=lambda b:hashlib.sha256(b).hexdigest()
B=(R/'src/render/elmira-station/elmira.generated.ts').read_bytes()
assert sha(B)=='326a41a839c27b92d07508053e6d80cbada71de0a3d6068530c2056ac3bf2d5c'
P=json.loads(B.decode().split('export const ELMIRA_PACKET=')[1].split(' as const;')[0])
p=np.frombuffer(base64.b64decode(P['body']['position']),'<f4').reshape(-1,3)[:9].astype(float)
n=np.frombuffer(base64.b64decode(P['body']['normal']),'<f4').reshape(-1,3)[0].astype(float)
M=np.eye(4);M[:3,3]=[88941.43916029067,0,8612.871930334744]
G=p+M[:3,3]
W,H=1080,640
record=D/'receipt.json'; qc=json.loads(record.read_text())
assert qc['errors']==[] and len(qc['frames'])==2
assert sha(p.astype('<f4').tobytes())=='13337acf02f142271687cb81957e6be240a62fc0dfe9140ec094eb001f3efd39'
row=[]
mat=lambda a:np.array(a,float).reshape(4,4).T
def plclip(q,x,k,s):
    vals=(q[:,k]-x)*s
    z=[]
    for i in range(len(q)):
        j=(i+1)%len(q);u,v=vals[i],vals[j]
        if u>=0: z.append(q[i])
        if (u<0<v) or (v<0<u): z.append(q[i]+(q[j]-q[i])*(u/(u-v)))
    return np.array(z)
def cl_union(proj):
    match=np.zeros((H,W),bool)
    for t in proj.reshape(3,3,2):
        for x in range(max(0,math.ceil(t[:,0].min()-1)),min(W,math.floor(t[:,0].max())+1)):
            for y in range(max(0,math.ceil(t[:,1].min()-1)),min(H,math.floor(t[:,1].max())+1)):
                q=t
                for a,b,c in ((x,0,1),(x+1.,0,-1),(y,1,1),(y+1.,1,-1)):
                    q=plclip(q,a,b,c)
                    if len(q)==0:break
                if len(q):match[y,x]=True
    return match
seq=['old','A','B','paint','off','paintA','paintB','restore']
cmp=lambda O,C:abs(C[:,:,:3].astype(np.int16)-O[:,:,:3])
for k,expect in enumerate(qc['frames']):
    dd=D/str(k);j=json.loads((dd/'record.json').read_text());e=json.loads((dd/'unexamined.json').read_text())
    assert list(x['id'] for x in e['frames'])==seq
    assert j['neutral'] and j['trust'] and j['pos']['status']=='flying'
    assert all(e.get(z)==j.get(z) for z in ('view','projection','world','local','pos','source','neutral','trust'))
    assert j['source']=={'tile':'q1331','ordinal':195,'first':12006,'count':9,'samples':4,'viewport':[W,H]}
    assert ([.18,1.40][k]<=j['pos']['time']<=[.36,1.60][k])
    assert np.array_equal(mat(j['world']),M) and np.array_equal(j['local'],p)
    a={}
    for f in e['frames']:
        arm=f['id']; b=(dd/(arm+'.png')).read_bytes()
        assert b==base64.b64decode(f['png'].split(',',1)[1],validate=True)
        a[arm]=np.asarray(Image.open(io.BytesIO(b)).convert('RGBA'))
        h=j['hashes'][arm]
        assert h['png']==sha(b) and h['image']==sha(a[arm].data)
        assert h['queue']==sha(json.dumps(f['queue'],separators=(',',':')).encode())
        assert h['calls']==f['calls']==len(e['frames'][0]['queue']) and h['tris']==f['tris']
        assert all(f[c]==e['frames'][0][c] for c in ('queue','calls','tris'))
    V=mat(j['view']); VP=mat(j['projection'])@V
    g=(VP@np.column_stack((G,np.ones(9))).T).T
    assert np.all(g[:,3]>0.) and np.all(np.abs(g[:,:3])<g[:,3:])
    screen=((g[:,:2]/g[:,3,None])*[.5,-.5]+.5)*[W,H]
    C=cl_union(screen)
    old,cyan,green,new,off,pa,pb,re=(a[z] for z in seq)
    def pair(a,b):return ((a[:,:,:3]==[255,0,255]).all(2)&(b[:,:,:3]==[0,255,0]).all(2),np.any(a[:,:,:3]!=b[:,:,:3],axis=2))
    pure,anyrole=pair(cyan,green); paint,broad=pair(pa,pb)
    assert pure.sum()==j['pure']
    Dd=cmp(old,new).max(2)
    D1=Dd>0;D2=Dd>2
    assert np.all((Dd==0)|C)
    assert not any((broad&~x).any() for x in (C,anyrole))
    assert np.array_equal(old,re) and np.array_equal(old,off) and all(np.array_equal(old[:,:,3],q[:,:,3]) for q in a.values())
    protected=pure&~broad
    dvals={'time':j['pos']['time'],'frameRoleHashesExact':True,'draws':e['frames'][0]['calls'],'triangles':e['frames'][0]['tris'],
      'actualClosedGeometry':int(C.sum()),'trackRolePure':int(pure.sum()),'trackRoleMixed':int((anyrole&~pure).sum()),
      'paintSpecificPure':int(paint.sum()),'paintSpecificAny':int(broad.sum()),'paintSpecificMixed':int((broad&~paint).sum()),
      'rgbaStockOffRestoreExact':True,'alphaAllExact':True,'paintNetChanged':int(D1.sum()),'paintStrongInPure':int((D2&paint).sum()),
      'RGBExteriorExactUnpadded':{z:int((cmp(old,a[z]).max(2)[~C]>0).sum()) for z in seq},
      'nativePaintDarkCandidateSpeckleMetricIsNotArt':True,
      'fullTrackOnUnchangedProtected':int(protected.sum()),'maxInFullyProtected':int(Dd[protected].max()),
      'RGBExteriorActualPaintAny':int(D1[~broad].sum()),'threshold':[160,250][k]}
    # Camera-ray heights at ordinary pixel centres, not native fragment/per-sample evidence.
    e0=np.linalg.inv(V)[:3,3];adj=np.linalg.inv(VP);w0=G[0]
    def ray_heights(y,x):
        point=np.array([2*(x+.5)/W-1,1-2*(y+.5)/H,np.ones(len(x)),np.ones(len(x))])
        q=(adj@point).T;dp=q[:,:3]/q[:,3,None]-e0
        hp=e0+dp*((w0-e0)@n/(dp@n))[:,None]
        return hp[:,1]-w0[1]
    for name,mask in (('trackPure',pure),('paintPure',paint),('anyChanged',D1),('strongPaintPure',D2&paint)):
        y,x=np.where(mask); v=ray_heights(y,x)
        dvals[name+'CentresByApproxUVHeight']={'below065':int((v<.65).sum()),'baseAndBeltVBelow094':int((v<.94).sum()),'V0p73to0p94':int(((v>=.73)&(v<.94)).sum()),'anchorMidEaveAbove2p75':int((v>2.75).sum())}
    y,x=np.where(D2&paint)
    if len(x):
        linear=np.asarray([.2126,.7152,.0722]); unsignedDelta=new[y,x,:3].astype(float)-old[y,x,:3].astype(float)
        dvals['unlinearizedSrgbDeltaMedian']=(np.median(unsignedDelta,axis=0)).tolist()
        dvals['unlinearizedOutputLumaDeltaMedian']=float(np.median(unsignedDelta@linear))
        dvals['maxRGBDiffCode']=int(Dd.max())
    epaint=q=expect['paint'];assert dvals['paintStrongInPure']==q['strongOwned'] and dvals['paintSpecificPure']==q['nativeEligiblePure'] and dvals['paintSpecificAny']==q['nativeEligibleAny']
    assert dvals['paintNetChanged']==q['changed'] and dvals['RGBExteriorActualPaintAny']==q['changedOutsidePaint'] and dvals['fullTrackOnUnchangedProtected']==q['fullTrackWithoutPaint']
    S=sha((dd/'record.json').read_bytes());dvals['metadataSHA256']=S
    dvals['sameLockedNumericDisposition']=bool((dvals['paintStrongInPure']>=dvals['threshold']) and dvals['fullTrackOnUnchangedProtected']>=40 and max(dvals['RGBExteriorExactUnpadded'].values())==0 and dvals['RGBExteriorActualPaintAny']==0)
    assert dvals['sameLockedNumericDisposition']==expect['pass']
    row.append(dvals)
assert qc['passed']==all(x['sameLockedNumericDisposition'] for x in row)
print(json.dumps({'onlyDetached':True,'noNewNative':True,'qualitativeReviewSeparate':True,'receiptSHA256':sha(record.read_bytes()),
'currentRegisteredThreeSourceFaces':sha(p.astype('<f4').tobytes()),'closedProjectionAndNativeSignedEndpoints':True,'scorerNativeGuardPassed':qc['passed'],'frames':row},indent=2,sort_keys=True))
