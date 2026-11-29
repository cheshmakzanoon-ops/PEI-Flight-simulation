#!/usr/bin/env python3
"""Grade real renderer raw files against the original unpadded signed projective receiver, not a screen bounding box."""
import importlib,json,sys
from pathlib import Path
from hashlib import sha256
import numpy as np
from PIL import Image
t=Path(__file__).resolve().parent.parent;sys.path[:0]=[str(t/'source'),str(t/'native')]
from geometry import Geometry
pr=importlib.import_module('project-support')
raw,geo=map(Path,sys.argv[1:3]);sha=lambda x:sha256(x).hexdigest();data=(raw/'receipt.json').read_bytes();r=json.loads(data);z=r['actual'];state=z['state']
assert r['passed'] and not r['errors'] and state['mode']=='flight' and state['view']=='Chase' and state['status']=='flying' and state['measured'] and state['site']=='kings-fields'
g=Geometry(geo,'24d1fcb1c2835fb79378d66ab60a5e59c53f7a763514e182519983d3879fb500')
assert np.allclose(z['world'],np.array([[1,0,0,g.O[0]],[0,1,0,g.O[1]],[0,0,1,g.O[2]],[0,0,0,1]]).flatten(order='F'),rtol=0,atol=1e-10)
def read(n):
 b=(raw/(n+'.png')).read_bytes();a=np.asarray(Image.open(raw/(n+'.png')).convert('RGBA'));s=z[n] if n=='actual' else z[n]['image'];assert sha(b)==s['png'] and sha(a.tobytes())==s['rgba'];return a
old,actual,new=map(read,('oldImg','actual','newImg'));assert np.array_equal(actual,new) and actual.shape==(640,1080,4)
d=abs(old.astype(np.int16)-actual);delta=d[:,:,:3].max(axis=2);pts=np.argwhere(delta>0)
inside=pr.support(pr.project(g.old+g.O,z['V'],z['P'],z['size']),pts)
if not inside.all():inside[~inside]=pr.support(pr.project(g.C+g.O,z['V'],z['P'],z['size']),pts[~inside])
a,b=z['oldImg'],z['newImg'];assert a['draws']==b['draws'] and a['queueSHA']==b['queueSHA'] and b['triangles']-a['triangles']==5542
assert not d[:,:,3].any() and inside.all() and int((delta>2).sum())==z['strong']>=500 and len(pts)==z['pixelDelta']
errs=[]
for f in z['actualGear']:
 assert f['status']=='stopped' and f['notice']=='Terrain contact';e=abs(f['body']-f['nativeRay']-1.4);assert e<1e-9;errs.append(e)
report={'nativeReceiptSHA256':sha(data),'case':r['case'],'normalFlightSeconds':state['time'],'actualRGB':len(pts),'over2':int((delta>2).sum()),'maxChannel':int(d.max()),'outsideActualWorldFaces':int((~inside).sum()),'alphaChanges':int((d[:,:,3]!=0).sum()),'draws':a['draws'],'addedTriangles':5542,'largestThreeGearErrorMetres':max(errs)}
if r['case']=='post-low':
 f=r['faultEnd'];v=r['heldCanvas'];assert f['mode']=='crash' and f['state']['held']
 assert f['before']==f['flight'] and f['post']['time']>f['before']['time'] and f['post']['notice']=='Terrain contact' and not f['state']['cohort']
 ar=[np.asarray(Image.open(raw/(s+'.png')).convert('RGBA')) for s in ('before-loss','held-canvas')]
 assert np.array_equal(*ar) and sha(ar[0].tobytes())==v['before']==v['after'] and v['drawsBefore']==v['drawsAfter']
 report['heldBeforePaint']=True
if r['case']=='high':
 s=r['stockAfterExactSourceReappeared'];assert s['status']=='flying' and not s['cohort'] and not s['measured'] and not s['held'];report['noMidflightReactivation']=True
print(json.dumps(report,indent=2))
