"""Subtract planar stock-ribbon coverage from the scheduled bend candidates.

This runs on the source projection only. It cannot tell if a ribbon is above
terrain, if two road decks overlap in height, or if a gap is visible in flight.
"""
from audit import HALF_WIDTH, cross, decode, sub
from collections import defaultdict
from itertools import product
from pathlib import Path
import argparse
import json
import math

SIZE = 45
EPS = 1e-9

def area(p):
    return abs(sum(cross(p[i-1],p[i]) for i in range(len(p))))*.5 if len(p)>2 else 0

def boxes(p):
    return tuple((min(values),max(values)) for values in zip(*p))

def cells(p, apron=0):
    return product(*(range(math.floor((lo-apron)/SIZE),math.floor((hi+apron)/SIZE)+1) for lo,hi in boxes(p)))

def ribbon(a,b,w):
    x,z=sub(b,a)
    d=math.hypot(x,z)
    if d<.05:return None
    r=(z*w/d,-x*w/d)
    return ((a[0]+r[0],a[1]+r[1]),(b[0]+r[0],b[1]+r[1]),
            (b[0]-r[0],b[1]-r[1]),(a[0]-r[0],a[1]-r[1]))

def cut(poly,a,b):
    """Partition convex poly by a CCW cutter edge (inside left)."""
    d=sub(b,a)
    prev=poly[-1];u=cross(d,sub(prev,a));parts=([],[])
    for curr in poly:
        v=cross(d,sub(curr,a))
        # Values computed around each wedge's local origin. Boundary belongs
        # to both closures but contributes no area twice.
        if (u>0 and v<0) or (u<0 and v>0):
            g=u/(u-v); x=tuple(i+g*(j-i) for i,j in zip(prev,curr))
            parts[0].append(x); parts[1].append(x)
        if v>=0:parts[0].append(curr)
        if v<=0:parts[1].append(curr)
        prev,u=curr,v
    return parts

def uncovered(poly,clip):
    """Subtract one convex CCW clip, keeping its disjoint outside pieces."""
    kept=[]
    for i,a in enumerate(clip):
        if len(poly)<3:break
        poly,out=cut(poly,a,clip[(i+1)%len(clip)])
        if area(out)>EPS:kept.append(out)
    return kept

def search(roadfile,plan):
    rows=decode(roadfile.read_bytes())
    candidates=[(n,p) for n,g in plan['shortlist'].items() for p in g]
    scope=set(c for _,p in candidates for c in cells((p['center'],),HALF_WIDTH[-1]))
    tiles=defaultdict(list)
    for i,(flags,points) in enumerate(rows):
        for j,(a,b) in enumerate(zip(points,points[1:])):
            cover=ribbon(a,b,HALF_WIDTH[flags&7])
            if cover is None:continue
            for key in cells(cover):
                if key in scope:tiles[key].append((i,j,flags,cover))
    out=defaultdict(list)
    for name,p in candidates:
        origin=tuple(p['center']);polys=[[ (0,0),*p['outerOffsets'] ]]
        neighbours={(i,j):(f,rect) for key in cells((origin,),HALF_WIDTH[-1]) for i,j,f,rect in tiles[key]}
        pp=list(p['outerOffsets'])+[(0,0)]; wb=boxes(pp)
        cutters=[]
        for (i,j),(flags,rect) in sorted(neighbours.items()):
            if i==p['row'] and j in (p['point']-1,p['point']):continue
            rr=[sub(q,origin) for q in rect]; rb=boxes(rr)
            if any(t2<s1 or s2<t1 for (s1,s2),(t1,t2) in zip(wb,rb)):continue
            # Mathematically pinned from the actual projected chord order.
            if sum(cross(rr[k-1],rr[k]) for k in range(len(rr)))<0:rr.reverse()
            old=sum(map(area,polys))
            polys=[q for poly in polys for q in uncovered(poly,rr)]
            loss=old-sum(map(area,polys))
            if loss>1e-7:cutters.append(dict(row=i,fromIndex=j,bridgeFlag=bool(flags&16),areaM2=loss))
        remain=sum(map(area,polys))
        if not (-1e-7<=remain<=p['area']+1e-7):raise ValueError('Non-conserving clip area')
        out[name].append(dict(row=p['row'],point=p['point'],originalWedgeM2=p['area'],
                              uncoveredM2=remain,occludingProjectedChords=cutters,regionRelativePolygons=polys))
    return dict(sourceUncompressedSHA256=plan['sourceUncompressedSHA256'],scope=__doc__,places=out)

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('plan',type=Path);p.add_argument('out',type=Path)
    a=p.parse_args()
    with a.out.open('x') as f:json.dump(search(a.source,json.loads(a.plan.read_text())),f,indent=2,allow_nan=False);f.write('\n')

if __name__=='__main__':main()
