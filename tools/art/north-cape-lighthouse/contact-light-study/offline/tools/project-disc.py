#!/usr/bin/env python3
"""Generate the detached directional block fraction from original typed art."""
from hashlib import sha256
from pathlib import Path
from math import cos, sin, tan, sqrt, pi
import gzip
import json
import sys
import numpy as np
from scipy.ndimage import distance_transform_edt

def hash_bytes(b): return sha256(b).hexdigest()
def read(path, digest):
    b=path.read_bytes()
    if hash_bytes(b)!=digest: raise ValueError('unrecognized '+str(path))
    return b

R=Path(__file__).resolve().parents[1]
assert len(sys.argv)==2
I=R/'inputs'
G=json.loads(read(I/'geometry-screen.json','6e39ab20d58ebb77b9376b2517b5bc7d483f4a6a7b8506260e897f332883f42a'))
prior=read(I/'optional-local-shadow-sdf.u8.gz','6c93f4f66f1361b1756bf3bd4aa8cf99b3c6a0c0b681b83011a7f5e98376cd32')
assert hash_bytes(gzip.decompress(prior))=='4d6c17a9da5d06ab21da64f29ff3b02518077d1432623c808b76b8c739617e8a'
P=np.frombuffer(read(Path(sys.argv[1]),G['towerPositionSHA256']),dtype='<f4').astype(np.float64).reshape(-1,3,3)
assert len(P)==3910 and G['receivers'][0]['id']==20151 and len(G['receivers'])==1
P[:,:,1]+=G['oldSeatY']
T=np.array(G['receivers'][0]['vertices'],dtype=np.float64)
plane=np.linalg.solve(np.c_[T[:,0],T[:,2],np.ones(3)],T[:,1])
normal=np.array([-plane[0],1.,-plane[1]])
normal/=np.linalg.norm(normal)
center=np.array(G['unscaledSunTowardLight'])
center/=np.linalg.norm(center)
a=np.cross(center,[0,1.,0]); a/=np.linalg.norm(a)
b=np.cross(center,a)
angle=.265*pi/180
dirs=[center.copy()]
for radius,offset in [(sqrt(4/13),0),(sqrt(10/13),pi/6)]:
    for k in range(6):
        theta=offset+k*pi/3
        v=center+tan(angle)*radius*(cos(theta)*a+sin(theta)*b)
        dirs.append(v/np.linalg.norm(v))
X0,Z0,nx,nz,dx,N=-5.,-5.,450,302,.05,4
right,bottom=X0+nx*dx,Z0+nz*dx
grid=np.array([[X0,Z0],[right,Z0],[right,bottom],[X0,bottom]])
edge_pairs=[(x[[0,2]],y[[0,2]]) for x,y in zip(T,np.roll(T,-1,axis=0))]

def edgeline(p,x,y):
    v=y-x
    return (v[0]*(p[...,1]-x[1])-v[1]*(p[...,0]-x[0]))/np.linalg.norm(v)
orientation=np.sign(edgeline(T[2,[0,2]],*edge_pairs[0]))
margins=[float(np.min(orientation*edgeline(grid,x,y))) for x,y in edge_pairs]
assert min(margins)>.15

def clip_above(poly):
    heights=(poly-T[0])@normal
    out=[]
    last=poly[-1]; l=heights[-1]
    for current,h in zip(poly,heights):
        if (l<0)!=(h<0): out.append(last+(current-last)*l/(l-h))
        if h>=0: out.append(current)
        last,l=current,h
    return np.array(out)
