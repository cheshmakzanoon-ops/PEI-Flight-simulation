#!/usr/bin/env python3
"""Check a sealed parcel against the real old game cap and a complete native terrain/surface window.
No network I/O, no fitting and no publication. A held candidate is still written to the audit.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from osgeo import gdal
from pyproj import Transformer
from scipy.ndimage import label

from case_files import Collection, digest, validate_rim

gdal.UseExceptions()
HERE = Path(__file__).resolve().parent
REGISTRATION = 'bbba504a4ad1c5ad8fc68e39f7580f6e3f6d5cc5784e4a5002da54b553f55501'

def read(path):
    return json.loads(path.read_text())

def require(test, message):
    if not test:
        raise ValueError(message)

def contract(work, row, seal):
    base = read(work/'LOCK.json')
    case = Collection.read(work/'case.json', base)
    author = read(work/'author-seal.json')
    require(digest(work/'author-seal.json') == seal, 'Author seal mismatch')
    for path, key in [('roof_model.py', 'model'), ('fit.py', 'code'), ('LOCK.json', 'lock'), ('roster.json', 'roster')]:
        require(digest(work/path) == author[key], 'Modified author input: ' + path)
    key = str(row)
    review = read(work/'batch-result.json')
    require(review['collection'] == case.identifier and review['authorSeal'] == seal,
            'Different collection or reopened author fit')
    require(row in review['blindPassed'] and review['rim'][key]['passed'], 'Held by spatial or perimeter check')
    rim = work/'rim'/key
    rim_lock = read(rim/'RIM-LOCK.json')
    validate_rim(rim_lock)
    require(rim_lock['row'] == row and rim_lock['existingFit'] == seal and read(rim/'rim-result.json')['passed'],
            'Missing as-registered perimeter decision')
    fixture = HERE/'fixtures/registration.json'
    require(digest(fixture) == REGISTRATION, 'Changed registered raster cohort')
    reg = read(fixture)
    require(reg['case'] == case.identifier and key in reg['rows'], 'No predeclared complete local raster window for this survivor')
    spec = reg['rows'][key]
    item = next(v for v in read(work/'roster.json')['rows'] if v['row'] == row)
    return spec, item, author['res'][key]['roof']

def load_grids(row, spec):
    left, top, right, bottom = spec['bounds3979']
    arrays = []
    for name in ('dtm', 'dsm'):
        path = HERE/'fixtures'/str(row)/(name+'.tif')
        require(digest(path) == spec['sha256'][name], 'Changed survey pixels: ' + name)
        ds = gdal.Open(str(path))
        require(ds is not None and ds.RasterCount == 1, 'Expected one native band')
        require(ds.GetSpatialRef().GetAuthorityCode(None) == '3979' and
                ds.GetGeoTransform() == (left, 1., 0., top, 0., -1.), 'Raster axis or native grid changed')
        a = ds.ReadAsArray()
        require(a.shape == (top-bottom, right-left) and np.isfinite(a).all() and np.min(a) > -32000,
                'Incomplete source grid')
        arrays.append(a)
    return left, top, *arrays

def distances(plan, x, y):
    inside = np.zeros(x.shape, bool)
    boundary = np.full(x.shape, np.inf)
    for (u,v), (u2,v2) in zip(plan,np.roll(plan,-1,axis=0)):
        dx,dy = u2-u,v2-v
        if dy:
            inside ^= ((v>y)!=(v2>y)) & (x < u+(y-v)*dx/dy)
        t = np.clip(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy),0,1)
        boundary = np.minimum(boundary, np.hypot(x-u-t*dx, y-v-t*dy))
    return inside,boundary

def roof(z, origin, xy):
    v = xy-origin
    s = v @ np.array([np.cos(z[0]), np.sin(z[0])])-z[2]
    t = v @ np.array([-np.sin(z[0]), np.cos(z[0])])
    return z[1]-z[3]*np.maximum(s,0)-z[4]*np.maximum(-s,0)+z[5]*t

def terrain_sampler(left, top, land):
    to_grid = Transformer.from_crs(2961,3979,always_xy=True)
    def sample(point):
        e,n = to_grid.transform(*point)
        col,row = e-left-.5,top-n-.5
        if not (0<=col<land.shape[1]-1 and 0<=row<land.shape[0]-1):
            return None
        i,j = int(col),int(row)
        a,b = col-i,row-j
        return float((land[j:j+2,i:i+2]*np.array([[(1-b)*(1-a),(1-b)*a],[b*(1-a),b*a]])).sum())
    return sample

def audit(work, row, stock_path, seal):
    spec, item, z = contract(work, row, seal)
    require(digest(stock_path) == spec['stockPacketSHA256'], 'Wrong original fitted-town mesh export')
    old = read(stock_path)
    require(old['hash'] == spec['stockFullPositionSHA256'] and old['span'] == spec['stockSpan'], 'Unexpected original owner or vertex range')
    plan = np.array(item['nativePlan'])
    origin = np.array(item['origin'])
    vertices = np.array(old['attributes']['position']).reshape(-1,3)+old['offset']
    tag = np.array(old['attributes']['topFlag'])
    require(len(vertices) == old['span'][1]-old['span'][0] and np.all(tag[:6*len(plan)]==0)
            and np.all(tag[6*len(plan):]==1) and np.ptp(vertices[tag==1,1])==0, 'Original cap is not flat')
    stock_roof = vertices[tag==1,1][0]
    left, top, land, upper = load_grids(row, spec)
    yy,xx = np.indices(land.shape)
    east,north = Transformer.from_crs(3979,2961,always_xy=True).transform((left+xx+.5).ravel(),(top-yy-.5).ravel())
    inside, distance = distances(plan,east,north)
    take = inside & (distance>=.71)  # all native DSM cells whose complete support is inside
    require(take.any(), 'No complete native surface pixels')
    actual = upper.ravel()[take]
    delta = roof(z,origin,np.c_[east[take],north[take]])-actual
    original = stock_roof-actual
    q = np.quantile(abs(delta),[.5,.9,.97,1])
    old_q = np.quantile(abs(original),[.5,.9,.97,1])
    bad = np.zeros_like(inside)
    bad[take] = abs(delta)>1.4
    groups,_ = label(bad.reshape(land.shape))
    component = int(np.max(np.bincount(groups.ravel())[1:],initial=0))
    ground = terrain_sampler(left,top,land)
    center = ground(origin)
    rim = [ground(p) for p in plan]
    covered = center is not None and None not in rim
    center_delta = abs(old['base']-center) if center is not None else None
    rim_delta = float(np.max(abs(np.array(old['rim'])-rim))) if covered else None
    clearance = float(np.min(roof(z,origin,plan)-rim)) if covered else None
    coverage = int(take.sum())/item['area']
    tests = dict(coverage=coverage>=.6, terrain=covered and center_delta<=.8 and rim_delta<=1.3 and clearance>=1.2,
                 absMedian=q[0]<=.6, p90=q[1]<=.85, component=component<4)
    return dict(sourceSHA=[spec['sha256'][n] for n in ('dtm','dsm')],cells=int(take.sum()),area=item['area'],
                areaFraction=coverage,rasterQuant=q.tolist(),oldNativeQuant=old_q.tolist(),largestBad=component,
                oldRoof=float(stock_roof),roofSpan=old['span'],stockPanelVertices=len(vertices),oldGround=old['base'],
                referenceGround=center,centerDelta=center_delta,maxPerim=rim_delta,minClear=clearance,
                check={k:bool(v) for k,v in tests.items()},passed=all(tests.values()))

def cli():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--work',type=Path,required=True);p.add_argument('--row',type=int,required=True)
    p.add_argument('--stock',type=Path,required=True);p.add_argument('--seal',required=True)
    p.add_argument('--out',type=Path,required=True)
    a=p.parse_args(); result=audit(a.work,a.row,a.stock,a.seal)
    with a.out.open('x') as f: f.write(json.dumps(result,indent=1)+'\n')
    print(f"Row {a.row}: {'supports envelope' if result['passed'] else 'HOLD'}; {result['cells']} cells; "
          f"P90 {result['oldNativeQuant'][1]:.3f} → {result['rasterQuant'][1]:.3f} m; large-error group {result['largestBad']}.")
if __name__=='__main__':cli()
