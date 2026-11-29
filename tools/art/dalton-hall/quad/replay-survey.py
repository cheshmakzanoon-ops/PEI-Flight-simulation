#!/usr/bin/env python3
"""Check the signed ground and optional ODbL source waypoint input without modifying the archive."""
import argparse
import hashlib
import json
from pathlib import Path
import runpy

from osgeo import ogr

p = argparse.ArgumentParser(description=__doc__)
p.add_argument('--osm', type=Path, help='exact Geofabrik snapshot listed in the pedestrian subset')
a = p.parse_args()

here = Path(__file__).resolve().parent
root = here.parents[3]
ground = json.loads((here / 'ground.json').read_text())
stored = (here / 'ground.f32').read_bytes()
H = lambda x: hashlib.sha256(x).hexdigest()
assert H(stored) == ground['dtmHash']
provider = runpy.run_path(str(root / 'tools/qa/roof-fit-pilot.py'))
_, terrain, _, _ = provider['open_models']()
x, y, right, bottom = ground['originalIndex']
exact = terrain.ReadAsArray(x, y, right-x, bottom-y).astype('<f4')
assert list(exact.shape) == ground['size']
assert exact.tobytes() == stored
print('Exact official 95×88 ground crop and archived Float32 values confirmed.')
if a.osm:
    ogr.UseExceptions()
    w = json.loads((root / 'data/odbl/dalton-heritage-quad/ways.json').read_text())
    assert H(a.osm.read_bytes()) == w['sha256'] and w['license'] == 'ODbL 1.0'
    source = ogr.Open(str(a.osm))
    lines = source.GetLayerByName('lines')
    lines.SetSpatialFilterRect(-63.13985, 46.2557, -63.13765, 46.25742)
    lines.SetAttributeFilter("highway IN ('footway', 'steps')")
    expected = {v['id']: v for v in w['ways']}
    seen = set()
    for v in lines:
        i = v.GetField('osm_id')
        if i not in expected:
            continue
        d = expected[i]
        assert [list(p[:2]) for p in v.GetGeometryRef().GetPoints()] == d['original']
        assert v.GetField('highway') == d['type']
        if d['type'] == 'footway':
            assert v.GetField('other_tags') is None
        else:
            assert d['id'] == '1568692024' and v.GetField('other_tags') == '"incline"=>"up"'
        seen.add(i)
    assert seen == set(expected)
    print('Four original unclassified footways and the signed stair run confirmed.')
