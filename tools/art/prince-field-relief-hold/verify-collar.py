#!/usr/bin/env python3
"""Evaluate affine old/new terrain through the actual closed 2 m rim. No source samples."""
from __future__ import annotations
import json, math
from verify import unpack, words, need
RAD=2.
def sub(a,b):return (a[0]-b[0],a[1]-b[1])
def plus(a,t,b):return (a[0]+t*b[0],a[1]+t*b[1])
def dot(a,b):return a[0]*b[0]+a[1]*b[1]
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def norm(a):return math.hypot(*a)
def mean_xy(p):return (p[0],p[2])
def edges(q):return zip(q,q[1:]+q[:1])
def clip(q,f):
    if not q:return []
    r=[];x=q[-1];u=f(x)
    for y in q:
        v=f(y)
        if (u>=0)!=(v>=0):
            r.append(plus(x,u/(u-v),sub(y,x)))
        if v>=0:r.append(y)
        x,u=y,v
    return r
def affine(tri):
    a,b,c=tri;x=mean_xy(a);ba=sub(mean_xy(b),x);ca=sub(mean_xy(c),x);k=cross(ba,ca);v,w=b[1]-a[1],c[1]-a[1]
    return x,a[1],((v*ca[1]-w*ba[1])/k,(ba[0]*w-ca[0]*v)/k)
def height(frame,p):a,y,g=frame;return y+dot(sub(p,a),g)
def box(q):return (min(k[0]for k in q),min(k[1]for k in q),max(k[0]for k in q),max(k[1]for k in q))
def nearby(q,k):return not(q[0]>k[2]+RAD or q[2]<k[0]-RAD or q[1]>k[3]+RAD or q[3]<k[1]-RAD)
def inside(p,q):
    signs=[cross(sub(b,a),sub(p,a))for a,b in edges(q)]
    return min(signs)>=-2e-11 or max(signs)<=2e-11
def capsule(q,a,b,grad):
    d=sub(b,a);L=norm(d);u=(d[0]/L,d[1]/L);n=(-u[1],u[0])
    # Closed central rectangle and both endpoint discs are exactly the finite capsule.
    rib=q
    for direction,o,bound in [(u,a,0),((-u[0],-u[1]),b,0),(n,a,-RAD),((-n[0],-n[1]),a,-RAD)]:
        rib=clip(rib,lambda p:dot(direction,sub(p,o))-bound)
    yield from rib
    bb=box(q)
    for c in [a,b]:
        if not nearby(bb,(c[0],c[1],c[0],c[1])):continue
        for p in q:
            if norm(sub(p,c))<=RAD+1e-12:yield p
        for x,y in edges(q):
            d=sub(y,x);v=sub(x,c);A=dot(d,d)
            if A<1e-24:continue
            B=2*dot(v,d);C=dot(v,v)-RAD*RAD;disc=B*B-4*A*C
            if disc<0:continue
            rt=math.sqrt(disc)
            for t in ((-B-rt)/(2*A),(-B+rt)/(2*A)):
                if -1e-13<=t<=1+1e-13:yield plus(x,t,d)
        g=norm(grad)
        if g>1e-20:
            for t in (-RAD/g,RAD/g):
                p=plus(c,t,grad)
                if inside(p,q):yield p
def compute(s,buf):
    p=words('fff',buf['position']);faces=words('HHH',buf['faces']);par=words('BBB',buf['parents'])
    pp=s['corners'];stock={tuple(x['ij']):[pp[str(k)]for k in x['addresses']]for x in s['cells']}
    segments=[]
    for x,y in s['edges']:
        a,b=mean_xy(pp[str(x)]),mean_xy(pp[str(y)])
        segments.append((a,b,box([a,b])))
    maximum=0.;fail=set();hits=set()
    for i,(ee,(cx,cz,_)) in enumerate(zip(faces,par)):
        cand=[p[j]for j in ee];world=affine(cand);Q=[mean_xy(t)for t in cand];BB=box(Q)
        around=[(a,b)for a,b,v in segments if nearby(BB,v)]
        if not around:continue
        o=stock[cx,cz];A,B,C,D=o;x0,z0=mean_xy(A);dx=B[0]-x0;dz=D[2]-z0
        for half,old in [(0,[A,B,D]),(1,[B,C,D])]:
            q=clip(Q,lambda vec:(1-(vec[0]-x0)/dx-(vec[1]-z0)/dz)*(1 if half==0 else -1))
            # For exact old-diagonal boundary the two old affine faces agree.
            if len(q)<3:continue
            if abs(sum(cross(sub(a,q[0]),sub(b,q[0]))for a,b in edges(q)))<2e-12:continue
            af=affine(old);grad=sub(af[2],world[2])
            for a,b in around:
                for v in capsule(q,a,b,grad):
                    d=abs(height(af,v)-height(world,v));maximum=max(d,maximum);hits.add(i)
                    if d>2e-6:fail.add(i)
    return len(hits),maximum,len(fail)
def main():
    s,q=unpack()
    # V1 & V2 share their whole near-rim position set; both are evaluated here.
    targets=[2.267896,2.267896,1.921472];bad=[1,1,0];rows={}
    for j,(key,buf)in enumerate(q.items()):
        n,m,e=compute(s,buf);need(n==410 and e==bad[j]and abs(m*1e6-targets[j])<.00002,'closed-collar replay')
        rows[key]={'nativeFacesInteracting':n,'maxErrorMicrometres':m*1e6,'facesExceeding2Micrometres':e}
    print(json.dumps(rows,indent=2))
if __name__=='__main__':main()
