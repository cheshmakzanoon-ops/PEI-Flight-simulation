#!/usr/bin/env python3
"""Convert an accepted native EPSG:2961 roof envelope into game-local planes. Does not create scenery."""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from pyproj import Transformer

from grade import audit, contract, load_grids, read, require, terrain_sampler

def bake(work, row, stock, seal):
    result = audit(work,row,stock,seal)
    require(result['passed'], 'Raster/grade HOLD: do not bake an apparently plausible roof')
    spec, item, values = contract(work,row,seal)
    left,top,land,_ = load_grids(row,spec)
    sample = terrain_sampler(left,top,land)
    corners = item['nativePlan']
    ground = [sample(point) for point in corners]
    center = np.array(read(stock)['c'])
    origin = np.array(item['origin'])
    datum = result['referenceGround']

    # Exact project() scale, metres from (-63.2,46.5); this is not a UTM approximation.
    rad = math.pi/180
    c = math.cos(46.5*rad)
    w = 1-.00669437999014*math.sin(46.5*rad)**2
    mx = 6378137*rad*c/math.sqrt(w)
    my = 6378137*rad*(1-.00669437999014)/w**1.5
    transform = Transformer.from_crs(4326,2961,always_xy=True)
    def native(game):
        return np.asarray(transform.transform(-63.2+game[0]/mx,46.5-game[1]/my))

    ref = native(center)-origin
    jac = np.stack([native(center+axis*.5)-native(center-axis*.5) for axis in np.eye(2)],1)
    angle,height,offset,positive,negative,drift = values
    normal = np.array([math.cos(angle),math.sin(angle)])
    along = np.array([-normal[1],normal[0]])
    planes = []
    for intercept,slope in [(height+positive*offset,-positive*normal+drift*along),
                            (height-negative*offset,negative*normal+drift*along)]:
        planes.append([float(intercept+slope@ref-datum),*(slope@jac).tolist()])
    geo = np.array(item['source']['footprint'])
    projected = np.c_[(geo[:,0]+63.2)*mx,(46.5-geo[:,1])*my]
    errors = []
    for game,point in zip(projected,corners):
        by_game = datum+min(p[0]+np.asarray(p[1:])@(game-center) for p in planes)
        v = np.asarray(point)-origin
        side = v@normal-offset
        by_source = height-positive*max(side,0)-negative*max(-side,0)+drift*(v@along)
        errors.append(by_game-by_source)
    error = max(map(abs,errors))
    require(error<.0001, 'Plane conversion no longer conserves measured corner heights')
    return dict(datum=datum,planes=planes,grade=ground,expected=center.tolist(),positionErrorM=error)

def cli():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--work',type=Path,required=True);p.add_argument('--row',type=int,required=True)
    p.add_argument('--stock',type=Path,required=True);p.add_argument('--seal',required=True);p.add_argument('--out',required=True,type=Path)
    a=p.parse_args();result=bake(a.work,a.row,a.stock,a.seal)
    with a.out.open('x') as f:f.write(json.dumps(result,indent=1)+'\n')
    print(f"Registered row {a.row}: {len(result['planes'])} planes, conversion error {result['positionErrorM']:.3g} m. Not a runtime mount.")
if __name__=='__main__':cli()
