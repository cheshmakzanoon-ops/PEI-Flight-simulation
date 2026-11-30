"""Independent-per-parent road interpolation, actual V9 pixel scale and dry UV bound."""
from pathlib import Path
from hashlib import sha256
from collections import Counter
import gzip,json,numpy as np,sys
Q,I,V,C=map(Path,sys.argv[1:5])
H=lambda x:sha256(x).hexdigest()
fit=json.loads(Path('FIT.json').read_text()); ctx=json.loads((Q/'adaptive/DETACHED-CONTEXT.json').read_bytes())
ad=json.loads((Q/'adaptive/ADAPTIVE-BLEND-ROAD.json').read_bytes()); old=json.loads((Q/'custody/SIGNED-OWNERS.json').read_bytes())
r=old['owners']['road'];rV=json.loads(V.read_bytes())
assert H(V.read_bytes())==fit['v9'] and rV['host']['phases'][0]['lanes'][0]['lane']=='road'
def get(k,t,ch):
 b=(I/('road-'+k+'.bin')).read_bytes();assert H(b)==r['lanes'][k]['sha256'];return np.frombuffer(b,t).reshape(-1,ch)
org=np.array(ctx['worldOriginInPrivateReplayOnly']); M=np.array(ctx['rotation'])
POS=(get('position','<f4',3)+np.asarray(r['matrix'][12:15],dtype='d')-org)@M
RGB=get('color','<f4',3)
N=get('normal','<f4',3);Edge=get('roadSurface','i1',2)
oldF=np.column_stack((POS,RGB,N,Edge.reshape(-1,2))).reshape(-1,3,11)
mat=lambda q:np.column_stack((q[:,0],q[:,2],np.ones(len(q))))
fe=[]
for i in range(638,646):
 f=oldF[i];assert np.all(f[:,10]==64);b=np.linalg.inv(mat(f).T)
 fe.append({'originalTriangle':i,'m':b,'coefficientsY':f[:,1]@b,'coefficientsRGB':f[:,3:6].T@b,
 'coefficientsNormal':f[:,6:9].T@b,'coefficientsSNORM':np.clip(f[:,9:11].T/127,-1,1)@b,
 'n':0,'core':0,'maxHeightLoweringM':0.,'maxRGBSourceError':0.})
for t in np.array(ad['vertices']).reshape(-1,3,6):
 z=mat(t)
 g=[f for f in fe if (z@f['m'].T).min()>=-2e-9];assert len(g)==1
 f=g[0];lo=z@f['coefficientsY']-t[:,1];rgb=abs(z@f['coefficientsRGB'].T-t[:,3:6]).max()
 f['n']+=1;f['core']+=int(t[:,2].min()>=-15-1e-8 and t[:,2].max()<=15+1e-8)
 f['maxHeightLoweringM']=max(f['maxHeightLoweringM'],lo.max());f['maxRGBSourceError']=max(f['maxRGBSourceError'],rgb)
 assert lo.min()>=-2e-8 and rgb<1e-7
for f in fe:
 del f['m'];assert f['n']>0
 for k,v in f.items():
    if isinstance(v,np.ndarray):f[k]=v.tolist()
assert [f['originalTriangle']for f in fe if f['core']]==[640,641,642,643]

cover=json.loads((C/'public/world/cover.json').read_bytes())
b=(C/'public/world'/cover['file']).read_bytes()
assert H(b)==cover['compressedSha256']=='46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863'
raster=np.frombuffer(gzip.decompress(b),'u1').reshape(cover['height'],cover['width'],2)
def arm(P,Q):
 t=np.array(P);xz=np.array(Q);return np.linalg.solve(t.T,xz)
UVs=[]
for x in fit['pieces']:
 if x['sign']==0:continue
 g=fit['ground'][str(x['facet'])];q=np.array(g['xyz'])
 for ring in x['rings']:
  t=mat(np.column_stack((np.array(ring)[:,0],np.zeros(len(ring)),np.array(ring)[:,1])))
  UVs.append(t@arm(mat(q).T,np.array(g['uv'])))
uv=np.vstack(UVs)
# Pixel centers at (i+.5)/size. Closed full bilinear contributors plus one
# extra texel in each direction, not nearest class, real drainage or cover.
uv*=np.array([cover['width'],cover['height']]);uv-=.5
u0,v0=np.floor(uv.min(0)).astype('i')-1
u1,v1=np.ceil(uv.max(0)).astype('i')+1
G=raster[v0:v1+1,u0:u1+1]
assert G[:,:,1].min()==255
pv=np.array(rV['visual']['pose']); mm=pv[:16].reshape(4,4,order='F')@pv[16:].reshape(4,4,order='F')
sizes=[]
for i,item in enumerate(fit['sides']):
 f=np.array(item['rail']);s=item['sign']
 for z,w in zip(item['guideZ'],item['width']):
  x,y=np.interp(z,f[:,2],f[:,0]),np.interp(z,f[:,2],f[:,1])
  def project(x,y,z):
   Q=np.array([x,y,z])@M.T+org;p=mm@np.r_[Q,1.];return (p[:2]/p[3]+1)*[600,380]
  # The y offset here is deliberately held fixed for width only (top-view
  # width aperture); vertical axis measured separately at the same XY.
  width=np.linalg.norm(project(x,y,z)-project(x+s*w,y,z))
  rise=np.linalg.norm(project(x,y,z)-project(x,y-.037,z))
  sizes.append({'side':s,'stationM':z,'horizontalWidthPx':width,'37mmLipPx':rise})
print(json.dumps(dict(scope='Current V9 actual saved P/V as a pre-occlusion aperture, old geometric/P/UV/color only, no art/device.',
 v9=fit['v9'],cover=dict(bytes=H(b),texelClosedBounds=[int(k)for k in [u0,v0,u1,v1]],signedDryMinimum=int(G[:,:,1].min()),classLabelNotInferred=True),
 rootVirtualRoad=dict(wholeAdaptiveEightFaces=fe,coreFaces=[640,641,642,643],
 changedYMaxM=max(f['maxHeightLoweringM']for f in fe),coreTriangles=sum(f['core']for f in fe),tailsUnchangedOriginalPlane=[[-44,-39],[35,47]],
 qualifier='Q750 stores XYZRGB only; old linear drive-edge SNORM interpolants must remain explicit in any new VAO.'),
 actualV9ProjectionWidth=sizes),indent=2))
