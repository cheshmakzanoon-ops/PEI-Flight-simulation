"""Independently score already-captured Elmira studio images; no renderer or image inputs outside archive."""
import base64
from hashlib import sha256
from itertools import product
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image

A, V = map(Path, sys.argv[1:3])
D=A/'raw'
h=lambda data:sha256(data).hexdigest()
rec=json.loads((D/'receipt.json').read_bytes())
raw=P=(A/'vendor/runtime/elmira.generated.ts').read_text()
packet=json.loads(P.split('export const ELMIRA_PACKET=',1)[1].split(' as const;',1)[0])
upper=np.frombuffer(base64.b64decode(packet['upper']['position'],validate=True),dtype='<f4').reshape(-1,3).astype(float)
assert upper.shape==(126,3) and len(packet['origin'])==3
seam=upper[108:]
matrix=lambda m:np.reshape(np.asarray(m,float),(4,4),order='F')
def physical_poly_masks(q,i):
    W,H,ms=(q['viewer'][k] for k in ('w','h','ms')); assert (W,H,ms)==(1044,336,4)
    M=matrix(q['captured'][i]['world'])
    expected_M=np.eye(4); expected_M[:3,3]=packet['origin']
    assert np.array_equal(M,expected_M)
    assert np.array_equal(np.reshape(q['captured'][i]['position'], (-1,3)),seam)
    p=matrix(q['vp']['p']); v=matrix(q['vp']['v'])
    g=(p@(v@M)@np.concatenate([seam,np.ones((len(seam),1))],axis=1).T).T
    assert np.all(g[:,3]>np.abs(g[:,2]))
    sx,sy=W/4,H/2
    screen=g[:,:2]/g[:,3,None]*[sx,-sy]+[sx,sy]
    Y,X=np.indices((H,W//2),dtype=float)
    centre=np.stack((X+.5,Y+.5),axis=2)
    # Closed-square-vs-triangle separating axis theorem, no screen padding.
    covered=np.zeros_like(Y,bool)
    checked=[]
    for tri in screen[3:].reshape(5,3,2):
        axes=np.concatenate((np.eye(2),np.roll(tri,-1,axis=0)-tri),axis=0)
        axes[2:]=axes[2:,::-1]*[-1,1]
        on=np.ones_like(covered)
        for axis in axes:
            centres=centre@axis
            proj=tri@axis
            reach=.5*np.abs(axis).sum()
            on &= (centres+reach>=proj.min())&(centres-reach<=proj.max())
        covered |= on
        checked.append(int(on.sum()))
    return covered, checked

rows=[]
frozen=('track','joinery')
for tag,bound in zip(frozen,(20,120)):
    S=D/tag
    sealed=next(r for r in rec['rows'] if r['pose']==tag)
    split=json.loads((S/'unexamined.json').read_bytes())
    ctr=json.loads((S/'physical-control.json').read_bytes())
    shots=split.pop('shots')
    assert split==ctr and split['pose']==tag
    assert len(split['captured'])==2
    rgba={}; png={}
    for k in ('old','next','A','B','off','restore'):
        bytes_=(S/f'{k}.png').read_bytes()
        assert base64.b64decode(shots[k].split(',',1)[1],validate=True)==bytes_
        png[k]=h(bytes_)
        assert png[k]==sealed['bufferSHA256s'][k]
        a=np.asarray(Image.open(S/f'{k}.png').convert('RGBA'),dtype=np.int16)
        assert a.shape==(336,1044,4)
        rgba[k]=a
    assert (V/f'1120-{tag}.png').read_bytes()==(S/'old.png').read_bytes()
    assert np.array_equal(rgba['old'],rgba['off']) and np.array_equal(rgba['restore'],rgba['old'])
    assert all(np.array_equal(data[:,:,3],rgba['old'][:,:,3]) for data in rgba.values())
    scores=[]
    for i in range(2):
        sat,per=physical_poly_masks(ctr,i)
        r=lambda k:rgba[k][:,i*522:(i+1)*522,:3]
        role=(r('A')-r('B'))*[1,-1,1]
        assert 0<=role.min()<=role.max()<=255
        anyS=np.any(role>0,axis=2)
        fullS=np.all(role==255,axis=2)
        delta=r('next')-r('old')
        absd=np.max(np.abs(delta),axis=2)
        changed=absd>0;strong=(absd>2)&fullS
        assert strong.sum()>=bound
        assert not np.any(anyS&~sat) and not np.any(changed&~sat) and not np.any(changed&~anyS)
        args=(int(anyS.sum()),int(fullS.sum()),int(changed.sum()),int(strong.sum()),int(absd.max()))
        axis=('nativeSignedAny','nativeSignedPure','changed','strongFullyCovered','maximumRGBCodeStep')
        old_check=sealed['arms'][i]; assert all(old_check[k]==v for k,v in zip(axis,args))
        y,x=np.nonzero(strong)
        scores.append(dict(zip(axis,args))|{
            'independentClosedPixels':int(sat.sum()),
            'perPhysicalTriangleClosedPixels':per,
            'signedOutsideClosed':0,'changedOutsideSigned':0,'changedOutsideClosed':0,
            'fullyChangedBoxXYXY':[int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1],
        })
    rows.append({'pose':tag,'studioV1PngExact':True,'shotBufferPngSHA256':png,'scissorHalfSize':[522,336],'allOriginalAlphaExact':True,'arms':scores})
res={
    'sourceNativeReceiptSHA256':h((D/'receipt.json').read_bytes()),
    'shaderSHA256':h((A/'src/monitor.ts').read_bytes()),
    'upperOriginalMeasuredP_SHA256':h(upper[:108].astype('<f4').tobytes()),
    'closureP_SHA256':h(seam.astype('<f4').tobytes()),
    'rows':rows,
    'scope':'Exact source five inherited unindexed vertical closure faces 1..5 of six, tracked against both original body arms. No native images other than fixed 1120×700 CSS / DPR1; actual output canvas 1044×336, 4×. No gameplay.',
    'pass':True,
}
print(json.dumps(res,indent=2))
