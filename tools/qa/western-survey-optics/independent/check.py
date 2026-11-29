#!/usr/bin/env python3
"""CPU-only analytical supplement to the original West matched HOLD."""
import hashlib
import io
import json
import pathlib
import platform
import subprocess
import sys
from collections import Counter

import numpy as np
from PIL import Image

SIZE = (1080, 700)
W, H = SIZE
RAW_SHA = '67b35abc5b849ad7135a2f67d86fe439337e4681fb3d7e6920a07539ac983470'
PRELOCK = '6dccb89f47ccf04241dd8b466bc0e7534511f530731ee51fefbfdf676ad0a3cd'
RUNTIME_MANIFEST = '2e86489c691ab5248a1c96f27227ee6e0925301ad0d3b30bbeb2960132ad308b'
POST_SCORE_MANIFEST = '4c88b95cceca77124706c7e5950ef59d8504a2adfc08cbe084caa281cfa55712'
SOURCE_SCORE_VERSION = '13.0.0'
TARGET_CELLS = [7183, 7184, 7295, 7296, 7297, 7408, 7409, 7410]
CLIP = np.array([(1,0,0,1),(-1,0,0,1),(0,1,0,1),(0,-1,0,1),(0,0,1,1),(0,0,-1,1)])
# Calls only Pillow, with the *same exact* encoded preprojected polygon list in each env.
PIL_HELPER = r"""
import hashlib,json,pathlib,platform,sys
import PIL
from PIL import Image, ImageDraw, _imaging
p = json.load(sys.stdin)
a = Image.new('1', tuple(p['size']))
b = ImageDraw.Draw(a)
for row in p['polygons']:
    b.polygon([tuple(xy) for xy in row], fill=1)
print(json.dumps({'python':platform.python_version(),'pillow':PIL.__version__,
 'pillowBinarySHA256':hashlib.sha256(pathlib.Path(_imaging.__file__).read_bytes()).hexdigest()}),flush=True)
sys.stdout.buffer.write(a.convert('L').tobytes())
"""

sha = lambda b: hashlib.sha256(b).hexdigest()
def pin(root, name, digest, length=None):
    assert pathlib.Path(name).name == name
    b = (root / name).read_bytes()
    assert sha(b) == digest and (length is None or len(b) == length), name
    return b

def input_array(root, desc, dtype, cols):
    return np.frombuffer(pin(root, desc['file'], desc['sha256'], desc['bytes']), dtype).reshape(-1, cols)

def mesh(root, spec):
    p = input_array(root, spec['p'], '<f4', 3)
    u = input_array(root, spec['uv'], '<f4', 2)
    e = input_array(root, spec['i'], '<u2', 3)
    assert len(p) == len(u) == spec['vertices'] and len(e) == spec['tri']
    assert np.isfinite(p).all() and np.isfinite(u).all() and int(e.max()) < len(p)
    return p, u, e

def png(root, spec):
    b = pin(root, spec['asset'], spec['pngSHA256'])
    a = np.asarray(Image.open(io.BytesIO(b)).convert('RGBA'))
    assert a.shape == (H, W, 4) and sha(a[::-1].tobytes()) == spec['hash']
    return a

def sequence(frame):
    proof = frame['actualDraw']
    active, old, restored = [proof[q+'All'] for q in ['active','old','restored']]
    k = proof['spot']
    assert all([j for j,d in enumerate(q) if d['selected']]==[k] for q in [active, old, restored])
    assert active == restored and active[:k] + active[k+1:] == old[:k] + old[k+1:]
    assert active[k] == proof['active'] and old[k] == proof['old']
    assert active[k]['key'] == old[k]['key'] == 'drawElements'
    assert active[k]['args'] == [4,80682,5123,0] and old[k]['args'] == [4,75264,5123,0]
    assert active[k]['program'] == old[k]['program'] and active[k]['vao'] != old[k]['vao']
    assert proof['sourceAndGPUExactLanes'] == ['position:f32x3','uv:f32x2','index:u16']
    assert proof['surveyLight'] is False
    a, b, c = [frame[q]['stats'] for q in ('ordinary','stock','restored')]
    assert a == c and a[0] == b[0] == len(active) == len(old) == 1 + proof['peers']
    assert a[1] - b[1] == 1806
    return proof['peers']

