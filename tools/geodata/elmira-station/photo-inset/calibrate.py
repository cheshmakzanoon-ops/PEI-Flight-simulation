"""Detached photo-only calibration profiles, not a retexture or 3D asset. Exact preannotated topology, no eye/role retune."""
from __future__ import annotations
import base64,hashlib,itertools,json,math,sys
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares, brentq
from scipy.spatial.transform import Rotation
from PIL import Image
sha=lambda b:hashlib.sha256(b).hexdigest()
H,T,F=map(Path,sys.argv[1:4]);d=(F/'manual-landmarks.json').read_bytes()
assert sha((F/'OBSERVATIONS.sha256').read_bytes())=='ae6ffd4540dac46fa4c8a22d726f001485e4e7304cc3af6017febaaef404a162'
for l in (F/'OBSERVATIONS.sha256').read_text().splitlines():
 a,b=l.split('  ');assert sha((F/b).read_bytes())==a
manual=json.loads(d)
def must(p, expected):
    b=(H/p).read_bytes()
    if sha(b)!=expected:raise ValueError(p)
    return b
raw=must('src/render/elmira-station/elmira.generated.ts','326a41a839c27b92d07508053e6d80cbada71de0a3d6068530c2056ac3bf2d5c').decode()
s=json.loads(raw[raw.index('={')+1:raw.rindex(' as const')])
g=json.loads(must('tools/art/elmira-station-study/roof/fit.json','e54429bb53fdb0f7b87800a613f0d25c77032f023cf6abedd0619ace66e8fad9'))
pos=np.frombuffer(base64.b64decode(s['upper']['position']),dtype='<f4').astype(float).reshape(-1,3)[:108]
pfit=g['main']
M=np.array([g['world']['worldXZPerU'],g['world']['worldXZPerV']]).T
iM=np.linalg.inv(M)
def q3(q):
    x,z=M@q
    y=min(p[0]+p[1]*q[0]+p[2]*q[1] for p in pfit.values())-g['yOrigin']
    a=np.array([x,y,z]);d=np.linalg.norm(pos-a,axis=1);i=int(d.argmin())
    assert d[i]<.000005
    return pos[i]
def intersection(a,b,c):
    b=np.array(b)-a;c=np.array(c)-a
    return np.linalg.solve(np.array([b[1:],c[1:]]),np.array([-b[0],-c[0]]))
controls={k:q3(np.array(o)) for k,o in zip(['trackWest','trackEast','backEast','backWest'],g['ringUV'])}
controls.update({k:q3(intersection(np.array(pfit['track']),pfit['back'],pfit[v]))for k,v in [('ridgeEast','eastHip'),('ridgeWest','westHip')]})
def project_world(p,eye,rotation,f,c,k):
    v=(p-eye)@rotation.T
    with np.errstate(divide='ignore',invalid='ignore'):
        t=f*v[:,:2]/v[:,2,None]
    t=t*(1.+k*np.sum((t/250.)**2,axis=1,keepdims=True))
    return t+c,v[:,2]
def eyes(u,y,v):
    x,z=M@[u,v];return np.array([x,y,z])
def parse(a):
    return eyes(*a[:3]),Rotation.from_rotvec(a[3:6]).as_matrix(),math.exp(a[6])
def initial(sign,f):
    p=eyes(26*sign,-1.5,25)
    k=eyes(0,0.,0)-p;k/=np.linalg.norm(k)
    r=np.cross(k,[0,1,0]);r/=np.linalg.norm(r)
    v=np.cross(k,r)
    return np.r_[26*sign,-1.5,25,Rotation.from_matrix(np.stack((r,v,k))).as_rotvec(),math.log(f)]
def exact_outline_u(V):
    poly=g['ringUV'];u=[]
    for (x,y),(z,w) in zip(poly,poly[1:]+poly[:1]):
        if w==y:
            if y==V:u.extend((x,z))
        elif min(w,y)<=V<=max(w,y):u.append(x+(z-x)*((V-y)/(w-y)))
    assert u
    return min(u),max(u)

