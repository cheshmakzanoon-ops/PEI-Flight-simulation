"""Audit outer stock-ribbon discontinuities at exact source polyline vertices.

Stock draws one constant-width ribbon per chord. The triangles reported here
are the open *outer* side between adjoining butt-ended chord edges, before
ground and third-party ribbon occlusion. No shader, production assets, or
external data are touched. All coordinates are in the simulator's local metres.
"""
import argparse
import gzip
import hashlib
import json
import math
import struct
from collections import Counter
from pathlib import Path

SHA = '72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1'
HALF_WIDTH = (2.0, 2.8, 3.6, 4.8, 6.4)
rad = math.pi / 180
t = 1 - 6.69437999014e-3 * math.sin(46.5 * rad) ** 2
xm = 6378137 * rad * math.cos(46.5 * rad) / math.sqrt(t)
zm = 6378137 * (1 - 6.69437999014e-3) * rad / t ** 1.5

def project(lon, lat):
    return ((lon + 63.2) * xm, (46.5 - lat) * zm)

def cross(a, b):
    return a[0]*b[1] - a[1]*b[0]

def dot(a, b):
    return a[0]*b[0] + a[1]*b[1]

def sub(a, b):
    return (a[0]-b[0], a[1]-b[1])

def decode(compressed):
    data = gzip.decompress(compressed)
    if hashlib.sha256(data).hexdigest() != SHA:
        raise ValueError('Wrong uncompressed road sha256')
    magic, version, count = struct.unpack_from('>IHI', data)
    if (magic, version, count) != (0x50454952, 1, 19465):
        raise ValueError('Unexpected source header')
    rows, cursor = [], 10
    for ordinal in range(count):
        n, flags = struct.unpack_from('>HB', data, cursor); cursor += 3
        if n < 2 or flags > 31 or (flags & 7) > 4:
            raise ValueError(f'Invalid row {ordinal}')
        points = [project(lon / 100000 - 65, lat / 100000 + 45) for lon, lat in
                  struct.iter_unpack('>II', data[cursor:cursor+8*n])]
        if len(points) != n:
            raise ValueError(f'Truncated row {ordinal}')
        cursor += 8*n
        rows.append((flags, points))
    if cursor != len(data):
        raise ValueError('Unexpected trailing bytes')
    return rows

def wedge(a, b, c, w):
    """The exact open bevel wedge; return None for untrustworthy chords.

    Forward vectors ab, bc. For a left turn, the outside is right of both.
    Check with strict half-space tests independently of the corner sign.
    """
    aa, bb = sub(b, a), sub(c, b)
    lu, lv = math.hypot(*aa), math.hypot(*bb)
    if min(lu, lv) < .05:
        return None
    u, v = (aa[0]/lu, aa[1]/lu), (bb[0]/lv, bb[1]/lv)
    determinant = cross(u, v)
    if abs(determinant) <= 1e-8:
        return None
    turn = math.degrees(math.atan2(determinant, dot(u, v)))
    side = 1 if determinant > 0 else -1
    p = (side*w*u[1], -side*w*u[0]); q = (side*w*v[1], -side*w*v[0])
    centroid = ((p[0]+q[0])/3, (p[1]+q[1])/3)
    if not dot(centroid, u) > 0 or not dot(centroid, v) < 0:
        raise ValueError('Computed corner lies in an original ribbon half-space')
    # Ordered with negative signed X/Z winding, upward in Y.
    edges = (p, q) if cross(p, q) < 0 else (q, p)
    return dict(turnDegrees=turn, area=abs(cross(p,q))*.5, edgeOpening=math.hypot(*sub(p,q)),
                reach=abs(dot(centroid,u))*3, center=b, outerOffsets=edges,
                lengths=(lu,lv))

def near_center(center, metre_xz, radius):
    return math.hypot(*sub(center, metre_xz)) <= radius

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path)
    p.add_argument('out',type=Path)
    a = p.parse_args()
    rows = decode(a.source.read_bytes())
    locations = {
        'oleary': (-64.219,46.7125,850),
        'kensington': (-63.645,46.4378,850),
        'souris': (-62.251,46.354,850),
        'georgetown': (-62.5340,46.1832,850),
        'charlottetown': (-63.127,46.2385,1100),
    }
    near = {key: (project(lon, lat), rad) for key,(lon,lat,rad) in locations.items()}
    totals, shortlist = Counter(), {key: [] for key in near}
    for r,(flags, points) in enumerate(rows):
        if not (flags & 8) or flags & 16:
            continue
        totals['pavedNonBridgeRows'] += 1
        for i in range(1,len(points)-1):
            totals['sourceInteriorVertices'] += 1
            d = wedge(*points[i-1:i+2],HALF_WIDTH[flags&7])
            if d is None:
                continue
            totals['nonCollinear'] += 1
            if not (18 <= abs(d['turnDegrees']) <= 125 and
                    d['area'] >= 3 and d['edgeOpening'] >= 1.4 and min(d['lengths']) >= 5):
                continue
            totals['geometricallyLarge'] += 1
            for name,(c,radius) in near.items():
                if near_center(d['center'],c,radius):
                    shortlist[name].append(dict(row=r,point=i,flags=flags,**d))
    for items in shortlist.values():
        items.sort(key=lambda item:(-item['area'],item['row'],item['point']))
    result = {'sourceUncompressedSHA256':SHA,'scope':'Stock centerline and projected paved non-bridge ribbons only. No road names, terrain visibility, road overlaps, land, material admission, traffic access, or proposed installation verified.',
              'selection':{'minAreaSquareMeters':3,'minOuterOpeningMeters':1.4,'turnDegreesInclusive':[18,125],'minBothChordLengthsMeters':5},
              'searchAreasLonLatRadiusMeters': locations,'counts': dict(totals),'shortlist':shortlist}
    a.out.open('x').write(json.dumps(result,indent=2,allow_nan=False)+'\n')

if __name__ == '__main__':
    main()