def Hclip(ps):
    ps = list(ps)
    for n in CLIP:
        if not ps: break
        out = []
        for a,b in zip([ps[-1]]+ps[:-1], ps):
            u,v = np.dot(a,n), np.dot(b,n)
            if (u >= 0) != (v >= 0): out.append(a + (b-a) * (u/(u-v)))
            if v >= 0: out.append(b)
        ps = out
    return np.array(ps)

def projected(h, triangles):
    for row in triangles:
        p = Hclip(h[list(row)])
        if len(p) < 3: continue
        assert np.all(p[:,3] > 0)
        v = p[:,:2] / p[:,3,None]
        xy = np.column_stack(((v[:,0]+1)*W/2,(1-v[:,1])*H/2))
        yield row, xy

def binary_hash(mask):
    return sha(mask.astype('u1').tobytes())

def image_draw(polygons, runtime):
    incoming = json.dumps({'size': SIZE, 'polygons':[p.tolist() for p in polygons]}, separators=(',',':')).encode()
    raw = subprocess.run([runtime, '-B','-c', PIL_HELPER],check=True,input=incoming,capture_output=True).stdout
    env, mask = raw.split(b'\n', 1)
    assert len(mask) == W*H
    px = np.frombuffer(mask, 'u1').reshape(H, W)
    assert ((px==0)|(px==255)).all()
    return json.loads(env), binary_hash(px > 0), sha(incoming), px > 0

def expanded(mask):
    pad = np.pad(mask, 2)
    return np.logical_or.reduce([pad[y:y+H,x:x+W] for x in range(5) for y in range(5)])

def signed_area(v):
    z = np.roll(v,-1,axis=0)
    return np.sum(v[:,0]*z[:,1] - v[:,1]*z[:,0])/2

def rays_mask(polygons, half):
    """Independent closed rectangle/convex-polygon SAT or centre test (half=0)."""
    result = np.zeros((H,W), bool)
    for v in polygons:
        vlo, vhi = v.min(axis=0), v.max(axis=0)
        mn = np.maximum([0,0], np.ceil(vlo-.5-half-1e-9).astype(int))
        mx = np.minimum([W-1,H-1], np.floor(vhi-.5+half+1e-9).astype(int))
        if (mn>mx).any(): continue
        area = signed_area(v)
        if abs(area)<1e-12: continue
        edge = np.roll(v,-1,axis=0)-v
        n = np.column_stack((-edge[:,1],edge[:,0])) * (1 if area>0 else -1)
        xx,yy = np.meshgrid(np.arange(mn[0],mx[0]+1)+.5,np.arange(mn[1],mx[1]+1)+.5)
        yes = np.ones(xx.shape,bool)
        for ni,vi in zip(n,v):
            b = np.dot(ni,vi) - half*np.abs(ni).sum() - 1e-9
            yes &= ni[0]*xx + ni[1]*yy >= b
        result[mn[1]:mx[1]+1,mn[0]:mx[0]+1] |= yes
    return result

def bounded(poly, x, y):
    """Geometric clipping to exactly one physical pixel, in local pixel coordinates."""
    p = poly - np.array([x,y])
    for n,b in (([1,0],0),([-1,0],-1),([0,1],0),([0,-1],-1)):
        out = []
        for a,c in zip(p,np.roll(p,-1,axis=0)):
            t,u = a@n-b,c@n-b
            if t >= 0: out.append(a)
            if (t>=0) != (u>=0): out.append(a+(c-a)*(t/(t-u)))
        if not out: return None
        p = np.asarray(out)
    return p

