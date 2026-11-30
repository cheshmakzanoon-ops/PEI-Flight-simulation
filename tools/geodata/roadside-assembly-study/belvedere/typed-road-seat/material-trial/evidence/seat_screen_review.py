"""Closed projected support, no source-filter or full-game appearance claim."""
import importlib.util
import numpy as np

MIN=(4,24,35)

def scoring(root,output,lock):
    place=root/'seat-screen-mask.py'
    spec=importlib.util.spec_from_file_location('seat_screen_mask',place)
    lib=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(lib)
    pos=np.frombuffer((root/'triangle.position').read_bytes(),'<f4').reshape(1,3,3)
    M=lib.F64(lock['oldRoadMatrix'])
    rows=[]
    for p,n in zip(lock['views'],MIN,strict=True):
        s=np.zeros((760,1200),bool)
        lib.sheet(s,pos,lib.F64(p['P']),lib.F64(p['V']),M)
        assert int(s.sum())>=n
        xs=[]
        for k in ('base','patch','repeat','restore'):
            raw=(output/f"{p['id']}-{k}.rgba").read_bytes()
            assert len(raw)==760*1200*4
            xs.append(np.frombuffer(raw,np.uint8).reshape(760,1200,4))
        a,b,re,restore=xs
        assert np.array_equal(a,restore) and np.array_equal(b,re) and all((x[...,3]==255).all()for x in xs)
        dif=np.abs(a[...,:3].astype(np.int16)-b[...,:3].astype(np.int16)).max(axis=-1)
        assert not np.any((dif>0)&~s),p['id']
        wasFloor=np.all(a[...,:3]==166,axis=-1)
        wasReplaced=s&wasFloor&(dif>=6)
        assert int(wasReplaced.sum())>=n,p['id']
        rows.append(dict(view=p['id'],fullyNeutralReceiverPixelsChangedDelta6=int(wasReplaced.sum()),
                         support=int(s.sum()),exterior=0,minimum=n,
                         changedRGB=[int((dif>=k).sum())for k in (1,4,10)]))
    return dict(scope='Signed neutral receiver under original road material, not whole game or sampled-asphalt proof',views=rows)