def one_wall(c,m,off):
    a,pp,rad=c['a'],c['principal'],c['radial'];E,R,f=parse(a);U,V=(iM@E[[0,2]])
    v0=float(g['ringUV'][0][1])-off
    vv=[]
    for y,xlo,xhi in m['wallHorizontalCorridor']:
        p=np.column_stack((np.linspace(xlo,xhi,9),np.full(9,y)))-pp
        q=p.copy()
        for _ in range(20):q=p/(1+rad*np.sum((q/250)**2,axis=1,keepdims=True))
        ray=np.column_stack((q/f,np.ones(len(q))))@R
        u,v=iM@ray[:,[0,2]].T
        t=(v0-V)/v
        if np.any(t<=0):return None
        uu=U+u*t;vv.append([float(min(uu)),float(max(uu))])
    q=[max(z[0]for z in vv),min(z[1]for z in vv)]
    ll,rr=exact_outline_u(v0)
    if m['eyeUFlag']<0:rr=0.
    else:ll=0.
    q=[max(q[0],ll),min(q[1],rr)]
    return q if q[0]<q[1] else None

def forward_agreement(m,cam,off):
    # A purely analytic indistinguishable line location. No section, material, wall height or built geometry.
    q=one_wall(cam,m,off)
    if q is None:return None
    E,R,f=parse(cam['a']);pp,rad=cam['principal'],cam['radial']
    u=(q[0]+q[1])*.5;v=float(g['ringUV'][0][1])-off
    projected=[]
    for yp,xlo,xhi in m['wallHorizontalCorridor']:
        def at(h):return project_world(np.array([eyes(u,h,v)]),E,R,f,pp,rad)[0][0]
        y=brentq(lambda Y:at(Y)[1]-yp,-30.,10.,xtol=1e-11)
        pos=at(y)
        assert xlo<=pos[0]<=xhi and abs(pos[1]-yp)<1e-8
        projected.append({'registeredImageRow':yp,'predictedColPxForAnUnobservedVerticalLine':float(pos[0]),
                          'doesNotFixWallFootY':y+40})
    return {'admissibleUAtThisFixedView':q,'forwardProjectedTwoCorridors':projected}

def wall_eval(cameras,m):
    # Two different observed returns, no shared homologous physical point. Uniform retreat is unqualified.
    results={str(k):{'possibleFitsPencil':0,'possibleFitsIfUniformInset':0,'UUnion':None}
       for k in [0,.25,.5,.75,1.,1.25,1.50,1.75,2.,2.25,2.50]}
    near=g['ringUV'][1 if m['eyeUFlag']==1 else 0]
    for cam in cameras:
        for key,tgt in results.items():
            off=float(key);q=one_wall(cam,m,off)
            if q is not None:
                tgt['possibleFitsPencil']+=1
                v=tgt['UUnion'];tgt['UUnion']=[min(v[0],q[0]),max(v[1],q[1])]if v else q
                if q[0]<=near[0]-m['eyeUFlag']*off<=q[1]:tgt['possibleFitsIfUniformInset']+=1
    return results

def ambiguity_witness(cameras,m):
    fixed=[c for c in cameras if all(one_wall(c,m,d) is not None for d in (0,1.5))]
    if not fixed:return None
    # Deterministic preference for least camera-model departure; no choice from target offsets.
    c=min(fixed,key=lambda c:(sum(abs(p-q)for p,q in zip(c['principal'],[250,166.5])),abs(c['radial']),c['roofControlRmsPx']))
    return {'sameEyePrincipalRadialFocalRotationForBothHypotheses':{k:c[k]for k in ('eyeBasisU_Y_V','principal','radial','focalPx','roofControlRmsPx','heldMainRidgePx')},
            'sameCurveCounterexamples':{str(d):forward_agreement(m,c,d)for d in (0,1.5)}}
