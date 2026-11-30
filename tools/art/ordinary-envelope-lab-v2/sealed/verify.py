"""Offline lab bookkeeping and unscaled comparisons. Never launches anything."""
import argparse
from pathlib import Path
import hashlib
import json
import numpy as np
from PIL import Image

VIEWS = ('near', 'middle', 'oblique', 'wide')
ARMS = ('original', 'zero', 'inactive', 'active', 'repeat', 'restore')
CROPS = {'near': (224,225,836,416), 'middle': (403,294,677,411),
         'oblique': (414,297,675,405), 'wide': (458,317,625,392)}
WIDTH, HEIGHT = 1080, 700

def require(x, reason):
    if not x:
        raise ValueError(reason)

def decode(p):
    data = p.read_bytes()
    with Image.open(p) as im:
        require(im.format == 'PNG' and im.size == (WIDTH, HEIGHT) and im.mode in ('RGB','RGBA'), f'invalid PNG {p.name}')
        px = np.array(im.convert('RGBA'))
    return px, hashlib.sha256(data).hexdigest()

def possible_wall(triangles):
    # Conservative closed pixel boxes plus 0.10px lab rounding allowance,
    # against only the 28 physically eligible old triangles; no visibility claim.
    require(len(triangles) == 28, 'incomplete physical role roster')
    region = np.zeros((HEIGHT,WIDTH),np.bool_)
    for tri in triangles:
        arr=np.asarray(tri,dtype=np.float64)
        require(arr.shape==(3,2) and np.isfinite(arr).all(), 'bad role projection')
        lo=np.floor(np.min(arr,axis=0)-1).astype(int); hi=np.ceil(np.max(arr,axis=0)+1).astype(int)
        l,t,r,b=max(0,lo[0]),max(0,lo[1]),min(WIDTH,hi[0]),min(HEIGHT,hi[1])
        if r<=l or b<=t:continue
        ys,xs=np.mgrid[t:b,l:r]; x=xs+.5;y=ys+.5
        a,c,e=arr
        orient=(c[0]-a[0])*(e[1]-a[1])-(c[1]-a[1])*(e[0]-a[0])
        require(abs(orient)>1e-8,'edge-on role projection')
        sign=np.sign(orient)
        ok=np.ones(xs.shape,dtype=np.bool_)
        for u,v in zip(arr,np.roll(arr,-1,axis=0),strict=True):
            dx,dy=v-u
            ok &= sign*(dx*(y-u[1])-dy*(x-u[0]))>=-.60*(abs(dx)+abs(dy))
        region[t:b,l:r] |= ok
    return region

def assess(folder, names):
    receipts = json.loads((folder/'reports.json').read_text())
    results = {}
    locked = ('projection','viewMatrix','modelMatrix','eye','crop','metresPerPixelAtAim','drawCalls','triangles','raster','subjects','eligibleTriangles')
    for view in names:
        meta = receipts[view]
        require(set(meta) == set(ARMS), f'arm set {view}')
        baseline = meta['original']
        for arm, gain in zip(ARMS, [None,0,1,1,1,None], strict=True):
            r = meta[arm]
            require(r['view'] == view and r['arm'] == arm and r['gain'] == gain and r['lane'] == ('zero-carrier' if arm == 'inactive' else 'shared-role-carrier'), f'view/arm/gain/role label {view} {arm}')
            require(all(r[k] == baseline[k] for k in locked), f'view or renderer changed {view} {arm}')
        require(tuple(baseline['crop']) == CROPS[view], f'crop drift {view}')
        require(baseline['raster']['DPR'] == 1 and baseline['drawCalls'] == 3 and baseline['triangles'] == 50, f'basic lab draw contract {view}')
        arrays, sha = {}, {}
        for arm in ARMS:
            arrays[arm], sha[arm] = decode(folder/f'{view}-{arm}.png')
        old = arrays['original']
        require(all(np.array_equal(old,arrays[x]) for x in ('zero','inactive','restore')), f'original/zero/inactive/restore differ {view}')
        require(np.array_equal(arrays['active'],arrays['repeat']), f'gain-on repeat differs {view}')
        require(all(np.all(px[:,:,3] == 255) for px in arrays.values()), f'lab PNG alpha differs {view}')
        change = np.max(np.abs(arrays['active'][:,:,:3].astype(np.int16) - old[:,:,:3]), axis=2)
        whole = np.zeros((HEIGHT,WIDTH),np.bool_)
        subjects = []
        for s in baseline['subjects']:
            x0,y0,x1,y1 = s['rect']
            l,t,r,b = max(0,int(np.floor(x0))-2),max(0,int(np.floor(y0))-2),min(WIDTH,int(np.ceil(x1))+2),min(HEIGHT,int(np.ceil(y1))+2)
            whole[t:b,l:r] = True
            subjects.append({'key':s['key'], 'screenBounds':s['rect'], 'bboxRgbGt2':int(np.count_nonzero(change[t:b,l:r] > 2))})
        require(not np.count_nonzero(change[~whole]), f'outside conservative whole-building rectangles {view}')
        authorized=possible_wall(baseline['eligibleTriangles'])
        require(not np.count_nonzero(change[~authorized]), f'outside conservative eligible old wall projection {view}')
        l,t,r,b = CROPS[view]
        a, c = old[t:b,l:r,:3], arrays['active'][t:b,l:r,:3]
        spacer = np.full((b-t,7,3),[39,44,39], dtype=np.uint8)
        Image.fromarray(np.concatenate((a,spacer,c),axis=1)).save(folder/f'{view}-pair-1x.png')
        results[view] = {'scope':'detached lab control only, rectangle counts not isolated wall fragments','sha256':sha,
            'matchedRaster':baseline['raster']['samples']==4, 'mpp':baseline['metresPerPixelAtAim'],
            'wholeCanvasRgbGt2':int(np.count_nonzero(change > 2)), 'subjects':subjects}
    return results

if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('capture', type=Path)
    p.add_argument('--view', action='append', choices=VIEWS)
    args=p.parse_args()
    print(json.dumps(assess(args.capture,args.view or VIEWS),indent=2))
