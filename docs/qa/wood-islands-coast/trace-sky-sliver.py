"""Trace only the observed original sky component into the unchanged ocean plane."""
from pathlib import Path
import gzip,hashlib,json,sys
import numpy as np
from PIL import Image
root,repo=map(Path,sys.argv[1:])
s=json.loads(root.read_text())['windows'][0]
def image(k):
 n=s['images'][k];p=root.parent/n['file']
 assert hashlib.sha256(p.read_bytes()).hexdigest()==n['sha256']
 return np.asarray(Image.open(p).convert('RGB'),np.int16)
a,b=(image(n)for n in ['skyA','skyB'])
D=np.array([227,34,107])-np.array([23,177,237]);d=(a-b)*4
k=np.full(a.shape[:2],-1,np.int8)
for i in range(5):k[(abs(d-i*D)<=4).all(2)]=i
assert k.min()>=0
h,w=k.shape
Y,X=np.where(k>0);m=s['record']['original']['water']['uniforms']
model,V,P=(np.array(m[z],float).reshape(4,4,order='F')for z in ['modelMatrix','viewMatrix','projectionMatrix'])
inv=np.linalg.inv(P@V)
eye=np.linalg.inv(V)[:,3];eye/=eye[3]
samples=repo/'public/world';T=json.loads((samples/'terrain.json').read_text());cover=json.loads((samples/'cover.json').read_text())
wire=(samples/'cover.bin.gz').read_bytes()
assert hashlib.sha256(wire).hexdigest()==cover['compressedSha256']
raw=np.frombuffer(gzip.decompress(wire),np.uint8).reshape(cover['height'],cover['width'],2)
wc,hc=cover['width'],cover['height']
lon0,lat0=-63.2,46.5
import re
g=(repo/'src/sim/geo.ts').read_text()
if 'lon: -63.2' not in g and 'lon:-63.2' not in g:lon0,lat0=map(float,re.search(r'lon:\s*(-[\d.]+),\s*lat:\s*([\d.]+)',g).groups())
scale=[76762.59317717305,111161.08375388647]
lonl,latb,lonr,latt=T['bounds']; left,top=(lonl-lon0)*scale[0],(lat0-latt)*scale[1]
sx,sz=(lonr-lonl)*scale[0],(latt-latb)*scale[1]
def xy(dx,dy):
 q=inv@np.array([2*(X+dx)/w-1,1-2*(Y+dy)/h,np.zeros(len(X)),np.ones(len(X))])
 q=(q/q[3:4]).T
 f=(model[1,3]-eye[1])/(q[:,1]-eye[1])
 assert (f>0).all()
 return eye[None,:]+f[:,None]*(q-eye[None,:])
def zone(p):
 a=np.clip((p[:,0]-left)/sx*wc-.5,0,wc-1)
 b=np.clip((p[:,2]-top)/sz*hc-.5,0,hc-1)
 i,j=np.floor(a).astype(int),np.floor(b).astype(int);dx=a-i;dy=b-j
 cs=np.array([raw[j,i,1],raw[j,i+1,1],raw[j+1,i,1],raw[j+1,i+1,1]],int)
 g=cs[0]*(1-dx)*(1-dy)+cs[1]*dx*(1-dy)+cs[2]*(1-dx)*dy+cs[3]*dx*dy
 return (g-128)*2,np.stack([i,j],axis=1),cs
def cell(a):
 return sorted({tuple(map(int,i))for i in a})
cent=xy(.5,.5);gd,grid,cs=zone(cent)
four=[zone(xy(a,b))[0]for a,b in [(0,0),(0,1),(1,0),(1,1)]]
l=[float(np.min(x))for x in four];r=[float(np.max(x))for x in four]
ps={'worldOceanPlaneY':model[1,3],'worldXZMins':cent[:,[0,2]].min(0).tolist(),'worldXZMaxes':cent[:,[0,2]].max(0).tolist(),
    'observedSkyClassHistogram':np.bincount(k[k>0],minlength=5).tolist(),
    'wholeObservedContributorCells':cell(grid),'metricBilinearSignedDistanceStats':np.quantile(gd,[0,.01,.1,.5,.9,.99,1]).tolist(),
    'fourPixelCornerWideMinMax':[min(l),max(r)],'tapCodes':cell(cs.T),'worldAtlasOrigin':[left,top,sx,sz],
    'hypotheticalRoundedSeaCodesHistogram':dict(zip(*[list(map(int,p))for p in np.unique(np.rint(gd/2).astype(int),return_counts=True)]))}


# Cause check restricted to the 142 pure observed pixel centres (not estimated
# physical MSAA positions). Use received P and the known regular plane topology.
def native_positions(role):
 item=s['wire'][role];raw=(root.parent/item['file']).read_bytes()
 assert len(raw)==item['bytes'] and hashlib.sha256(raw).hexdigest()==item['sha256']
 p=np.frombuffer(raw,'<f4').reshape(-1,3).astype(float)
 matrix=np.asarray(s['record']['original'][role]['uniforms']['modelMatrix']).reshape(4,4,order='F')
 return (matrix@np.c_[p,np.ones(len(p))].T).T[:,:3]
land=native_positions('terrain');assert land.shape==(12769,3)
old=native_positions('curtain').reshape(-1,3,3)
abcd=np.array([(i+j*113,i+j*113+1,i+(j+1)*113+1,i+(j+1)*113)
               for j in range(112)for i in range(112)])
im=np.stack([abcd[:,[0,3,1]],abcd[:,[3,2,1]]],axis=1).reshape(-1,3)
land_tri=land[im]
pure=k[Y,X]==4
out=[];done=[]
def vectors(tri):return tri[:,0],tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]
def hits(direction,parts,two=False):
 a,edge1,edge2=parts
 d=direction/np.linalg.norm(direction)
 pp=np.cross(d,edge2);det=np.sum(edge1*pp,axis=1)
 ok=(abs(det)>1e-10) if two else det>1e-10
 safe=np.where(ok,det,1.)
 diff=eye[:3]-a;b=np.sum(diff*pp,axis=1)/safe
 cq=np.cross(diff,edge1);c=(cq@d)/safe
 dep=np.sum(edge2*cq,axis=1)/safe
 ok&=(b>=-1e-8)&(c>=-1e-8)&(b+c<=1+1e-8)&(dep>0)
 idx=np.where(ok)[0]
 if not len(idx):return None
 ni=idx[np.argmin(dep[idx])]
 return ni,eye[:3]+dep[ni]*d
L=vectors(land_tri);C=vectors(old)
for point in cent[pure,:3]:
 q=point-eye[:3];land_hit=hits(q,L)
 assert land_hit is not None
 face,pos=land_hit;out.append(face);done.append(pos)
 assert hits(q,C,True) is None
done=np.array(done);g0,_,_=zone(done);g1,_,_=zone(cent[pure,:3])
assert len(done)==142 and len(set(out))==1 and (g0<0).all() and (g1>=0).all()
ps['packedSurfaceIntersections']={'pureSkyCenters':len(done),'allPackedTriangleCpuIndex':int(out[0]),
                  'oldGroundIntersectionYs':[float(done[:,1].min()),float(done[:,1].max())],
                  'oldCoverOnGround':[float(g0.min()),float(g0.max())],
                  'oldCoverOnFartherStockSea':[float(g1.min()),float(g1.max())],
                  'anyOldNativeCurtainHitOnPureSkyCenters':False,
                  'limits':'Actual old F32 native P camera matrices and exact shipped signed cover; regular E layout reconstructed. Center rays are not per-sample native raster data.'}
print(json.dumps(ps,indent=2))