def nominal_witness(faces, x, y):
    result = []
    for e, v in faces:
        vv = bounded(v,x,y)
        if vv is None or abs(signed_area(vv)) <= 1e-12: continue
        z = np.roll(vv,-1,axis=0)-vv
        p = np.array([.625,.875]) - vv
        side = z[:,0]*p[:,1] - z[:,1]*p[:,0]
        result.append({'indices':[int(i) for i in e], 'pixelOverlapArea':float(abs(signed_area(vv))),
                       'positiveAreaPolygonXYWithinPixel':vv.tolist(),
                       'illustrativeSampleXY_625_875Inside':bool((side>=-1e-12).all() or (side<=1e-12).all())})
    return result

def shader_math(p, cols, profile):
    P,V,M = cols
    Q = np.c_[p,np.ones(len(p))].T
    if profile=='f64': return ((P@V@M)@Q).T
    Pf,Vf,Mf = [m.astype('f4') for m in cols]
    if profile=='three-f32-modelview': return (Pf@((V@M).astype('f4')@Q.astype('f4'))).T
    if profile=='f32-fused-cpu-pvm': return (((P@V)@M).astype('f4')@Q.astype('f4')).T
    if profile=='f32-right-associated': return (Pf@(Vf@(Mf@Q.astype('f4')))).T
    assert profile=='f32-left-pv'
    return ((Pf@Vf)@(Mf@Q.astype('f4'))).T

def tags(e, p, grid):
    m = p[e].astype('f8').mean(axis=1)
    j = np.searchsorted(grid[0,:,0], m[:,0])-1
    k = np.searchsorted(grid[:,0,2], m[:,2])-1
    assert ((j>=0)&(j<112)&(k>=0)&(k<112)).all()
    return j+112*k

