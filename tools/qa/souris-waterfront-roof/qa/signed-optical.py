"""Build/check archived sparse actual opposed colours of the original roof witness."""
from pathlib import Path
from hashlib import sha256
import argparse, json
import numpy as np
from PIL import Image
from capture import footprint,WIDTH,HEIGHT

H=lambda b:sha256(b).hexdigest()
def authority(raw,source):
    r=json.loads(raw.read_bytes());b=json.loads(source.read_bytes())
    if not r['complete'] or not r['everyApertureVisible'] or r['errors'] or r['route']!='souris-waterfront-pass' or len(r['frames'])!=3:
        raise ValueError('expected complete ordinary stock-only Souris record')
    s=next(q for q in b['rows']if q['tile']=='q130333' and q['ordinal']==39)
    for f in r['frames']:
        if f['sourceWorld']!=s['world'] or f['seal']['attributes']!=s['attributes'] or f['begin']!={'id':'start','trusted':True}:
            raise ValueError('changed exact original owner, attributes or route')
    return r,s

def build(o,R,s):
    data={}
    for i,f in enumerate(R['frames']):
        def read(n):
            path=o/f'{i}-{n}.png';p=path.read_bytes();q=Image.open(path).convert('RGBA')
            assert q.size==(WIDTH,HEIGHT) and H(p)==f['reads'][n]['png'] and H(q.tobytes())==f['reads'][n]['RGBA']
            return np.asarray(q)
        original=read('old');a,b=read('A'),read('B');restore=read('restore')
        assert np.array_equal(original,restore) and all(np.array_equal(x[:,:,3],original[:,:,3])for x in [a,b])
        v=a.reshape(-1,4)[:,:3].astype('i2')-b.reshape(-1,4)[:,:3].astype('i2')
        mask=np.any(v,axis=1);inds=np.flatnonzero(mask).astype('<u4')
        data[f'{i}-index']=inds;data[f'{i}-delta']=v[mask].astype('<i2')
        data[f'{i}-originalRGB']=original.reshape(-1,4)[mask,:3]
    return data

def check(R,s,data):
    assert set(data)=={f'{i}-{k}'for i in range(3)for k in ('index','delta','originalRGB')}
    for i,f in enumerate(R['frames']):
        ids,d,rgb=(data[f'{i}-{k}'] for k in ('index','delta','originalRGB'))
        assert ids.dtype==np.dtype('<u4') and ids.ndim==1 and np.all(ids[1:]>ids[:-1]) and np.all(ids<WIDTH*HEIGHT)
        assert d.dtype==np.dtype('<i2') and d.shape==(len(ids),3) and rgb.dtype==np.uint8 and rgb.shape==(len(ids),3)
        assert np.all(np.any(d,axis=1)) and np.all(d[:,0]>=0) and np.all(d[:,1]<=0) and np.all(d[:,2]>=0) and np.all(np.abs(d)<=255)
        assert all(v==f['reads']['old']['queue']for v in [x['queue']for x in f['reads'].values()])
        assert f['reads']['old']==f['reads']['restore']
        assert int(np.all(d==[255,-255,255],axis=1).sum())==f['fullyCovered'] and len(ids)==f['roofPixels']
        within=footprint(f,s['triangles']).ravel()
        assert np.all(within[ids])
        print(f"{f['f']['time']:.3f}s : {len(ids)} old visible / {f['fullyCovered']} fully signed / 0 exterior")
    print('Verified original roof scope. Does not recover the rest of the frame or test a new historical model.')

if __name__=='__main__':
    x=argparse.ArgumentParser(description=__doc__);x.add_argument('receipt',type=Path);x.add_argument('source',type=Path)
    x.add_argument('archive',type=Path);x.add_argument('--raw',type=Path)
    a=x.parse_args();r,s=authority(a.receipt,a.source)
    if a.raw:
        data=build(a.raw,r,s)
        if not a.archive.exists():np.savez_compressed(a.archive,**data)
        else:
            with np.load(a.archive,allow_pickle=False)as old:
                assert all(np.array_equal(data[k],old[k])for k in data) and set(data)==set(old.files)
    with np.load(a.archive,allow_pickle=False)as d:check(r,s,d)