def limits(v):
    return [float(min(v)),float(max(v))] if len(v) else None
def profile(which, m):
    jpg=T/m['file'];assert sha(jpg.read_bytes())==m['sha256']
    with Image.open(jpg)as im:
        assert im.size==(500,333) and not im.getexif()
    keys=list(m['points'])
    boxes=np.array([m['points'][k][0]for k in keys],float)
    X=np.array([controls[q]for q in keys]);v=np.column_stack((np.ones(4),X))
    boxmid=(boxes[:,:2]+boxes[:,2:])*.5
    half=(boxes[:,2:]-boxes[:,:2])*.5
    assert np.linalg.matrix_rank(v)==4
    # DLT coefficient rank independent of metric model assumptions; projective scale adds one nullspace dimension.
    hw=np.column_stack((X,np.ones(4)))
    dlt=np.vstack([np.r_[row,np.zeros(4),-p[0]*row]for row,p in zip(hw,boxmid)]
               +[np.r_[np.zeros(4),row,-p[1]*row]for row,p in zip(hw,boxmid)])
    near,far=controls['ridge'+('East' if which=='E' else 'West')],controls['ridge'+('West' if which=='E' else 'East')]
    anchors=near+np.linspace(.025,.94,351)[:,None]*(far-near)
    hb=np.array(m['heldRidgeDirection'][0],float); hmid=(hb[:2]+hb[2:])*.5
    s=m['eyeUFlag']; ux=[10.25,150]if s>0 else [-150,-10.25]
    lows=[ux[0],-5.7,5.6,-3.16,-3.16,-3.16,math.log(180.)]
    highs=[ux[1],3.7,150.,3.16,3.16,3.16,math.log(1400.)]
    cams=[]
    for c0,c1,k in itertools.product([-25.,0.,25.],[-25.,0.,25.],[-.028,0.,.028]):
        c=np.array([250+c0,166.5+c1])
        def cost(a):
            eye,R,f=parse(a);j,z=project_world(X,eye,R,f,c,k)
            if not np.all(z>1.):
                return np.r_[(j-boxmid).ravel()/half.ravel(),np.maximum(0,1-z)*1000]
            return np.r_[(j-boxmid).ravel()/half.ravel(),[0]*4]
        res=[least_squares(cost,initial(s,f),bounds=(lows,highs),ftol=2e-10,xtol=2e-10,gtol=2e-10,max_nfev=725) for f in [260,520,850]]
        a=min(res,key=lambda a:float(a.cost))
        eye,R,f=parse(a.x);j,z=project_world(X,eye,R,f,c,k);pixels=j-boxmid
        fit=np.all(np.abs(pixels)<=half)&np.all(z>1.)
        hxy,dep=project_world(anchors,eye,R,f,c,k)
        # Only a directional, independently annotated visible line; no fabricated exact roof range.
        held_distance = float(np.min(np.linalg.norm(hxy-hmid,axis=1)))
        ep=lambda vec:list(map(float,vec))
        cams.append({'a':ep(a.x),'principal':ep(c),'radial':k,'eyeBasisU_Y_V':ep(a.x[:3]),
                     'focalPx':f,'roofControlsNormalisedLInfinity':float(np.max(np.abs(pixels)/half)),
                     'roofControlRmsPx':float(np.sqrt(np.mean(np.sum(pixels*pixels,axis=1)))),
                     'annotationPerControlErrorsPx':{z:ep(e)for z,e in zip(keys,pixels)},
                     'rootRmsDegreesOfFreedom7':int(np.linalg.matrix_rank(a.jac[:8],1e-8)),
                     'heldMainRidgePx':held_distance,'fourRoofControlsInBoxes':bool(fit),
                     'heldMainLineInIndependentReserve':held_distance<=6.,'acceptedBoth':bool(fit and held_distance<=6.)})
    accepted=[c for c in cams if c['acceptedBoth']]
    center=next(a for a in cams if a['radial']==0 and a['principal']==[250,166.5])
    return {'photoSHA256':m['sha256'],'rankOfUncalibratedLinearCameraFromFourPoints':int(np.linalg.matrix_rank(dlt)),
            'projectiveDofAfterRemovingScale':int(11-np.linalg.matrix_rank(dlt)),
            'fitProfiles':len(cams),'withinAllFourRoofBoxes':sum(c['fourRoofControlsInBoxes']for c in cams),
            'plusHeldRidgeLine':len(accepted),'acceptedFocalPx':limits([c['focalPx']for c in accepted]),
            'acceptedEyeU':limits([c['eyeBasisU_Y_V'][0]for c in accepted]),
            'acceptedEyeY':limits([c['eyeBasisU_Y_V'][1]+40 for c in accepted]),
            'acceptedEyeV':limits([c['eyeBasisU_Y_V'][2]for c in accepted]),
            'nominalCenterNoLensProfile':{k:v for k,v in center.items()if k!='a'},
            'bestNormalizedControlRmsWithEvenUnqualifiedHeldLine':min((c['roofControlRmsPx']for c in cams),default=None),
            'pairedDifferentNearWallPencil':wall_eval(accepted,m),'sameFrozenCameraFitsZeroAndOnePointFive':ambiguity_witness(accepted,m),'profiles':[{k:v for k,v in c.items()if k!='a'}for c in cams]}