def audit(root, frame, comparison):
    cut, d = frame['cut'], frame['d']
    assert cut <= d < cut+8 and frame['diag']['active']==['7-8','7-9'] and frame['diag']['refined']==91
    old,new = [mesh(root, frame['geometry'][k]) for k in ('old','measured')]
    assert len(old[0])==12769 and len(new[0])==14098
    assert all(v.tobytes()==u[:len(v)].tobytes() for v,u in zip(old[:2],new[:2]))
    peer_draws = sequence(frame)
    act,base,rep,end = [png(root,frame[k]) for k in ('ordinary','stock','repeat','restored')]
    assert (act==rep).all() and (act==end).all()
    dalpha = int((act[:,:,3]!=base[:,:,3]).sum())
    delta = np.abs(act[:,:,:3].astype('i2') - base[:,:,:3].astype('i2')).max(axis=2)
    co,cn = [Counter(map(tuple,q[2])) for q in (old,new)]
    altered = [list((a-b).elements()) for a,b in ((co,cn),(cn,co))]
    assert list(map(len,altered)) == [156,1962]
    cols = [np.array(frame['baseline'][k]).reshape(4,4,order='F') for k in ('projection','camera','model')]
    grid = old[0].reshape(113,113,3)
    target = [q[2][np.isin(tags(q[2],q[0],grid),TARGET_CELLS)] for q in (old,new)]
    assert list(map(len,target)) == [16,256]
    driver = []
    physics = []
    for profile in ['f64','three-f32-modelview','f32-fused-cpu-pvm','f32-right-associated','f32-left-pv']:
        hh = [shader_math(q[0],cols,profile) for q in (old,new)]
        outer = [list(projected(h, t)) for h,t in zip(hh,altered)]
        inner = [v for h,t in zip(hh,target) for _,v in projected(h,t)]
        if profile=='f64': driver=outer
        physics.append((rays_mask([v for q in outer for _,v in q],.5), rays_mask(inner,0)))
    unpadded = np.logical_or.reduce([x[0] for x in physics])
    robust = np.logical_and.reduce([x[1] for x in physics])
    polys = [v for q in driver for _,v in q]
    modes = []
    for runtime in [sys.executable] + ([comparison] if comparison else []):
        env, digest, inputs, primitive = image_draw(polys,runtime)
        exclude = (delta>0)&~expanded(primitive)
        exceptions = []
        for y,x in np.argwhere(exclude):
            near = np.argwhere(primitive)
            dist = int(np.abs(near-[y,x]).max(axis=1).min())
            exceptions.append({'xy':[int(x),int(y)], 'activeRGBA':act[y,x].tolist(), 'retainedOldRGBA':base[y,x].tolist(),
              'maxAbsRGB':int(delta[y,x]), 'nearestFormalStampChebyshevPx':dist,
              'physicallyCoveredByNominalF64':bool(physics[0][0][y,x]), 'nominalF64OldTriangleWitnesses':nominal_witness(driver[0],x,y),
              'nominalF64ActiveTriangleWitnesses':nominal_witness(driver[1],x,y)})
        modes.append({**env,'sourceFormalEnvironment':env['pillow']==SOURCE_SCORE_VERSION,
           'projectedPolygonInputSHA256':inputs,'preDilationMaskSHA256':digest,'dilatedMaskPixels':int(expanded(primitive).sum()),
           'formalExterior':exceptions})
    assert len({x['projectedPolygonInputSHA256'] for x in modes})==1
    formal = [i for i in modes if i['sourceFormalEnvironment']]
    if formal:
        expected = [[780,360]] if cut==300 else []
        assert all([x['xy'] for x in row['formalExterior']]==expected for row in formal)
    return {'distanceM':d,'timeSimSeconds':frame['time'],'changedAll':int(np.count_nonzero(delta)),
        'alphaChanged':dalpha,'exactRGBARepeatAndRestore':True,'drawDelta':0,'triangleDelta':1806,
        'unchangedPairedPeerDraws':peer_draws,'unpaddedNominalF64Exterior':int(((delta>0)&~physics[0][0]).sum()),
        'unpaddedAnyAssociationExterior':int(((delta>0)&~unpadded).sum()),'robustTargetCentres':int(robust.sum()),
        'robustTargetApertureStrongAtLeast4':int(((delta>=4)&robust).sum()),
        'formalRasterEnvironmentVariants':modes, 'nativeInputs':{**frame['geometry'],
          'arms':{key:{attr:frame[key][attr] for attr in ('asset','pngSHA256','hash')}
                  for key in ('ordinary','stock','repeat','restored')},
          'exactMatricesAndEpochSHA256':sha(json.dumps(frame['baseline'],separators=(',',':')).encode())}}

def main(argv):
    root = pathlib.Path(argv[1])
    comparison = argv[2] if len(argv)==3 else None
    assert __debug__ and len(argv) in (2,3)
    r = json.loads(pin(root,'receipt.json',RAW_SHA))['routes']['west-signed-rise-audit']
    assert not r['errors'] and set(r['frames'])=={'300','650'}
    assert r['reliefTransport'] == [
      ['v1/index.json',200,48378,'b459c10444b85a4b7fa33a7a0ccfbf6fa63162e5db4a6344dd08b9b72831dbf0'],
      ['v1/relief-03.pack',200,535813,'b4acdaffe61cc1d0bd60af225535d1209921cb57797d3e6631c12ac36cf2c87d']]
    out={'scope':'After-the-fact CPU supplement; original West matched HOLD is immutable.',
         'sceneOwnership':'Same-tile geometric possibility only, never actual sample ownership or foremost scene receiver. Illustrative .625/.875 is not an asserted driver pattern.',
         'nativeRawReceiptSHA256':RAW_SHA,'prelockSHA256':PRELOCK,'runSourceManifestSHA256':RUNTIME_MANIFEST,
         'postCaptureScorerManifestSHA256':POST_SCORE_MANIFEST,
         'projectionEnvironment':{'python':platform.python_version(),'numpy':np.__version__},
         'cuts':{k:audit(root,r['frames'][k],comparison) for k in ['300','650']}}
    print(json.dumps(out,indent=2))
if __name__=='__main__': main(sys.argv)
