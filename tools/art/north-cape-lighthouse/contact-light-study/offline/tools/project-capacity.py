#!/usr/bin/env python3
"""Same frozen real old poses; analytic CPU footprint, not a pixel A/B."""
from hashlib import sha256
from pathlib import Path
import gzip,json,sys
import numpy as np

root=Path(__file__).resolve().parents[1]
archive=Path(sys.argv[1])/'phases.json'
receipt=archive.read_bytes()
assert sha256(receipt).hexdigest()=='20b26a9a720a9d66d6f1a9b7106610a3b9ddc79fb14466d4452c9d75d03dbaec'
poses=json.loads(receipt)
model=json.loads((root/'inputs/geometry-screen.json').read_bytes())
r=json.loads((root/'report/field.json').read_bytes())
packed=gzip.decompress((root/'asset/north-cape-direct-coverage.u8.gz').read_bytes())
assert sha256(packed).hexdigest()==r['rawSHA256']
A=np.array(model['anchorXZ']); plane=np.array(r['face20151PlaneSlopeBias'])
rgb=np.frombuffer(packed,np.uint8).reshape(302,450)/255.
shape=np.array([22.5,15.1])
D=np.array([450.,302.]); B=np.array([17.5,10.1])
W,H=1080,700
xx,yy=np.meshgrid(np.arange(W),np.arange(H))
mat=lambda m:np.asarray(m).reshape(4,4,order='F')
def smooth(a,b,x):
    q=np.clip((x-a)/(b-a),0,1)
    return q*q*(3.-2.*q)

def bilinear(p):
    p=(p+5.)/shape
    useful=np.all((p>0)&(p<1),axis=-1)
    t=np.where(useful[:,:,None],p,0.)*D-.5
    lo=np.floor(t).astype(np.int32)
    bx,bz=np.clip(lo,[0,0],[449,301]).transpose(2,0,1)
    ax,az=np.clip(lo+1,[0,0],[449,301]).transpose(2,0,1)
    u,v=(t-lo).transpose(2,0,1)
    return useful*((1-v)*((1-u)*rgb[bz,bx]+u*rgb[bz,ax])+v*((1-u)*rgb[az,bx]+u*rgb[az,ax]))

def project(row):
    assert row['viewport']==[W,H,1] and row['coverage']==4 and row['score']['actualExact']
    inv=np.linalg.inv(mat(row['prj'])@mat(row['view']))
    eye=np.array(row['camera']); o=np.array([eye[0]-A[0],eye[1],eye[2]-A[1]])
    n=np.array([-plane[0],1.,-plane[1]])
    q=-float(o@n-plane[-1])
    def hits(x,y):
        frame=np.stack([(x+.5)*2/W-1,1-(y+.5)*2/H,np.zeros_like(x),np.ones_like(x)],axis=-1)@inv.T
        frame=frame[:,:,:3]/frame[:,:,3:]
        ray=frame-eye
        d=ray@n
        t=np.divide(q,d,out=np.full_like(d,-1.),where=np.abs(d)>1e-12)
        solution=eye+t[:,:,None]*ray
        local=solution[:,:,[0,2]]-A
        return local,solution,t
    p,w,t=hits(xx,yy)
    # Analytic plane derivatives across the adjacent 2x2 pixel pair.
    # This is not a promise of exact shader interpolation or true MSAA geometry.
    X1=hits(xx-xx%2+1,yy)[0];X0=hits(xx-xx%2,yy)[0]
    Y1=hits(xx,yy-yy%2+1)[0];Y0=hits(xx,yy-yy%2)[0]
    dx,dy=X1-X0,Y1-Y0
    d=np.linalg.norm(w-eye,axis=-1)
    footprint=np.maximum(np.linalg.norm(dx,axis=-1),np.linalg.norm(dy,axis=-1))
    edge=np.minimum(p+5.,B-p)
    active=(t>0)&np.all(edge>0,axis=-1)&(d<625.)&(footprint<4.65)
    x,y=dx*.28867513459481287,dy*.28867513459481287
    reach=np.abs(x)+np.abs(y)+.06
    border=np.prod(smooth(0.,reach,edge),axis=-1)
    taps=[bilinear(p+s*x+a*y) for s,a in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    o=active*.25*sum(taps)*border*(1-smooth(2.65,4.65,footprint))*(1-smooth(405.,625.,d))
    lit=.31*(np.dot(n/np.linalg.norm(n),np.array(model['unscaledSunTowardLight'])/np.linalg.norm(model['unscaledSunTowardLight'])))
    lost=lit/(.90+lit)*o
    Y,X=np.where(o>0)
    return {'travelMetres':row['d'],'inFieldBeforeOccluders':int(active.sum()),
     'potentialGroundCentresWithNonzeroBlock':int((o>0).sum()),'potentialQuarterBlocked':int((o>=.25).sum()),
     'potentialHalfBlocked':int((o>=.5).sum()),'potentialNearFullBlock':int((o>=.9).sum()),
     'sumModelledBlockedFractionOverPixelCentres':float(o.sum()),
     'fractionOfUnlitAmbientAndSimulatedSunTotalRemovedAtLargest':float(lost.max()),
     'screenCentreBoundsInclusive':None if not len(X) else [int(X.min()),int(Y.min()),int(X.max()),int(Y.max())],
     'groundFootprint_m_min_max':None if not len(X) else [float(footprint[o>0].min()),float(footprint[o>0].max())],
     'sunTermNormalized':lit,'priorNativeBodyRGBStrongNotThisCandidate':row['score']['strong']}
out={'scope':'Model projected onto historical native matrices; before real occlusion and screen coverage. No RGB change or native shadow measured.',
     'oldNativeReceiptSHA256':sha256(receipt).hexdigest(),'views':{k:project(v) for k,v in poses.items()}}
(root/'report/capacity.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))
