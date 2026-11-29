#!/usr/bin/env python3
"""Second independent binary MSAA admission and true stock per-card projected support.
Inputs supplied by observer adapter, no color fit or image transforms. This cannot validate world/renderer custody by itself.
"""
import math
import numpy as np
from scipy.ndimage import label

def matrix(a):
    v=np.array(a,dtype='f8').reshape(4,4,order='F');assert np.isfinite(v).all();return v

def world_role_quad(row,eye):
    """Model the stock card geometry independently of the rooted 3D proxy shape."""
    x,y,z,h,w,variant,tone=row
    stem=np.array([x,y,z]);ray=eye-stem-[0.,h*.5,0.];ray=ray/np.linalg.norm(ray)
    right=np.array([ray[2]+.00001,0.,-ray[0]]);right/=np.linalg.norm(right)
    up=np.cross(ray,right);up/=np.linalg.norm(up)
    u=max(0.,min(1.,(ray[1]-.19)/(.80-.19)));a=u*u*(3-2*u)
    c=stem+[0.,h*(.47*(1-a)+.65*a),0.];a=w*a+1.04*h*(1-a)
    return [c+(r*w*.5)*right+(q*a*.5)*up for r,q in [(-1,-1),(1,-1),(1,1),(-1,1)]]

def clip(p,dist):
    q=[]
    for a,b in zip(p,p[1:]+p[:1]):
        u,v=dist(a),dist(b)
        if u>=0.:q.append(a)
        if (u>=0.)!=(v>=0.):q.append(a+(b-a)*(u/(u-v)))
    return q

def projected(row,eye,VP,width,height):
    p=[VP@np.r_[pt,1] for pt in world_role_quad(row,eye)]
    for k in range(3):
        for sign in (-1,1):
            p=clip(p,lambda a:a[3]+sign*a[k]);
            if len(p)<3:return np.empty((0,2))
    a=np.array(p);assert np.all(a[:,3]>0)
    a=(.5+np.c_[a[:,0]/a[:,3],-a[:,1]/a[:,3]]*.5)*[width,height]
    if ((a[:,0]*np.roll(a[:,1],-1)-a[:,1]*np.roll(a[:,0],-1)).sum())<0:a=np.flipud(a)
    return a

def intersects(s,obs):
    """Closed physical pixel square projection intersection: polygon-edge axes and pixel axes."""
    if len(s)<3:return np.zeros(len(obs),dtype=bool)
    mn,mx=s.min(0),s.max(0)
    good=np.all(obs+1>=mn,axis=1)&np.all(obs<=mx,axis=1)
    for a,b in zip(s,np.roll(s,-1,axis=0)):
        e=b-a;f=np.array([-e[1],e[0]])
        if np.linalg.norm(f)<1e-13:continue
        # For a CCW convex polygon the root need not contain a pixel corner, but rejecting axes are decisive.
        good&=((obs-a)@f+np.maximum(0.,f).sum())>=0.
    return good

def decode(ordinary,off,restore,union_mark,signed_bit_markers,registered_rows_by_bit_id,eye,projection,view,positive=(255,-255,255),minimum_pure=64,minimum_component=24,minimum_side=9,channel_code=None):
    d=ordinary.shape;h,w,c=d;assert d==(760,1200,4)
    frames=[off,restore,*union_mark,*(q for p in signed_bit_markers for q in p)]
    assert all(a.shape==d and a.dtype==np.uint8 and np.array_equal(a[:,:,3],ordinary[:,:,3]) for a in frames)
    assert all(np.array_equal(ordinary,q)for q in (off,restore))
    diff=lambda a,b:a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')
    pos=np.asarray(positive,dtype='i2');neg=-pos;assert np.all(np.abs(pos)==255)
    m=diff(*union_mark);supp=np.any(m!=0,axis=-1);full=np.all(m==pos,axis=-1)
    assert np.all(m*np.sign(pos)>=0), 'opposed union returned out-of-order channel'
    assert 4<=len(registered_rows_by_bit_id)<=7
    idx=np.zeros(d[:2],dtype='u1');valid=full.copy()
    if channel_code is None:
        assert len(signed_bit_markers)==3
        for bit,(x,y) in enumerate(signed_bit_markers):
            D=diff(x,y);on=np.all(D==pos,axis=-1);off=np.all(D==neg,axis=-1)
            assert not np.any(np.any(D!=0,axis=-1)&~supp), 'bit arm cropped/spilled outside original union'
            valid &= on|off;idx |= on.astype('u1')<<bit
    else:
        # channel_code[group][channel] = [id binary bit number, literal signed endpoint for bit 1].
        # Use None only for a genuinely fixed reserved channel, with the expected sign provided separately.
        assert len(channel_code)==len(signed_bit_markers)
        read=set()
        for rule,(x,y) in zip(channel_code,signed_bit_markers,strict=True):
            D=diff(x,y)
            assert not np.any(np.any(D!=0,axis=-1)&~supp), 'bit arm cropped/spilled outside original union'
            assert len(rule)==3
            for ch,(bit,endpoint) in enumerate(rule):
                assert abs(endpoint)==255
                val=D[:,:,ch];one=val==endpoint
                if bit is None:
                    valid&=one;continue
                assert type(bit) is int and 0<=bit<8 and bit not in read;read.add(bit)
                valid &= one|(val==-endpoint);idx|=one.astype('u1')<<bit
        assert read=={0,1,2,3} and max(registered_rows_by_bit_id)<16, 'missing or extra code bits'
    admissible=np.isin(idx,list(registered_rows_by_bit_id));assert not np.any(valid&~admissible), 'literal bits decoded a nonexistent role'
    P,V=matrix(projection),matrix(view);eye=np.asarray(eye,dtype='f8');assert np.max(abs(np.linalg.inv(V)[:3,3]-eye))<1e-8
    pv=P@V
    coords=np.argwhere(supp)[:,[1,0]];union_hit=np.zeros(len(coords),dtype=bool);out={}
    for k,row in registered_rows_by_bit_id.items():
        p=projected(row,eye,pv,w,h);union_hit|=intersects(p,coords)
        chosen=valid&(idx==k);own=np.argwhere(chosen)[:,[1,0]];n=len(own);outside=np.count_nonzero(~intersects(p,own))
        if len(own):
            mn=own.min(0);mx=own.max(0);extent=(mx-mn+1).tolist();q=chosen[mn[1]:mx[1]+1,mn[0]:mx[0]+1]
            L,num=label(q,np.ones((3,3),dtype=int));biggest=int(np.bincount(L.ravel(),minlength=num+1)[1:].max())
        else:extent=[0,0];biggest=0
        out[k]={'fullPurePixels':n,'perRoleClosedUnpaddedSpill':int(outside),'largest8ComponentPx':biggest,'pixelExtentWH':extent,
                'readable':bool(n>=minimum_pure and biggest>=minimum_component and min(extent)>=minimum_side and outside==0)}
    return {'scope':'Actual original 4x opposed full-coverage subject IDs and analytic original cards; no branch and no player visibility claim beyond these frames.',
            'fullFrameStockNeutralAndRestore':True,'unionRolePixels':int(supp.sum()), 'fullUnionPixels':int(full.sum()),
            'pureUnambiguous':int(valid.sum()),'mixedOrPartialNeverDecoded':int(supp.sum()-valid.sum()),'unionClosedUnpaddedSpill':int((~union_hit).sum()),'rootRoles':out,
            'nominatedVisiblePurePass':sum(v['readable']for v in out.values())>=4 and not np.any(~union_hit) and all(v['perRoleClosedUnpaddedSpill']==0 for v in out.values())}