front=[A for q in P if len(A:=clip_above(q))>=3]
x=X0+(np.arange(nx*N)+.5)*(dx/N); z=Z0+(np.arange(nz*N)+.5)*(dx/N)
def coverage(light):
    cover=np.zeros((len(z),len(x)),bool)
    mins=np.array([np.inf]*2);maxs=-mins
    denom=float(n:=normal@light)
    assert n>.6
    envelope=float('inf')
    useful=0
    for face in front:
        h=(face-T[0])@normal
        p=(face-h[:,None]*light[None,:]/denom)[:,[0,2]]
        area=(p[:,0]@np.roll(p[:,1],-1)-p[:,1]@np.roll(p[:,0],-1))*.5
        if abs(area)<1e-7: continue
        # No geometry clipping beyond the true SE face is allowed.
        envelope=min(envelope,*(float(np.min(orientation*edgeline(p,u,v))) for u,v in edge_pairs))
        lo,hi=p.min(0),p.max(0)
        mins=np.minimum(mins,lo);maxs=np.maximum(maxs,hi)
        ii=np.searchsorted(x,[lo[0],hi[0]]);jj=np.searchsorted(z,[lo[1],hi[1]])
        if ii[0]==ii[1] or jj[0]==jj[1]:continue
        px,pz=x[None,ii[0]:ii[1]],z[jj[0]:jj[1],None]
        mask=np.ones((pz.shape[0],px.shape[1]),bool)
        orient=1 if area>0 else -1
        for (ax,az),(bx,bz) in zip(p,np.roll(p,-1,axis=0)):
            mask &= orient*((bx-ax)*(pz-az)-(bz-az)*(px-ax))>=-1e-12
        cover[jj[0]:jj[1],ii[0]:ii[1]]|=mask
        useful+=1
    pad=float(min(*(mins-[X0,Z0]),*([right,bottom]-maxs)))
    assert envelope>0 and pad>.25
    q=cover.reshape(nz,N,nx,N).sum(axis=(1,3),dtype=np.uint16)
    return q,dict(direction=light.tolist(),nondegenerateSampledLoops=useful,
                  projectedMin=mins.tolist(),projectedMax=maxs.tolist(),fieldPadM=pad,signedReceiverEdgeM=envelope,
                  metricalCoverageM2=int(q.sum())*(dx/N)**2)
counts=[]; visits=[]
for d in dirs:
    v,m=coverage(d);counts.append(v);visits.append(m)
mid=counts[0]
point=np.clip(np.rint((distance_transform_edt(mid>=8)-distance_transform_edt(mid<8))*1.75+128),0,255).astype('u1')
assert point.tobytes()==gzip.decompress(prior),'point-source SDF changed'
assert int(mid.sum())==888036,'point-source 4x4 coverage changed'
cov=np.stack(counts).sum(axis=0,dtype=np.uint16)
tex=np.rint(cov*(255./(len(dirs)*N*N))).astype('u1')
assert not np.any(np.r_[tex[0],tex[-1],tex[:,0],tex[:,-1]])
wire=gzip.compress(tex.tobytes(),compresslevel=9,mtime=0)
(R/'asset/north-cape-direct-coverage.u8.gz').write_bytes(wire)
(R/'asset/north-cape-direct-coverage.u8').write_bytes(tex.tobytes())
summary=dict(originalOpaqueTriangles=len(P),casterF32SHA256=G['towerPositionSHA256'],
    groundTile='5-0',face20151PlaneSlopeBias=plane.tolist(),receiverRectangleReservesM=margins,
    casterDirections=visits,sunAngularRadiusDegrees=.265,spatialSubsample=N* N,sourcePointShadowSdfSHA256=hash_bytes(point.tobytes()),
    width=nx,height=nz,coordinates={'xzMin':[X0,Z0],'xzMax':[right,bottom],'gridStepM':dx},storage='R8 linear single texture, row 0 = minimum local Z',
    uncompressedBytes=tex.size,rawSHA256=hash_bytes(tex.tobytes()),compressedBytes=len(wire),compressedSHA256=hash_bytes(wire),
    blockFractionM2=float(cov.sum())*(dx/N)**2/len(dirs),nonzeroTexels=int((tex>0).sum()),
    fullyBlockedTexels=int((tex==255).sum()),fractionalTexels=int(((tex>0)&(tex<255)).sum()),
    pointShadowM2=float(mid.sum())*(dx/N)**2,pointPartialTexels=int(((mid>0)&(mid<16)).sum()))
(R/'report/field.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({k:v for k,v in summary.items() if k!='casterDirections'},indent=2))
