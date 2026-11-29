#!/usr/bin/env python3
"""Optional positive-area / connectivity replay on archived game triangles. Requires NumPy + GDAL/OGR with GEOS."""
import json
import numpy as np
from osgeo import ogr,gdal
from verify import unpack,need
gdal.UseExceptions()
def cut(subject,level):
 if len(subject)==0:return []
 out=[];q=subject[-1];fq=level(q)
 for p in subject:
  fp=level(p)
  if (fq>=0)!=(fp>=0):
   t=fq/(fq-fp);out.append(q+(p-q)*t)
  if fp>=0:out.append(p)
  q=p;fq=fp
 return out
def geom(q):
 if len(q)<3:return None
 l=ogr.Geometry(ogr.wkbLinearRing)
 for x,y,z in q:l.AddPoint_2D(float(x),float(z))
 l.CloseRings();k=ogr.Geometry(ogr.wkbPolygon);k.AddGeometry(l)
 return k if k.GetArea()>1.e-10 else None
def areas(x):
 if not x.GetGeometryCount():return []
 # Input twins at convex clip cut adjacent; quantize only the union 2D overlay to a micro-metre to avoid GEOS slivers at mathematically coincident seams.
 r=x.SetPrecision(1.e-6) if hasattr(x,'SetPrecision') else x
 u=r.UnionCascaded();assert u and u.IsValid()
 area=([u.GetArea()] if u.GetGeometryName()=='POLYGON' else sorted((v.GetArea() for v in u),reverse=True));return [float(q)for q in area if q>1.e-5]

def areas_for(s,buf):
 get=lambda k,dt,c:np.frombuffer(buf[k],dt).reshape(-1,c)
 P=get('position','<f4',3).astype(float);E=get('faces','<u2',3);F=get('parents','u1',3);W=np.frombuffer(buf['weight'],'<f4')
 stock={tuple(t['ij']):np.array([s['corners'][str(a)]for a in t['addresses']],float)for t in s['cells']}
 A=ogr.Geometry(ogr.wkbMultiPolygon);B=ogr.Geometry(ogr.wkbMultiPolygon);stockpieces=0;intervals=0
 # Sealed triangles are floats; clip against each true old diagonal, rather than inferring a whole child is on its construction half.
 for face,par in zip(E,F):
  q=P[face];i,j,_=par;r=stock[int(i),int(j)];start=r[0];dx=r[1,0]-start[0];dz=r[3,2]-start[2];ab=lambda p:((p[0]-start[0])/dx,(p[2]-start[2])/dz)
  for side in [0,1]:
   tri=cut(list(q),lambda p:(1-sum(ab(p)))*(1 if side==0 else -1))
   if len(tri)<3:continue
   stockpieces+=1
   def amt(p):
    a,b=ab(p);v0,v1,v2,v3=r[:,1];old=v0+(v1-v0)*a+(v3-v0)*b if side==0 else v2+(v3-v2)*(1-a)+(v1-v2)*(1-b)
    return old-p[1]-.60
   seg=cut(tri,amt);poly=geom(seg)
   if poly:
    A.AddGeometry(poly)
    if np.min(W[face])==1:B.AddGeometry(poly)
    intervals+=1
 return areas(A),areas(B)
from verify import ROOT
stock,versions=unpack()
catalog=json.loads((ROOT/'geometry.json').read_bytes())

maybe=[]
for x,buf in versions.items():
 got=areas_for(stock,buf)
 expected=next(v for v in catalog['variants'] if v['id']==x)
 for name,results in zip(['strongConnectedAreaWorldSquareMetres','strongFullyWeightedConnectedAreaWorldSquareMetres'],got):
  need(len(results)==1 and abs(results[0]-expected[name])<.03,'disconnected or changed derived area')
 maybe.append({'variant':x,'allM2':got[0][0],'fullWeightM2':got[1][0]})
print(json.dumps(maybe,indent=2))
