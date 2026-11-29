"""Compare archived rays to the exact original vector used by the bundled Cover. No GIS SDK/network."""
import json, sys, gzip, math, hashlib
from pathlib import Path
from collections import Counter
import numpy as np
D,out,q,local=map(Path,sys.argv[1:5])
data=local.read_bytes();H=lambda a:hashlib.sha256(a).hexdigest()
assert H(data)==json.loads((D/'public/world/cover.json').read_text())['shorelineSourceSha256']=='b13b932509ccb4828eba54ed2753e3ad487d10c4ac9dd54f6ff188f0edfc1510'
s=json.loads(data);assert len(s['features'])==1 and s['features'][0]['properties']['PRUID']=='11'
coord=s['features'][0]['geometry'];assert coord['type']=='MultiPolygon'
phi=46.5*math.pi/180; a=6378137.;t=1.-6.69437999014e-3*math.sin(phi)**2
sx=76762.59317717305;sz=a*(math.pi/180)*(1.-6.69437999014e-3)/t**1.5
feet=lambda cc:(np.asarray(cc,dtype='d')-[[-63.2,46.5]])*[[sx,-sz]]
poly=[]
for p in coord['coordinates']:
 shell=feet(p[0]);bbox=(*np.min(shell,axis=0),*np.max(shell,axis=0))
 if (bbox[0]< -70500 and bbox[1]< 11900 and bbox[2]> -73900 and bbox[3]> 9100):
  poly.append((bbox,[feet(x) for x in p]))
assert poly
def rd(p,line):
 a,b=line[:-1],line[1:];d=b-a;t=(np.sum(d*(p-a),axis=1)/np.maximum(1e-20,np.sum(d*d,axis=1))).clip(0,1)
 return float(np.min(np.linalg.norm(a+d*t[:,None]-p,axis=1)))
def inring(p,line):
 a,b=line[:-1],line[1:];u,v=p
 cross=(a[:,1]>v)!=(b[:,1]>v)
 a,b=a[cross],b[cross];split=a[:,0]+(b[:,0]-a[:,0])*(v-a[:,1])/(b[:,1]-a[:,1])
 return int(np.count_nonzero(split>u))%2==1
def sd(xyz):
 p=np.asarray(xyz)[[0,2]]
 ds=min(rd(p,a) for bb,rings in poly for a in rings)
 inside=[inring(p,rings[0]) and not any(inring(p,a)for a in rings[1:]) for bb,rings in poly]
 return ds if any(inside) else -ds
bounds=json.loads(q.read_text())['bounds'];X,Z,R,B=bounds
ter=json.loads((D/'public/world/terrain.json').read_text());tw,th=ter['width'],ter['height']
a=gzip.decompress((D/'public/world'/ter['file']).read_bytes());assert H(a)=='661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d'
atlas=np.frombuffer(a,dtype='<i2').reshape(th,tw)
def dtm(xyz):
 x,y,z=xyz;j=int((z-Z)/(B-Z)*th);i=int((x-X)/(R-X)*tw)
 assert 0<=j<th and 0<=i<tw
 n=int(atlas[j,i])
 return n if n!=-32768 else None
def describe(array):
 return [float(np.min(array)),float(np.median(array)),float(np.max(array))] if array else []
windows=[]
for i in (0,1,2):
 r=json.loads((out/f'rays-{i}.json').read_text())
 families={}
 for name,ix in [('all',None),('quads335,336',{335,336}),('quad339',{339})]:
  rows=[v for v in r if ix is None or v['center']['crest'][0]['quad'][1] in ix]
  c=Counter();own=[];land=[]
  for v in rows:
   z=v['center'];wet=sd(z['ocean']['xyz']);own.append(wet)
   c['oceanCenterVectorLand']+=wet>0;c['oceanCenterVectorWater']+=wet<0
   if z['terrain']:
    g=z['terrain'][0];h=sd(g['xyz']);land.append(h);c['terrainCenterVectorLand']+=h>0;c['terrainCenterVectorWater']+=h<0
    c['terrainCenterOriginalDemValid']+=dtm(g['xyz']) is not None
   # Same-sign forward local screen plane mapping is convex if each ray is
   # down-facing/finite and tests strictly inside the native finite support.
   oo=[a['ocean']['xyz'] for a in v['corners'] if a['ocean'] and a['rayDY']<0 and a['domain']]
   if len(oo)==4:
    d=[sd(x) for x in oo]
    # Triangle inequality with longest adjacent edge is deliberately pessimistic:
    # every point inside the closed projected quad is within half the
    # *maximum vertex separation* of at least one vertex only for special polygons.
    # Use full diagonal, known safe bound from *each* retained vertex instead.
    sep=max(math.hypot(a[0]-b[0],a[2]-b[2])for a in oo for b in oo)
    c['oceanFullClosedPolygonVectorWetReserve075']+=min(d)+sep<=-.75
    c['oceanFullClosedPolygonVectorDryReserve075']+=max(d)-sep>=+.75
    c['oldIdealAll9AndWholeOceanVectorWetReserve075']+=v['classification'][1] and min(d)+sep<=-.75
    c['oldFullEngineeringReserveAndWholeOceanVectorWetReserve075']+=v['classification'][2] and min(d)+sep<=-.75
   if v['classification'][1] and z['terrain']:
    g=[r['terrain'][0] for r in v['all9'] if r['terrain']]
    c['all9TerrainVectorDryReserve075SameGroundY1mAndValidSignedDem']+=len(g)==9 and all(t['xyz'][1]>=1 and dtm(t['xyz']) is not None and sd(t['xyz'])>=.75 for t in g)
  families[name]={'n':len(rows),'counts':dict(c),'waterPlaneVectorSignedM':describe(own),'oldTerrainFirstHitVectorSignedM':describe(land)}
 windows.append(families)
res={'scope':'Read-only exact original StatsCan polygon from same Cover source. Sign convention positive mapped land, negative mapped water. Not contemporaneous wet/dry or height survey. Whole finite image-pixel envelope is a conservative signed-distance inequality, not native actual samples.',
 'vectorSHA256':H(data),'causalSHA256':H((out/'EGMONT-CAUSE.json').read_bytes()),'views':windows}
print(json.dumps(res,indent=2,allow_nan=False))
