#!/usr/bin/env python3
"""Independently score paired original/candidate images from the synthetic chart.
The native artifact adapter names arms only; it does not score renderer metadata,
full individual MSAA assignments, actual source equality, or parallax by itself.
"""
from hashlib import sha256
from pathlib import Path
import numpy as np

FRAME_SHAPE = (760,1200,4)
OPPOSE = np.array([255,-255,255],dtype='i2')


def demand(v,msg):
    if not bool(v):
        raise ValueError(msg)


def load_rgba(path, png_sha, rgba_sha):
    from PIL import Image
    p=Path(path)
    demand(sha256(p.read_bytes()).hexdigest()==png_sha, f'unexpected PNG at {p.name}')
    with Image.open(p)as im:
        a=np.asarray(im.convert('RGBA'))
    demand(a.shape==FRAME_SHAPE and sha256(a.tobytes()).hexdigest()==rgba_sha,
           f'unexpected true visual bytes at {p.name}')
    return a


def diff(a,b):
    demand(a.shape==b.shape==FRAME_SHAPE and a.dtype==b.dtype==np.uint8,'wrong actual native shape')
    return a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')


def pair(a,b):
    d=diff(a,b)
    demand(np.all(d*np.sign(OPPOSE)>=0),'unsigned/contaminated old-owner palette')
    return np.any(d!=0,axis=2),np.all(d==OPPOSE,axis=2),d


def check_frame(kind,arm,original_two_old_endpoints,visible_two_candidate_endpoints,control_pairs,
                independently_projected_old_card,guarded_negatives=()):
    """Check frame signals, not selected influence crop or apparent reset UI.

    Args expect already hashed true native PNG/RGBA images. Each protected
    control receives actual opposed two-arm endpoint proof. Each guarded_negatives
    item may give either global stock exactness or actual affected callback scope:
    (name, raw flag-arm image, admitted boolean old-pixel expected influence or None).
    Positive full endpoint colour comes from participating opaque contributions,
    but unmodified sample geometry/depth still needs actual program/sentinel proof.
    """
    m,b,o=arm['new'],arm['old'],arm['off']
    old_alpha=b[:,:,3]
    for f in [*arm.values(),*original_two_old_endpoints,*visible_two_candidate_endpoints,
              *(x for vs in control_pairs.values()for x in vs)]:
        demand(f.shape==FRAME_SHAPE and f.dtype==np.uint8 and np.array_equal(f[:,:,3],old_alpha),'alpha/vp scope mismatch')
    demand(np.array_equal(b,o)and np.array_equal(b,arm['restored'])
        and np.array_equal(m,arm['again']),'old null/restored or live repeated pixels unequal')
    d=np.max(np.abs(diff(m,b)),axis=2);rgb=d>0;strong=d>2
    before,full,gd=pair(*original_two_old_endpoints);after,af,ga=pair(*visible_two_candidate_endpoints)
    demand(np.array_equal(gd,ga),'actual opposed native source coverage response changed')
    P=independently_projected_old_card
    demand(P.dtype==np.bool_ and P.shape==old_alpha.shape and (before&~P).sum()==0,'padded/falsely marked source authority')
    for name,x in [('RGB outside old marker',rgb&~before),('RGB outside literal old projection',rgb&~P)]:
        demand(not x.any(),name)
    report={'actualChanged':int(rgb.sum()),'strongGT2':int(strong.sum()),'originalSignedAny':int(before.sum()),
            'originalSignedFull':int(full.sum()),'originalFullStrong':int((strong&full).sum()),
            'oldCandidateSupportIdentical':bool(np.array_equal(before,after)and np.array_equal(full,af)),
            'scopeExterior':0,'controls':{},'refusals':{}}
    demands={'calibration-center':400,'lateral-left':180,'lateral-right':180}
    if kind in demands:
        demand(report['strongGT2']>=demands[kind],f'{kind}: optical evidence too small')
    for name,(ra,rb) in control_pairs.items():
        _,true,_=pair(ra,rb)
        demand(true.any(),f'{name}: no originally visible positive protected control')
        demand(not (true&rgb).any(),f'{name}: original fully protected pixels changed')
        report['controls'][name]=int(true.sum())
    for name,shown,chief in guarded_negatives:
        demand(shown.dtype==np.uint8 and shown.shape==FRAME_SHAPE and np.array_equal(shown[:,:,3],old_alpha),f'{name}: alpha scope')
        if chief is not None:
            covered=chief
            demand(covered.dtype==np.bool_ and covered.shape==old_alpha.shape
                   and (covered&rgb).any(),f'{name}: no actual candidate intrusion to veto')
        else:
            covered=np.ones_like(P)
            demand(rgb.any(),f'{name}: no successful original candidate for negative comparison')
        demand(np.array_equal(shown[covered],b[covered]),f'{name}: rejected pixels did not return to original RGB(A)')
        report['refusals'][name]=int((covered&rgb).sum())
    return report
