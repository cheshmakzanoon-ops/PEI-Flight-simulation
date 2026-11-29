"""Compare an upper-roof survey support envelope to stock road/walk geometry."""
import argparse
import hashlib
import json
from pathlib import Path
from pyproj import Transformer
from shapely.geometry import Polygon, box
from shapely.ops import transform, unary_union

parser = argparse.ArgumentParser()
parser.add_argument('scene', type=Path)
parser.add_argument('cells', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
source = json.loads(args.scene.read_text())
data = json.loads(args.cells.read_text())
assert data['association']['crsEPSG'] == 2961
assert source['sourceHash'] == {'road': '72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1', 'walk': 'e2dce7c86c4b5cd45ea45fb92ed89c2ae504306e4349e1291e627a669630e384', 'terrain': '661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d', 'cover': 'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9'}
assert hashlib.sha256(args.cells.read_bytes()).hexdigest() == '422f502954aa10a87059d73369c043dcf5d867c90c0f1fb207598a5dd7067750'
assert len(data['cells']) == 16
assert sum(r['firstReturnCount'] for r in data['cells']) == 57
assert len(source['roads']) == 57 and len(source['walk']) == 195, 'Run on the approved scene'
projection=source['projection']
assert projection['lon']==-63.2 and projection['lat']==46.5
metres_lon,metres_lat=projection['metresLon'],projection['metresLat']
assert 76000 < metres_lon < 78000 and 110000 < metres_lat < 112000
wgs = Transformer.from_crs(2961, 4326, always_xy=True)
def to_pei(x, y, *_):
    lon, lat = wgs.transform(x, y)
    return (lon-projection['lon'])*metres_lon, (projection['lat']-lat)*metres_lat
cells = [box(x, y, x+1, y+1) for row in data['cells'] for x, y in [row['southwestEN']]]
envelope = transform(to_pei, unary_union(cells))
def union(polygons):
    return unary_union([p for p in polygons if p.area > 1e-9])
road = union(Polygon([(x,z) for x,y,z in row['tri']]) for row in source['roads'])
walk = union(Polygon(row['tri']) for row in source['walk'])
margins = []
for distance in [0, .25, .50, .75, 1., 1.50, 2., 3.]:
    sample = envelope.buffer(distance) if distance else envelope
    margins.append({
        'controlExpansionM': distance,
        'roadDistanceM': sample.distance(road),
        'roadOverlapM2': sample.intersection(road).area,
        'mappedWalkDistanceM': sample.distance(walk),
        'mappedWalkOverlapM2': sample.intersection(walk).area,
    })
assert 8.48 < margins[0]['roadDistanceM'] < 8.49
assert .71 < margins[0]['mappedWalkOverlapM2'] < .72
result = {
    'scope':'Offline stock-source geometry, not a current curb survey or a tower foundation. Standard mapped caps are checked under the base verified land mask.',
    'sceneGeometrySourceSHA256':source['sourceHash'],
    'compactUpperCellsSHA256':hashlib.sha256(args.cells.read_bytes()).hexdigest(),
    'checkedSourceTriangleCounts':{'road':len(source['roads']),'sidewalkTop':len(source['walk'])},
    'controlCases':margins,
    'decision':'A whole tower or ground extrusion stays held. Require separately registered ground walls and independent sidewalk clearance.'
}
args.output.write_text(json.dumps(result,indent=2)+'\n')