if __name__=='__main__':
    fs={k:profile(k,m) for k,m in manual['roofPoseControls'].items()}
    sweep=sorted(float(k)for k,v in fs['E']['pairedDifferentNearWallPencil'].items()
            if v['possibleFitsPencil'] and fs['W']['pairedDifferentNearWallPencil'][k]['possibleFitsPencil'])
    cond=sorted(float(k)for k,v in fs['E']['pairedDifferentNearWallPencil'].items()
            if v['possibleFitsIfUniformInset'] and fs['W']['pairedDifferentNearWallPencil'][k]['possibleFitsIfUniformInset'])
    doc={'scope':'Bounded 2004 distinct view calibration stress only; no manufactured correspondences or body/geometry, pixel draw or current building certification.',
         'sealedExact108RoofPositionSHA256':sha(np.float32(pos).astype('<f4').tobytes()),
         'projectedRoofCoordinatesLocal3D':{k:v.tolist()for k,v in controls.items()},
         'uncalibratedMissingDofsEachView':3,'photoProfiles':fs,
         'twoDifferentWallCornersNecessaryModel':'Under straight track-parallel layer, lower wall has common v plus two different unknown U endpoints. Vertical line projection permits only one horizontal equation per view for that camera. Endpoint-only system has rank <=2 in >=3 variables, exact received wall return unknown.',
         'fromLockedStressFittingPossibleWallRetreatProbesNoEndTieM':sweep,
         'sameIfAssumingUniformThreeSideWallRetreatUnqualifiedM':cond,
         'result':'HOLD no independently repeated unobscured wall-skin corner or height-identified common belt. A fully sufficient two-view metric control cannot be claimed. Do not inset old lower geometry from these images alone.',
         'conditions':['Principal point, focal and single radial grids are diagnostic only, not sufficient to bound all lenses or source changes.',
          'Inherited roof outline identifies modeled eave controls; it is not an independently surveyed wall and many historical exact eave seams/fascia shapes are unknown.',
          'We scored top-of-fascia silhouette, roof plane junctions, and held ridge directions against the measured 2020 training model, not exact historic construction as built.',
          'This analysis never emits an art shape, wall offsets for production, a texture, crop image, shader, support model, navigation, present condition or physical aircraft data.']}
    print(json.dumps(doc,sort_keys=True,indent=2,allow_nan=False))
