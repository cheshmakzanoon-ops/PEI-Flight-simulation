"""Bind actual emitted local Float32 X/Z back into historical native EPSG2961."""
import argparse,json,math,os,subprocess
from hashlib import sha256
from pathlib import Path
import numpy as np

H=lambda p:sha256(p.read_bytes()).hexdigest()
GEOM='2c10739d33e083ef35563249bf84b3be534a67d0dcc2aa72b2ca58eab0bb85f7'
RAW='9694208c2f6a2e77f7bd78dccc32a3a6d5146f4d12b80bb34748ddb2fa0722b7'
WKT='6f15a566bdf98f65f06c99fc8877fe2a4b7fe4a2ebeb17238b8923a8ca673a40'
p=argparse.ArgumentParser(description=__doc__)
for x in ('geometry','node','browser','native','wkt','out'):p.add_argument(x,type=Path)
a=p.parse_args()
assert H(a.geometry)==GEOM and H(a.native)==RAW
assert sha256(a.wkt.read_text().rstrip('\n').encode()).hexdigest()==WKT
J=lambda p:json.loads(p.read_bytes())
match=lambda x:next(z for z in J(x)['rows']if z['tile']=='q130333' and z['ordinal']==39)
n,b=match(a.node),match(a.browser);q=J(a.geometry);old=J(a.native)
assert n['attributes']==b['attributes'] and n['flatY']==b['flatY']==14.618598937988281
assert all(f['seal']['attributes']==b['attributes'] and f['sourceWorld']==b['world'] for f in old['frames'])
assert q['oldWorldOrigin']==b['world'][12:15] and b['world'][:12]==[1,0,0,0,0,1,0,0,0,0,1,0]
az=6378137.;e2=6.69437999014e-3;rad=math.pi/180;f=46.5*rad;d=1-e2*math.sin(f)**2
lon_scale=76762.59317717305;lat_scale=az*(1-e2)*rad/d**1.5
ox,oy,oz=q['oldWorldOrigin']
loc=q['emittedVerticesLocalF32'];keys=sorted(loc)
assert len(keys)==len(q['nativeVertexXY'])
s=[]
for k in keys:
    x,y,z=loc[k]
    assert [x,y,z]==np.asarray([x,y,z],dtype='<f4').astype(float).tolist()
    s.append([-63.2+(ox+x)/lon_scale,46.5-(oz+z)/lat_scale])
t=subprocess.run(['gdaltransform','-s_srs','EPSG:4326','-t_srs','EPSG:2961'],
    input=''.join(f'{x:.17g} {y:.17g}\n'for x,y in s),check=True,text=True,capture_output=True,
    env={**os.environ,'PROJ_NETWORK':'OFF'})
actual=[list(map(float,l.split()[:2])) for l in t.stdout.splitlines()]
assert len(actual)==len(keys)
E=dict(zip(keys,actual));v=max(float(np.abs(np.asarray(E[k])-q['nativeVertexXY'][k]).max())for k in keys)
if v>.002:raise ValueError('emitted float32 position exceeds frozen historical registration bound')
out={'scope':'Actual emitted float32 X/Z with exact browser origin reprojected using original local game georeference and offline GDAL. No held values.',
     'geometrySHA256':GEOM,'nativeStockSHA256':RAW,'literalOldCapY':b['flatY'],'exactBrowserOriginalSHA256':H(a.browser),
     'literalNodeSameAttributeBaselineSHA256':H(a.node),'WKT':WKT,
     'authority':'EPSG2961/CGVD2013','gameGeoMetresPerLongitude':lon_scale,'gameGeoMetresPerLatitude':lat_scale,
     'nativeOldWorldOrigin':q['oldWorldOrigin'],'actualF32NativeVerticesXY':E,'intendedToActualComponentAbsM':v}
with a.out.open('x')as f:json.dump(out,f,indent=2,allow_nan=False);f.write('\n')
print(json.dumps({'vertices':len(keys),'maximumActualReprojectionDeltaM':v,'sha256':H(a.out)}))
