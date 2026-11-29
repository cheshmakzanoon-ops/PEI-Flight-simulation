#!/usr/bin/env python3
"""Exact unpadded geometric envelope of the detached native additive branches.
Returns a conservative closed pixel-square geometry envelope, not leaf opacity or scene depth.
Predeclared primary arithmetic: same F32 stock spin+geometry, nonfused F32 absolute-world position then actual recorded F64 P,V projection.
Secondary physically alternate arithmetic can be reported as a sensitivity, never used to pad acceptance.
"""
from pathlib import Path
from hashlib import sha256
from math import floor, sin, cos, pi
import json,numpy as np

def load_templates(p):
    p=Path(p);manifest=json.loads((p/'templates.json').read_bytes());assert [t['variant']for t in manifest]==[0,1,2,3]
    def data(r,dtype):
        b=(p/r['file']).read_bytes();assert len(b)==r['bytes'] and sha256(b).hexdigest()==r['sha256'];return np.frombuffer(b,dtype).reshape(-1,3)
    out={i:(data(t['worldProjectionP'],'<f4'),data(t['oldIndexE'],'<u2'))for i,t in enumerate(manifest)}
    assert [(p.shape[0],e.shape[0])for p,e in out.values()]==[(3368,1888),(3208,1808),(3272,1762),(2736,1500)]
    return out

def spin_words(x,z):
    h=((floor(x*5)*0x45d9f3b)^(floor(z*5)*0x119de1f3))&0xffffffff;turn=h*2*pi/4294967296
    return np.float32(cos(turn)),np.float32(sin(turn))

def actual_node_world(T,row,expected_spin=None):
    x,y,z,h,w,v,tone=row
    assert np.array_equal(np.asarray(row,dtype=np.float32).astype('f8'),np.asarray(row,dtype='f8'))
    c,s=spin_words(x,z)
    if expected_spin is not None:
        given=np.asarray(expected_spin,dtype='f4')
        # Reject a discrepant signed seed/body. Float trig matching is checked at the actual setter precision.
        assert np.array_equal(given,np.asarray([c,s],dtype=np.float32)), (expected_spin,[c,s])
    # NumPy arrays retain F32 operations and explicit steps prevent undesired evaluation as F64.
    d=T*np.array([w,h,w],dtype='f4')
    l=np.column_stack((c*d[:,0]-s*d[:,2],d[:,1],s*d[:,0]+c*d[:,2]))
    return (l+np.array([x,y,z],dtype='f4')).astype('f4')

def clip_polygon(poly, ph):
    dst=[]
    if not poly:return dst
    a=poly[-1];u=ph(a)
    for b in poly:
        v=ph(b)
        if (u>=0)!=(v>=0):dst.append(a+(b-a)*(u/(u-v)))
        if v>=0:dst.append(b)
        a,u=b,v
    return dst

def paint_convex(out, poly):
    height,width=out.shape;a=np.asarray(poly,dtype=float);assert len(a)>=3 and np.all(a[:,3]>0)
    a=np.column_stack(((.5+.5*a[:,0]/a[:,3])*width,(.5-.5*a[:,1]/a[:,3])*height));b=np.roll(a,-1,axis=0)
    area=float(a[:,0]@b[:,1]-a[:,1]@b[:,0]);
    if abs(area)<1e-10:return
    if area<0:a=a[::-1]
    lo=np.maximum([0,0],np.ceil(a.min(0)-1).astype(int));hi=np.minimum([width-1,height-1],np.floor(a.max(0)).astype(int))
    if not np.all(lo<=hi):return
    x,y=lo;sx,sy=hi
    if np.all(out[y:sy+1,x:sx+1]):return
    yy,xx=np.ogrid[y:sy+1,x:sx+1];hit=np.ones((sy-y+1,sx-x+1),bool)
    for u,v in zip(a,np.roll(a,-1,axis=0)):
        dx,dy=v-u;nx,ny=-dy,dx
        if abs(nx)+abs(ny)<=1e-15:continue
        hit&=(nx*(xx-u[0])+ny*(yy-u[1])+max(nx,0)+max(ny,0))>=0
    out[y:sy+1,x:sx+1]|=hit

def exact_closed_branch_projection(T,E,row,P,V,expected_spin=None):
    w,h=1200,760;VP=np.asarray(P,dtype='f8').reshape(4,4,order='F')@np.asarray(V,dtype='f8').reshape(4,4,order='F')
    positions=actual_node_world(T,row,expected_spin);q=np.column_stack((positions,np.ones(len(positions))))@VP.T
    out=np.zeros((h,w),dtype=bool)
    for axes in E:
        a=q[axes];old=np.column_stack([a[:,3]+sign*a[:,axis]for sign in (-1,1)for axis in range(3)])
        if np.any(np.all(old<0,axis=0)):continue
        if np.all(old>=0):p=list(a)
        else:
            p=list(a)
            for k in range(3):
                for sign in (-1,1):p=clip_polygon(p,lambda a:a[3]+sign*a[k])
            if len(p)<3:continue
        paint_convex(out,p)
    return out
