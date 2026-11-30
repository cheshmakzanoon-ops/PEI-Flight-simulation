"""Analytic frontal P/V footprint only; not native sampler, terrain, or appearance."""
import sys,json,math,importlib.util
from pathlib import Path
import numpy as np
sys.dont_write_bytecode=True
sp=importlib.util.spec_from_file_location('make',Path(__file__).with_name('make-lod.py'))
m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
p=Path(sys.argv[1]);b=p.read_bytes();assert m.H(b)==m.SOURCE
j,buf=m.parse(b);prim=j['meshes'][0]['primitives']
src=[];f=.5*760/math.tan(math.radians(53)*.5)
for i,n in enumerate((0,1)):
 q=prim[n]['attributes'];u=m.UV(j,buf,q['TEXCOORD_0'])
 a=j['accessors'][q['POSITION']];t=np.frombuffer(m.buffer(j,buf,a['bufferView']),'<f4').astype('f8').reshape(-1,3,3)
 assert len(u)==len(t)
 dx=t[:,1]-t[:,0];dy=t[:,2]-t[:,0];sx=np.linalg.norm(dx,axis=1)
 skew=(dx*dy).sum(axis=1)/sx;sy=np.linalg.norm(dy-skew[:,None]*dx/sx[:,None],axis=1)
 assert (sx>0).all() and (sy>0).all()
 J=np.stack((np.c_[sx,np.zeros(len(sx))],np.c_[skew,sy]),axis=1)
 U=(u[:,1:]-u[:,:1])*([1536,1188]if i==0 else [770,498])
 S=np.linalg.svd(np.linalg.solve(J,U),compute_uv=False);assert S.min()>27
 src.append({'material':n,'coveredOriginalTriangles':len(t),'actualSourceTexelPerMetreSingularRange':[float(S.min()),float(S.max())],
   'modeledFaceOnNominal':[{'distanceM':d,'metresPerPixel':d/f,'sourceTexelsPerPixel':[float(S.min()*d/f),float(S.max()*d/f)],
    'fullAssetMipRange':[math.log2(float(S.min()*d/f)),math.log2(float(S.max()*d/f))],
    'derivativeAssetMipRange':[math.log2(float(S.min()*d/f))-1,math.log2(float(S.max()*d/f))-1]}for d in (100,250,500)]})
print(json.dumps({'scope':'Analytic illustrated center-field face-on footprint at FOV53/V760, no raster, arbitrary screen-DPR or real art guarantee.',
 'projectionFocalFactorPx':f,'materials':src},indent=2))
