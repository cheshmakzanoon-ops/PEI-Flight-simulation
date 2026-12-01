"""Portable projected support envelope for a closed MSAA pixel square.

A position-only proof says where the original primitive *can* contribute.
It does not say which pixel samples or foreground writers actually won.
"""
import numpy as np

def covered_by_triangle(triangles, xy):
    """Conservative triangle-square intersection, irrespective of winding.

    triangles: N×3×2 screen coordinates. xy: M×2 integer pixel coordinates,
    measured from the upper left. Degenerate triangles have no raster support.
    Results use square intersection, not a vote at the pixel center and not a
    dilation of center-hit pixels. The tolerance only guards Float64 math.
    """
    out = np.zeros(len(xy), dtype=bool)
    centers = np.asarray(xy, dtype=np.float64) + .5
    if centers.shape != (len(xy),2):
        raise ValueError("pixel coordinate axis count")
    for raw in triangles:
        t = np.asarray(raw, dtype=np.float64)
        if t.shape != (3,2) or not np.all(np.isfinite(t)):
            raise ValueError("invalid projected triangle")
        u,v=t[1]-t[0],t[2]-t[0]
        if abs(u[0]*v[1]-u[1]*v[0]) <= 1e-10:
            continue
        lower=t.min(axis=0);upper=t.max(axis=0)
        active=np.all(centers+.5>=lower-1e-9,axis=1)&np.all(centers-.5<=upper+1e-9,axis=1)&~out
        if not active.any():
            continue
        ids=np.where(active)[0]; hit=np.ones(len(ids),dtype=bool)
        for m in np.roll(t,-1,axis=0)-t:
            ax=np.array([m[1],-m[0]])
            proj=t@ax
            c=centers[ids]@ax; r=.5*np.abs(ax).sum()
            # Rectangle supports [-r,+r] on this exact triangle edge normal.
            hit &= (c+r>=proj.min()-1e-9)&(c-r<=proj.max()+1e-9)
        out[ids[hit]]=True
    return out

def silhouette(M, P, xyz, width, height):
    """Closed screen triangles after all six homogeneous clip planes."""
    Q=np.asarray(P,dtype=np.float64).reshape(4,4,order='F')@np.asarray(M,dtype=np.float64).reshape(4,4,order='F')
    def planes(pts):
        data=list(np.c_[pts,np.ones(3)]@Q.T)
        for k in range(3):
            for sign in (-1,1):
                if len(data)<3:return []
                out=[]
                for a,b in zip(data,data[1:]+data[:1]):
                    sa=a[3]+sign*a[k];sb=b[3]+sign*b[k]
                    if sa>=0:out.append(a)
                    if sa*sb<0:out.append(a+sa/(sa-sb)*(b-a))
                data=out
        if not data:return []
        assert all(v[3]>0 for v in data)
        screen=np.asarray([[(q[0]/q[3]+1)*width/2,(1-q[1]/q[3])*height/2] for q in data])
        return [screen[[0,i,i+1]] for i in range(1,len(screen)-1)]
    return [t for tri in xyz for t in planes(tri)]
