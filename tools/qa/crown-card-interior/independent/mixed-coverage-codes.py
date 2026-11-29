"""Resolve *counts*, without asserting equality of covered sample positions.
All old raw role response differences are retained as literal diagnostics.
"""
import sys,json
from pathlib import Path
from PIL import Image
import numpy as np


def count_shadow(d):
    # The fixture marker accidentally reuses a DoubleSide clone for both
    # renderer passes. Color of each visible mark was blended twice. The
    # exact attenuation is (1-.33)^2, with RGBA8 rounding after each blend.
    # This diagnostic is allowed to locate projected geometric samples;
    # it is not proof that original transparent sample alpha was doubled.
    # Per visible sample, marker difference falls in [140,142].
    a=np.abs(d)
    out=np.full(a.shape[:2],255,np.uint8)
    for n in range(5):
        low=n*140//4;hi=(n*142+3)//4
        ok=((low<=a)&(a<=hi)).all(2)
        assert not (ok & (out!=255)).any()
        out[ok]=n
    return out


def counts_through_shadow(d, s):
    # Ground/opaque role endpoint contribution 255 or, when the independently
    # marked original transparent shadow covers it, 170 or 171. Four samples
    # rounded into one code. Do not guess for overlapping possible counts.
    a=np.abs(d)
    out=np.zeros(a.shape[:2],np.uint8)
    for free in range(5):
        for covered in range(5-free):
            low=(free*255+covered*170)//4
            hi=(free*255+covered*171+3)//4
            ok=((low<=a)&(a<=hi)).all(2)&(s>=covered)&(free<=4-s.astype('i2'))
            out[ok]|=1<<(free+covered)
    return out


def compare(a,b,s0,s1):
    lv,rv=counts_through_shadow(a,s0),counts_through_shadow(b,s1)
    maybe=(lv==0)|(rv==0)|((lv&(lv-1))!=0)|((rv&(rv-1))!=0)
    raw=(a!=b).any(2)
    disjoint=(lv&rv)==0
    # Preserve raw byte drift as its own observation, never use tolerance as coverage consent.
    return {'rawDeltaDifferent':int(raw.sum()),'peakRawDeltaDifference':int(abs(a-b).max()),
      'unassignedPixels':int(maybe.sum()),'unassignedWithRawDifference':int((raw&maybe).sum()),
      'conclusiveCoverageCountMismatch':int((~maybe&disjoint).sum()),
      'nonemptyMaskDifference':int((((a!=0).any(2))!=((b!=0).any(2))).sum()),
      'fullOpposedMaskDifference':int((((a==[255,-255,255]).all(2))!=((b==[255,-255,255]).all(2))).sum())}


def main():
    p=Path(sys.argv[1]);out=[]
    for st in json.loads((p/'receipt.json').read_bytes())['poses']:
        q=p/st['name'];k=q.name
        if not (q/'oldRoot2A.png').is_file():continue
        def r(n):return np.asarray(Image.open(q/(n+'.png')).convert('RGBA'))[:,:,:3].astype('i2')
        def d(n):return r(n+'A')-r(n+'B')
        sa=count_shadow(d('shadowold'));sb=count_shadow(d('shadowlive'))
        shadow={'unknown':int(((sa==255)|(sb==255)).sum()),'countMismatch':int(((sa!=sb)&(sa!=255)&(sb!=255)).sum()),
            'rawDeltaDifferent':int((d('shadowold')!=d('shadowlive')).any(2).sum()),
            'peakRawDeltaDifference':int(abs(d('shadowold')-d('shadowlive')).max())}
        pairs=[('Root2','oldRoot2','liveRoot2')]+[(j,j+'old',j+'live')for j in ('ground','far','front','wing','behind')if(q/(j+'oldA.png')).is_file()]
        out.append(dict(key=k,shadow=shadow,controls={name:compare(d(a),d(b),sa,sb) for name,a,b in pairs}))
    print(json.dumps({'scope':'Native 4-sample resolved *counts*; no per-sample permutation proof. 0.33 exact original fixture shadow and component-rounding code bounds, non-authoritative where counts cannot be decoded. Raw bytes preserved.',
    'shadowMarkerIsDoubleSidedDiagnosticNotOriginalOpacity':True,'rows':out},indent=2,allow_nan=False))
if __name__=='__main__':main()
