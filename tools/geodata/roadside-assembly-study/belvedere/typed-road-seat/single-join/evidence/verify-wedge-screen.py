"""Independent comparison of the fitted road and its one-triangle neutral notch closure."""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import numpy as np

WIDTH, HEIGHT = 1200, 760
VIEWS = ('model-190', 'model-240', 'desk-lateral')
MIN_PURE_REPLACED = (4, 24, 35)
MASK_SHA = '13f02fc61eeb10459603060b18fc7a33e82d953b75d3e3a1ea879964609a357a'  # Independent earlier homogeneous clip and box SAT algorithm.

def sha(b): return hashlib.sha256(b).hexdigest()

def masks(path, position, view, model):
    assert sha(path.read_bytes())==MASK_SHA
    spec = importlib.util.spec_from_file_location('seat_screen_mask', path)
    library = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(library)
    P, V, M = map(library.F64, (view['P'], view['V'], model))
    h = np.concatenate([position, np.ones((3,1))], axis=-1)
    variants = (
        ((h@M.T)@V.T)@P.T,
        library.explicit32(library.explicit32(h,V@M),P),
        library.explicit32(library.explicit32(library.explicit32(h,M),V),P),
        library.explicit32(h,P@V@M),
    )
    outer, inner = np.zeros((HEIGHT,WIDTH),bool), np.ones((HEIGHT,WIDTH),bool)
    for v in variants:
        assert np.all(v[:,3]>0) and np.all(np.abs(v[:,:3])<v[:,3:]), 'fixed bench triangle unexpectedly clipped'
        p = (v[:,:2]/v[:,3:]*[.5,-.5]+.5)*[WIDTH,HEIGHT]
        library.touched(outer,p)
        ab = np.roll(p,-1,axis=0)-p
        x0,x1 = int(np.floor(p[:,0].min())),int(np.ceil(p[:,0].max()))
        y0,y1 = int(np.floor(p[:,1].min())),int(np.ceil(p[:,1].max()))
        y,x=np.mgrid[y0+.5:y1,x0+.5:x1]
        one=np.ones(x.shape,bool)
        center=p.mean(axis=0)
        for a,b in zip(p,ab):
            n=np.array([-b[1],b[0]])
            n*=np.sign((center-a)@n)
            one &= (x-a[0])*n[0]+(y-a[1])*n[1] > .5*abs(n).sum()
        world=np.zeros_like(inner)
        world[y0:y1,x0:x1]=one
        inner &= world
    assert np.all(~inner|outer)
    return outer,inner

def image(path):
    b=path.read_bytes()
    assert len(b)==WIDTH*HEIGHT*4, path
    x=np.frombuffer(b,np.uint8).reshape(HEIGHT,WIDTH,4)
    assert np.all(x[:,:,3]==255), path
    return b,x

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--mask-code',required=True,type=Path)
    p.add_argument('--bank',required=True,type=Path)
    p.add_argument('--positions',required=True,type=Path,help='exact three final Float32 XYZ rows in GPU-local order')
    p.add_argument('--positions-sha',required=True)
    p.add_argument('--previous',required=True,type=Path,help='pinned Q796 neutral bench frame folder')
    p.add_argument('--new',type=Path,help='same camera neutral frame base/patch/repeat/restore folder; omit for preflight')
    a=p.parse_args()
    bank_bytes=a.bank.read_bytes()
    assert sha(bank_bytes)=='b1bfaafcbf653dd51b76b5ae3d7eace0649b0dabe81ecf388800fd7a1d83e2ca'
    bank=json.loads(bank_bytes)
    b=a.positions.read_bytes()
    assert len(b)==36 and a.positions_sha==sha(b)
    pos=np.frombuffer(b,'<f4').reshape(3,3).astype(float)
    results=[]
    for vid,view,minimum in zip(VIEWS,bank['views'],MIN_PURE_REPLACED,strict=True):
        assert vid==view['id']
        outer,inner=masks(a.mask_code,pos,view,bank['oldRoadMatrix'])
        raw,base=image(a.previous/f'{vid}-candidate.rgba')
        gray166=np.all(base[:,:,:3]==166,axis=-1)
        prospect=inner&gray166
        assert int(prospect.sum())>=minimum, f'{vid}: too few known ground pixels in geometric prospect'
        row=dict(view=vid,baseSHA=sha(raw),potentialPixelBoxes=int(outer.sum()),strictPureGroundBoxes=int(prospect.sum()),minPureGroundBoxesReplaced=minimum)
        if a.new:
            old,old_img=image(a.new/f'{vid}-base.rgba')
            patch,patch_img=image(a.new/f'{vid}-patch.rgba')
            repeat,_=image(a.new/f'{vid}-repeat.rgba')
            restore,_=image(a.new/f'{vid}-restore.rgba')
            assert old==raw==restore and np.array_equal(old_img,base), 'neutral baseline differs from pinned Q796 fit'
            assert patch==repeat, f'{vid}: repeat drift'
            difference=np.abs(patch_img[:,:,:3].astype(np.int16)-old_img[:,:,:3].astype(np.int16)).max(axis=-1)
            assert not np.any((difference>0)&~outer), f'{vid}: altered exterior pixels'
            replaced=int((prospect&np.all(patch_img[:,:,:3]==87,axis=-1)).sum())
            assert replaced>=minimum, f'{vid}: pure old ground was not restored to the 87 gray neutral road color'
            row.update(repeatRestoreAndQ796BaseExact=True,opaqueAlphaExact=True,outsideOneTriangleChanged=0,
                       pureGroundBoxesReplaced=replaced,rgbDifferences1_4_10=[int((difference>=q).sum()) for q in (1,4,10)],patchSHA=sha(patch))
        results.append(row)
    print(json.dumps(dict(scope='Neutral one-triangle bench only, never gameplay or a texture judgment',
                          run='native-frame-comparison' if a.new else 'pure-projection-preflight',
                          positionSHA=a.positions_sha,rows=results),indent=2))

if __name__=='__main__': main()
