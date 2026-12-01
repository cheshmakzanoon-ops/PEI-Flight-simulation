"""Anonymous original flat-cap baked material. Uses signed project physics only."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json,gzip,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
# Input is the exact retained 972-byte native position slice, represented
# losslessly as JSON to keep the reproducer independent of a running browser.
source=json.loads(Path(__file__).with_name('cap-source.json').read_bytes())
sha=lambda a:sha256(a).hexdigest()
pos=np.array(source['localPosition'],dtype='<f4')
assert pos.shape==(81,3) and sha(pos.tobytes())==source['originalCapPositionSha256']
lo,hi=source['vertexRangeHalfOpen']
assert [lo,hi]==[68460,68541] and source['role']==[1,3] and (pos[:,1]==17.5).all()
uv=pos[:,[0,2]]  # Original separately authenticated native UV is local XZ.
tri=uv.astype(float).reshape(-1,3,2)
edges=Counter(tuple(sorted((tuple(t[i]),tuple(t[(i+1)%3])))) for t in tri for i in range(3))
bounds=np.array(sorted(k for k,v in edges.items() if v==1));assert len(bounds)==29
side=bounds[:,1]-bounds[:,0];lens=np.linalg.norm(side,axis=1);along=side[lens.argmax()]/lens.max()
across=np.array([-along[1],along[0]])
width,height=256,384;origin=np.array([-6.,130.]);span=np.array([75.,108.])
z,x=np.mgrid[0:height,0:width]
pts=np.stack([origin[0]+(x+.5)*span[0]/width,origin[1]+(z+.5)*span[1]/height],-1)
U=pts@along;V=pts@across
def soft(x,a,b):
 q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
def stagger():
 a=(np.sin(.174*V+.3*np.sin(.053*U))*.50+
    np.sin(.24*V+.058*U+.2)*.32+
    np.sin(.14*U+.081*V+1.05)*.18)
 return a
dist=np.full(U.shape,np.inf);inside=np.zeros(U.shape,bool)
for a,d in zip(bounds[:,0],side):
 dz=pts-a;h=np.clip((dz*d).sum(-1)/sum(d*d),0,1)
 np.minimum(dist,np.linalg.norm(dz-h[...,None]*d,axis=-1),out=dist)
for a,b,c in tri:
 p=pts-a;m=np.column_stack((b-a,c-a));q=p@np.linalg.inv(m).T
 inside|=(q>=-1e-8).all(-1)&(q.sum(-1)<=1+1e-8)
# Uniformly padded underlying values, so unused UVs never bleed around an edge.
# Broad wear comes first; the 29-side edge behind it changes only subtle tone.
rng=np.random.default_rng(24905711)
mineral=gaussian_filter(rng.normal(0,1,U.shape),2.25)
mineral=mineral/mineral.std()
macro=(stagger()+.20*np.sin(.104*V-.143*U)) * 2.9
weather=3.1*np.tanh((U+117+.7*np.sin(V*.102))/3.85)
belt=(1-soft(dist,.35,1.61))*.90
salt=np.exp(-((U+104.5)/7.5)**2-((V-162)/12.0)**2)*2.1
reports={}
for name,base,amp,warm in [('cool-charcoal',[70,73,72],1.17,-1),('mineral-grey',[78,79,75],1.0,1),('soft-graphite',[75,78,76],.74,0)]:
 tonal=(macro+weather+salt)*amp+mineral*.48+belt
 rgb=np.rint(np.array(base)+tonal[...,None]+(.45*np.cos(.029*V)+warm*.2)[...,None]*[.85,.25,-.5])
 assert ((rgb>=55)&(rgb<=100)).all()
 rgba=np.c_[rgb.reshape(-1,3),np.full((width*height,1),255)].astype('uint8').reshape(height,width,4)
 raw=rgba.tobytes();gz=gzip.compress(raw,compresslevel=9,mtime=0)
 Path(name+'.rgba.gz').write_bytes(gz)
 preview=rgba.copy();preview[~inside,:3]=[29,32,35];Image.fromarray(preview).save(name+'-masked.png')
 stats=[]
 for a,b in [(-130,-120),(-110,-100)]:
  mm=inside&(dist>=1.85)&(U>=a)&(U<b)
  assert mm.any()
  stats.append({'bin':[a,b],'texels':int(mm.sum()),'medianRGB':np.median(rgb[mm],axis=0).tolist()})
 reports[name]={'rawSHA':sha(raw),'gzipSHA':sha(gz),'size':len(gz),'coreBins':stats}
 assert stats[1]['medianRGB'][1]-stats[0]['medianRGB'][1]>=4
meta={'scope':'Detached anonymous roof material, no claimed surveyed finish and no installed geometry','signedPhysicalCapsule':source['nativePhysicalCapsuleSha256'],'sourceVertices':[lo,hi],'sourceSliceSHA':sha(pos.tobytes()),'role':[1,3],'nEdges':len(bounds),'metresOrigin':origin.tolist(),'metresSpan':span.tolist(),'image':[width,height,4],'along':along.tolist(),'sourceOutline':bounds.tolist(),'variants':reports}
Path('MATERIAL.json').write_text(json.dumps(meta,indent=2)+'\n')
print(json.dumps(reports,indent=2))
