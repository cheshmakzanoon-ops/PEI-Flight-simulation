"""Compact exact source attribute witness, not a reconstituted entire flight."""
from pathlib import Path
from hashlib import sha256
import argparse,json
import numpy as np
from PIL import Image
K=('old','raw','baseOnly');R=('role','settled')
H=lambda b:sha256(b).hexdigest()

def build(raw,data):
    arrays={}
    for j,f in enumerate(data['frames']):
        def load(name):
            p=raw/str(j)/(name+'.png');a=p.read_bytes();im=np.asarray(Image.open(p).convert('RGBA'))
            k=f['reads'][name];assert H(a)==k['pngSHA256'] and H(im.tobytes())==k['topDownSHA256'] and H(im[::-1].tobytes())==k['nativeRGBAFromBottom']
            return im.reshape(-1,4)
        colors={k:load(k)for k in K}
        marks={f'{q}{i}':load(f'{q}A{i}')[:,:3].astype('i2')-load(f'{q}B{i}')[:,:3].astype('i2')for q in R for i in range(2)}
        band=np.logical_or(*(np.any(marks['role'+str(i)],axis=1)for i in range(2)))
        assert all(not np.any(x[~band]!=colors['old'][~band])for x in colors.values())
        arrays[f'{j}-index']=np.flatnonzero(band).astype('<u4')
        for k,x in colors.items():arrays[f'{j}-{k}']=x[band]
        for k,x in marks.items():arrays[f'{j}-{k}']=x[band].astype('<i2')
    return arrays

def check(data,z):
    keys=set()
    for j,f in enumerate(data['frames']):
        def get(k):
            q=f'{j}-{k}';keys.add(q);return z[q]
        inds=get('index');assert inds.dtype==np.dtype('<u4') and np.all(inds[1:]>inds[:-1])and np.all(inds<1200*760)
        v=[get(k)for k in K];w=[get('role'+str(i))for i in range(2)];t=[get('settled'+str(i))for i in range(2)]
        assert all(x.shape==(len(inds),4)and x.dtype==np.uint8 for x in v)
        assert all(x.shape==(len(inds),3)and x.dtype==np.dtype('<i2')for x in w+t)
        assert all(np.array_equal(x[:,3],v[0][:,3])for x in v)
        assert all(np.all(x[:,0]>=0)and np.all(x[:,1]<=0)and np.all(x[:,2]>=0)and np.all(np.abs(x)<=255)for x in w+t)
        A,B=(np.any(x,axis=1)for x in w);U,V=(np.any(x,axis=1)for x in t)
        assert (A|B).all()and not (U&~A).any()and not (V&~B).any()
        assert [int(U.sum()),int(V.sum())]==f['readySettledNativeSupport']
        assert all(not np.any(x[~(U|V)]!=v[0][~(U|V)])for x in v)
        print(f"{f['progress']:.3f}m: {len(inds):,} exact original-role pixels, settled {U.sum():,}/{V.sum():,}")
    assert set(z.files if isinstance(z,np.lib.npyio.NpzFile) else z)==keys
    print('Scoped signed endpoints and local colour samples verified; no exclusive-cause or repair claim.')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('receipt',type=Path);p.add_argument('archive',type=Path);p.add_argument('--raw',type=Path);a=p.parse_args()
    assert H(a.receipt.read_bytes())=='4b08306896c6c27c507e0f4f9a593e6ff4918d66d5353a877c58b2f4566d7552'
    R0=json.loads(a.receipt.read_bytes());assert R0['complete']and not R0['errors']and len(R0['frames'])==2
    if a.raw:
        values=build(a.raw,R0)
        if not a.archive.exists():np.savez_compressed(a.archive,**values)
        else:
            with np.load(a.archive,allow_pickle=False)as z:
                assert set(values)==set(z.files)and all(np.array_equal(z[k],v)for k,v in values.items())
    with np.load(a.archive,allow_pickle=False)as z:check(R0,z)
