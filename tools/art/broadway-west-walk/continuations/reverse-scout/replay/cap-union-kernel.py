"""Cautious 2-D top-face union; no source access, browser or render hooks."""
import numpy as np
from collections import Counter,defaultdict

def exact_outline(triangles):
    a=np.asarray(triangles,dtype=float)
    if a.ndim!=3 or a.shape[1]!=3 or a.shape[2] not in (2,3) or not np.isfinite(a).all():
        raise ValueError('invalid triangle coordinates')
    directed=Counter((tuple(q[i]),tuple(q[(i+1)%3])) for q in a for i in range(3))
    undirected={tuple(sorted(ab)) for ab in directed}
    if any(u==v or directed[u,v]+directed[v,u]>2
           or (directed[u,v]+directed[v,u]==2 and directed[u,v]!=1) for u,v in undirected):
        raise ValueError('folded or nonmanifold edge')
    links=defaultdict(set)
    for u,v in undirected:
        if directed[u,v]+directed[v,u]==1:
            links[u].add(v);links[v].add(u)
    if not links or any(len(q)!=2 for q in links.values()):
        raise ValueError('not a single signed boundary cycle')
    start=min(links);prev=None;cur=start;path=[start]
    while True:
        nxt=min(q for q in links[cur] if q!=prev)
        if nxt==start:break
        if nxt in path:raise ValueError('repeated boundary vertex')
        path.append(nxt);prev,cur=cur,nxt
    if len(path)!=len(links):raise ValueError('holes or disjoint shape')
    return np.asarray(path)

def signed_area(p):
    if len(p)<3:return 0.
    return float(np.dot(p[:,0],np.roll(p[:,1],-1))-np.dot(p[:,1],np.roll(p[:,0],-1)))/2

def _edge_cross(a,b,p):
    return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])

def projected_manifold(path,face_triangles):
    p=np.asarray(path,float);a=np.asarray(face_triangles,float)
    area=signed_area(p)
    if abs(area)<=1e-10:return False
    # Nonadjacent segment touch, overlap, or a sharp reversal means HOLD.
    # Excluding endpoints of adjacent edges does not permit superimposed
    # edges: nonzero same-signed facet areas checked immediately afterwards.
    for i in range(len(p)):
        q,r=p[i],p[(i+1)%len(p)]
        for j in range(i+2,len(p)):
            if i==0 and j==len(p)-1:continue
            s,t=p[j],p[(j+1)%len(p)]
            if (np.maximum(np.minimum(q,r),np.minimum(s,t))>np.minimum(np.maximum(q,r),np.maximum(s,t))).any():continue
            if _edge_cross(q,r,s)*_edge_cross(q,r,t)<=0 and _edge_cross(s,t,q)*_edge_cross(s,t,r)<=0:
                return False
    parts=np.array([signed_area(q) for q in a])
    return bool((abs(parts)>1e-10).all() and (np.sign(parts)==np.sign(parts[0])).all()
                and abs(abs(parts.sum())-abs(area))<=1e-6)

def fully_closed(poly,shape,allowed=None):
    """Return only unit boxes whose *closed* square stays off the boundary."""
    H,W=shape;p=np.asarray(poly,float)
    scope=np.ones(shape,bool) if allowed is None else np.asarray(allowed,bool)
    if scope.shape!=shape or len(p)<3 or not np.isfinite(p).all():raise ValueError('invalid raster or polygon')
    x0=max(0,int(np.floor(p[:,0].min())));x1=min(W,int(np.ceil(p[:,0].max())))
    y0=max(0,int(np.floor(p[:,1].min())));y1=min(H,int(np.ceil(p[:,1].max())))
    out=np.zeros(shape,bool)
    if min(x1-x0,y1-y0)<=0:return out
    X,Y=np.meshgrid(np.arange(x0,x1,dtype=float),np.arange(y0,y1,dtype=float))
    edges=list(zip(p,np.roll(p,-1,axis=0)))
    def odd(px,py):
        z=np.zeros(px.shape,bool)
        for (u,v),(s,t) in edges:
            if v!=t:z^=((v>py)!=(t>py))&(px<u+(s-u)*(py-v)/(t-v))
        return z
    yes=scope[y0:y1,x0:x1].copy()
    for a,b in [(0,0),(1,0),(0,1),(1,1)]:yes&=odd(X+a,Y+b)
    for (u,v),(s,t) in edges:
        lo=np.zeros(yes.shape,float);hi=np.ones(yes.shape,float)
        for grid,start,d in [(X,u,s-u),(Y,v,t-v)]:
            if d==0:lo[(grid>start)|(grid+1<start)]=2
            else:
                a,b=(grid-start)/d,(grid+1-start)/d
                lo=np.maximum(lo,np.minimum(a,b));hi=np.minimum(hi,np.maximum(a,b))
        yes&=lo>hi
    out[y0:y1,x0:x1]=yes
    return out

if __name__=='__main__':
    a=np.array([[[.25,.25],[6.75,.25],[6.75,6.75]],[[.25,.25],[6.75,6.75],[.25,6.75]]])
    p=exact_outline(a)
    assert projected_manifold(p,a)
    q=fully_closed(p,(9,9))
    assert q.sum()==25 and q[3,3] and not q[0,3] and not q[6,3]
    p=np.array([[0.,0.],[5.,0.],[5.,5.],[2.5,2.4],[0.,5.]])
    assert not fully_closed(p,(7,7))[2,2] and fully_closed(p,(7,7))[1,2]
    for t in (np.array([a[0],a[1][::-1]]),np.concatenate([a,a+13])):
        try:exact_outline(t)
        except ValueError:pass
        else:raise AssertionError('corrupt boundary accepted')
    print('four synthetic shared seam, notch, nonmanifold, and disconnected checks pass')
