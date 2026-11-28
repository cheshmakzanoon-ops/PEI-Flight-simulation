"""Private planning check: source owner overlap, not renderer/raycast or fitted elevations."""
import gzip,hashlib,json,math,struct,sys
from collections import Counter
from pathlib import Path
from osgeo import ogr,osr
def read_plan_roles(repo):
 root=Path(repo)
 fixtures=root/'tools/qa/data/holman-ground/reserved-controls.json'
 d=json.loads(fixtures.read_bytes())
 def packed(p,key):
  b=gzip.decompress((root/p).read_bytes());assert hashlib.sha256(b).hexdigest()==d['protectedRosters'][key];return b
 u=osr.SpatialReference();v=osr.SpatialReference();u.ImportFromEPSG(3979);v.ImportFromEPSG(4326)
 u.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);v.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 trans=osr.CoordinateTransformation(u,v)
 a=6378137;e=6.69437999014e-3;r=math.pi/180;phi=46.5*r;t=1-e*math.sin(phi)**2
 dx=a*r*math.cos(phi)/math.sqrt(t);dz=a*(1-e)*r/t**1.5
 def project(lon,lat):return ((lon+63.2)*dx,(46.5-lat)*dz)
 def poly(*rings):
  q=ogr.Geometry(ogr.wkbPolygon)
  for vertices in rings:
   ring=ogr.Geometry(ogr.wkbLinearRing)
   for x,z in vertices:ring.AddPoint_2D(x,z)
   ring.CloseRings();q.AddGeometry(ring)
  return q
 def pts(q):return ogr.CreateGeometryFromWkt('POINT (%s %s)'%q)
 rows=[]
 for i,(side,e,n,game,survey,centres,full) in enumerate(d['rows']):
  xz=project(*trans.TransformPoint(e,n)[:2]);s=poly([project(*trans.TransformPoint(e+dx,n+dy)[:2]) for dx,dy in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]])
  rows.append((i,side,xz,pts(xz),s,centres,full,game-d['legacyVisualLiftM']-survey))
 xmin=min(r[2][0] for r in rows)-15;xmax=max(r[2][0] for r in rows)+15
 zmin=min(r[2][1] for r in rows)-15;zmax=max(r[2][1] for r in rows)+15
 def inside(points):return min(x for x,_ in points)<xmax and max(x for x,_ in points)>xmin and min(z for _,z in points)<zmax and max(z for _,z in points)>zmin
 rd=packed('public/world/roads.bin.gz','road')
 assert rd[:6]==b'PEIR\0\1'
 n,=struct.unpack_from('>I',rd,6);at=10;roads=[]
 for i in range(n):
  c,f=struct.unpack_from('>HB',rd,at);at+=3
  w=(2.,2.8,3.6,4.8,6.4)[f&7]
  seq=[project(u/1e5-65,v/1e5+45) for u,v in struct.iter_unpack('>II',rd[at:at+c*8])];at+=8*c
  if not inside(seq):continue
  for j,((x,z),(u,v)) in enumerate(zip(seq,seq[1:])):
   if not inside([(x,z),(u,v)]):continue
   dx2,dz2=u-x,v-z;k=math.hypot(dx2,dz2)
   if k==0:continue
   s,t=dz2*w/k,-dx2*w/k
   q=poly([(x+s,z+t),(x-s,z-t),(u-s,v-t),(u+s,v+t)])
   roads.append((i,j,f,w,q))
 assert at==len(rd)
 pk=packed('public/world/ground/odbl/v1/parking-surfaces.bin.gz','parking')
 src=json.loads(gzip.decompress((root/'data/odbl/parking-surfaces/sources.json.gz').read_bytes()))
 map_ids={tuple(t):ids for t,ids in src['tilePieceSourceIds']}
 assert pk[:6]==b'PKG1\1\0';n,expected=struct.unpack_from('<HI',pk,6);at=12;total=0;park=[]
 def byte():
  nonlocal at
  x=pk[at];at+=1;return x
 def code():
  x=0
  for k in range(0,22,7):
   a=byte();x+=(a&127)<<k
   if a<128:return x
  raise ValueError('parking stream')
 def sc():
  q=code()
  return (q>>1)^-(q&1)
 for j in range(n):
  tx,tz,ns=struct.unpack_from('<hhH',pk,at);at+=6;ox=(tx+.5)*1024;oz=(tz+.5)*1024
  ids=map_ids[(tx,tz)];assert ns==len(ids);total+=ns
  for k in range(ns):
   material=byte()
   for band in range(2):
    for part in range(code()):
     rings=[]
     for r in range(code()):
      ring=[];x=z=0
      for i in range(code()):
       x+=sc();z+=sc()
       if band:byte()
       ring.append((ox+x*.001,oz+z*.001))
      rings.append(ring)
     if rings and inside(rings[0]):park.append((ids[k],tx,tz,band,part,poly(*rings)))
 assert at==len(pk) and total==expected
 return d,project,poly,roads,park,dx,dz
