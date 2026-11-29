#!/usr/bin/env python3
"""Replay the archived Dalton survey authority without writing data or photos."""
import gzip
import hashlib
import json
from pathlib import Path
import runpy

import numpy as np

folder = Path(__file__).resolve().parent
root = folder.parents[2]
receipt = json.loads((folder / 'evidence.json').read_text())
manifest = json.loads((root / 'public/world/buildings/index.json').read_text())
pack = (root / 'public/world/buildings/tiles.pack').read_bytes()
sha = lambda data: hashlib.sha256(data).hexdigest()
assert sha(pack) == receipt['originalAtlas'] == manifest['sha256']
pin = receipt['originalOwner']
tile = next(q for q in manifest['tiles'] if q['id'] == pin['tile'])
wire = pack[tile['offset']:tile['offset'] + tile['bytes']]
assert sha(wire) == pin['sha256'] == tile['sha256']
rows = json.loads(gzip.decompress(wire))['features']
assert len(rows) == tile['count']
feature = rows[pin['ordinal']]
assert len(feature['footprint']) == 31 and not feature.get('holes')

ops = runpy.run_path(str(root / 'tools/qa/roof-fit-pilot.py'))
dsm, dtm, transform, ogr = ops['open_models']()
native = receipt['heightEvidence']
left, top, right, bottom = native['nativeBox']
windows = [d.ReadAsArray(left, top, right-left, bottom-top).astype('<f4') for d in (dsm, dtm)]
assert list(windows[0].shape) == native['shape']
assert sha(b''.join(w.tobytes() for w in windows)) == native['surfaceAndGroundSha256']
x, y, z, _, _ = ops['inside_samples'](feature, dsm, dtm, transform, ogr)
assert len(z) == native['interiorRoofCells'] == 358

basis = receipt['sourceFits']
fold = (np.floor(x / 3) + 2 * np.floor(y / 3)).astype(int) % 4
held = fold == 2
assert [int((~held).sum()), int(held.sum())] == basis['sampleCounts']
q = (np.column_stack((x[held], y[held])) - basis['center']) @ np.asarray(basis['basis']).T
planes = np.asarray(basis['planes'])
prediction = (np.column_stack((np.ones(len(q)), q)) @ planes.T).min(axis=1)
bins = [0.5, 0.9, 1]
stats = np.quantile(np.abs(prediction - z[held]), bins)
assert np.allclose(stats, basis['heldResultsPureHipOnly']['fitted'], rtol=0, atol=1e-10)
print('Exact original atlas, 1 m paired window, held cell partition and fitted roof evidence confirmed.')
print('Absolute reserved-cell errors (median, p90, max; m):', np.round(stats, 6).tolist())
