#!/usr/bin/env python3
"""Fixed physical triangle stations with independent actual opposed corner/root/depth IDs.
This is an observer-only method, not a camera/geometry override or beauty fit.
"""
from pathlib import Path
import importlib.util
import numpy as np

def sibling(name):
    p=Path(__file__).with_name(name);s=importlib.util.spec_from_file_location(name,p)
    q=importlib.util.module_from_spec(s);s.loader.exec_module(q);return q
V=sibling('independent-branch-projection.py');G=sibling('branch-parallax.py')

def rounded_station_order():
    # Fixed regular physical probes. The apparent screen result never chooses the barycentric grid.
    return np.asarray([(i,j,12-i-j)for i in range(1,11)for j in range(1,12-i)if 12-i-j>0],dtype=int)
BARY=rounded_station_order();assert len(BARY)==55 and (BARY>0).all() and np.all(BARY.sum(1)==12)

def corners_from_opposed(outline_branch_full, a,b,c,d):
    raw=((a),(b),(c),(d));base=np.zeros(outline_branch_full.shape,dtype='u2');full=outline_branch_full.copy()
    for n,(x,y)in enumerate(raw):
        assert x.shape==y.shape==(760,1200,4) and x.dtype==y.dtype==np.uint8
        assert np.all(x[:,:,3]==255) and np.all(y[:,:,3]==255)
        pos=(x[:,:,:3]==255)&(y[:,:,:3]==0);neg=(x[:,:,:3]==0)&(y[:,:,:3]==255)
        full&=(pos|neg).all(2)
        for i in range(3):base|=pos[:,:,i].astype('u2')<<(3*n+i)
    assert np.all(base[full]>=1)
    return np.where(full,base,0).astype(np.uint16)

def depth_anchors(raw_branch_full,a,b):
    assert a.shape==b.shape==(760,1200,4) and a.dtype==b.dtype==np.uint8
    u=a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')
    near=raw_branch_full&(u[:,:,1]==255)&(u[:,:,2]==-255)
    deep=raw_branch_full&(u[:,:,1]==-255)&(u[:,:,2]==255)
    assert not np.any(near&deep)
    return near,deep

def views(q):
    p=G.mat(q['P']);v=G.mat(q['V']);eye=np.linalg.inv(v)[:3,3];assert np.max(abs(eye-q['camera']))<1e-8
    return v,p@v

def vec_proj(probes, matrices):
    v,pv=matrices
    u=probes@pv[:,:3].T+pv[:,3]
    d=-(probes@v[2,:3]+v[2,3]);assert np.isfinite(d).all()
    ok=(u[:,3]>0)&np.all(abs(u[:,:3])<=u[:,3,None],axis=1)
    # Ignore outside probes. Index only literal, safe integer pixels in the complete recorded viewport.
    s=np.zeros((len(ok),2),dtype='f8');s[ok]=(u[ok,:2]/u[ok,3,None]*[.5,-.5]+.5)*[1200.,760.]
    i=np.floor(s).astype(int);ok&=((i>=[0,0])&(i<[1200,760])).all(1);i[~ok]=0
    return s,d,i,ok

def registered_station_support(T,E,row,rootid,primary,companion,primary_masks,companion_masks,expected_spin=None):
    w=V.actual_node_world(T,row,expected_spin);last=E[:,2].astype('i4')+1;cnt=np.bincount(last)
    ix=np.flatnonzero(cnt[last]==1);assert len(ix)>0
    candidates=np.einsum('ij,bjk->bik',BARY/12.,w[E[ix]],optimize=True).reshape(-1,3)
    source=np.repeat(ix,len(BARY));codes=last[source];wrs=np.tile(np.arange(len(BARY)),len(ix))
    fixed=(vec_proj(candidates,views(primary)),vec_proj(candidates,views(companion)))
    def one(pro,mask):
        _s,_d,i,valid=pro;v,x=i[:,1],i[:,0]
        # Four native literal endpoint components: visible same root, same original provoking corner and stable classification.
        match=valid&(mask['ids'][v,x]==rootid)&(mask['corners'][v,x]==codes)
        return match&mask['near'][v,x],match&mask['deep'][v,x]
    piv=[one(pro,m)for pro,m in zip(fixed,(primary_masks,companion_masks),strict=True)]
    n=np.flatnonzero(piv[0][0]&piv[1][0]);f=np.flatnonzero(piv[0][1]&piv[1][1]);dA=fixed[0][1];dB=fixed[1][1]
    advance=fixed[1][0]-fixed[0][0];report={'rootId':rootid,'fixedSites':len(candidates),'uniqueProvokedTriangleDonors':len(ix),
          'sameNearSitesActualCodeInBoth':len(n),'sameDeepSitesActualCodeInBoth':len(f),'passes':False}
    if not len(n) or not len(f):return report
    for a in n:
        ok=(dA[f]-dA[a]>=3.)&(dB[f]-dB[a]>=3.)&(np.linalg.norm(advance[f]-advance[a],axis=1)>=1.)
        if not ok.any(): continue
        b=int(f[np.flatnonzero(ok)[0]]);r=G.role_anchor_pair(row,candidates[[a,b]],primary,companion,[[True,True],[True,True]])
        pos=[]
        for t in (a,b):
            pos.append({'rawIndexTriangle':int(source[t]),'literalEBO':E[source[t]].tolist(),'actualUniqueProvokingVertexCode':int(codes[t]),
                    'fixedPositiveBarycentricWeightsTwelfths':BARY[wrs[t]].tolist(),'trueFixedWorldXYZ':candidates[t].tolist(),
                    'readbackTruePixels':[pro[2][t].tolist()for pro in fixed]})
        assert r['meetsFrozenDepthAndDisplacement'];report.update({'anchors':pos,'articleGeometry':r,'passes':True});return report
    return report
