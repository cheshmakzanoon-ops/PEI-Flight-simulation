"""Seat the existing virtual NRN footprint, not surveyed pavement dimensions."""
from pathlib import Path
from hashlib import sha256
import json,numpy as np,sys
h=lambda b:sha256(b).hexdigest()
m=Path(sys.argv[1]).read_bytes();assert h(m)=='d78f83a38babcf6c6f934fff695075b2221947faffd8ef5bbb3cb3b1a961c5c3'
d=json.loads(m);G=np.array(d['ground']['vertices']).reshape(-1,3,3);R=np.array(d['road']['vertices']).reshape(-1,3,6)
assert len(G)==18 and len(R)==10
seat=.037
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def az(t):return t[:,[0,2]]
def area(p):return abs(sum(cross(p[i],p[(i+1)%len(p)]) for i in range(len(p)))*.5)
def half(a,b,c):
 u=c-b
 def val(q):return cross(u,q-b)
 out=[]
 for i,x in enumerate(a):
  y=a[(i+1)%len(a)];xx=val(x);yy=val(y)
  if xx>=-1e-11:out.append(x)
  if xx*yy<0 and min(abs(xx),abs(yy))>1e-11:
   out.append(x+(y-x)*(xx/(xx-yy)))
 return out
def clip(subject,triangle):
 q=list(subject)
 if cross(triangle[1]-triangle[0],triangle[2]-triangle[0])<0:triangle=triangle[::-1]
 for i in range(3):
  if len(q)<3:return []
  q=half(q,triangle[i],triangle[(i+1)%3])
 return q
def coord(a,p):
 s=np.linalg.solve(np.column_stack((a[1]-a[0],a[2]-a[0])),p-a[0]);return np.array([1-s.sum(),s[0],s[1]])
out=[];parts=[];sourceAreas=[];oldShadow=[];f32Gap=[];oldColourDrift=[];minArea=1e9
for i,r in enumerate(R):
 rr=az(r);tot=0
 sA=area(rr);assert sA>1e-8
 for j,g in enumerate(G):
  gg=az(g)
  p=clip(rr,gg)
  if len(p)<3 or area(p)<=1e-10:continue
  for k in range(1,len(p)-1):
   tri=[p[0],p[k],p[k+1]]
   a=area(tri)
   if a<1e-10:continue
   # Orient in 3D toward the sky without changing the projected support.
   if cross(tri[1]-tri[0],tri[2]-tri[0])>0:tri[1],tri[2]=tri[2],tri[1]
   minArea=min(a,minArea);tot+=a
   for xy in tri:
    w=coord(gg,xy);v=coord(rr,xy)
    assert min(w)>=-1e-8 and min(v)>=-1e-8
    gY=float(w@g[:,1]);rY=float(v@r[:,1]);co=v@r[:,3:]
    p0=[xy[0],gY+seat,xy[1],*co];out.append(p0)
    z=np.array(p0,dtype=np.float32).astype(np.float64)
    f32Gap.append(z[1]-coord(gg,z[[0,2]])@g[:,1])
    oldShadow.append(rY-gY)
    oldColourDrift.append(float(np.max(np.abs(z[3:]-co))))
   parts.append({'sourceRoadTriangle':i,'localFloorTriangle':j,'firstVertex':len(out)-3})
 assert abs(tot-sA)<1e-7,(i,tot,sA)
 sourceAreas.append({'sourceRoadTriangle':i,'beforeM2':sA,'afterM2':tot})
assert min(oldShadow)>.09 and max(oldShadow)>.55
assert max(abs(x-seat)for x in f32Gap)<.000006
assert sum(x['beforeM2']for x in sourceAreas)>532
assert max(oldColourDrift)<.00000006
report={'scope':'Detached exact old virtual road XZ and original linear vertex colors. 3.7cm above same virtual N112 geometry only; no real-world grade, road paint, field work, collisions or player change.',
 'detachedContextSHA256':h(m),'originalRoadTriangles':10,'newTriangles':len(parts),'sourceAreaM2':sum(x['beforeM2']for x in sourceAreas),
 'beforeVerticalGapM':[min(oldShadow),max(oldShadow)],'afterF32VerticalGapM':[min(f32Gap),max(f32Gap)],
 'minimumClippedTrianglePlanAreaM2':minArea,'maximumF32SourceColourRounding':max(oldColourDrift),
 'areaEachExactWithin1e7':sourceAreas,'parts':parts,'vertices':out}
p=Path('ROAD-SEAT.json');p.write_text(json.dumps(report,separators=(',',':'))+'\n')
print(json.dumps({k:report[k]for k in ('originalRoadTriangles','newTriangles','sourceAreaM2','beforeVerticalGapM','afterF32VerticalGapM')}))
print(h(p.read_bytes()))
