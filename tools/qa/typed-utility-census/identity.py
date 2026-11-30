#!/usr/bin/env python3
"""Bounded ODbL/NRCan identity screen; requires GDAL/OGR with GEOS."""
import argparse
from collections import Counter
from dataclasses import dataclass
import gzip
from hashlib import sha256
import json
import math
from pathlib import Path
import re
from xml.etree import ElementTree as ET
from osgeo import ogr

ogr.UseExceptions()
ROOT = Path(__file__).resolve().parent
LOCK = json.loads((ROOT/'PRELOCK.json').read_bytes())
A = 6378137 * math.pi / 180
E = 6.69437999014e-3
PHI = math.radians(46.5)
S = 1 - E * math.sin(PHI)**2
X = A * math.cos(PHI) / math.sqrt(S)
Z = A * (1-E) / S**1.5

def project(p):
    return (p[0]+63.2)*X, (46.5-p[1])*Z

def sha(raw):
    return sha256(raw).hexdigest()

def physical_rows(rings):
    return [[project(p) for p in r] for r in rings]

def poly(points):
    g = ogr.Geometry(ogr.wkbPolygon)
    for ring in points:
        if len(ring) < 3 or not all(math.isfinite(x) and math.isfinite(z) for x,z in ring):
            return
        r = ogr.Geometry(ogr.wkbLinearRing)
        for x,z in ring:
            r.AddPoint_2D(x,z)
        r.CloseRings()
        g.AddGeometry(r)
    if not g.IsValid() or g.GetArea()<=0:
        return
    return g

def point(x,z):
    q=ogr.Geometry(ogr.wkbPoint)
    q.AddPoint_2D(x,z)
    return q

def ext(r):
    if not r: return None
    return min(a[0] for a in r), max(a[0] for a in r), min(a[1] for a in r), max(a[1] for a in r)

def overlap(a,b):
    return a[0] < b[1] and b[0] < a[1] and a[2] < b[3] and b[2] < a[3]

def within(a,b,margin):
    return a[0]>=b[0]+margin and a[1]<=b[1]-margin and a[2]>=b[2]+margin and a[3]<=b[3]-margin

def sampled_upper(A,B):
    boundary=B[0].GetBoundary()
    upper=0.0
    for ring in A[1]:
        for p,q in zip(ring,ring[1:]+ring[:1]):
            length=math.dist(p,q)
            if not length: continue
            n=max(1,math.ceil(length/LOCK['sampleSpacingM']))
            # Every point lies within half a spacing of a sampled point;
            # distance to a fixed closed boundary is 1-Lipschitz.
            for i in range(n+1):
                k=i/n
                ds=point(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k).Distance(boundary)
                upper=max(upper,ds+length/(2*n))
    return upper

TAGS=('building','building:levels','building:min_level','building:use','roof:shape','roof:levels','building:part',
      'building:material','height','amenity','man_made','layer','demolished:building','disused:building',
      'proposed:building','construction')
@dataclass
class Row:
    key: str
    raw: dict
    points: list
    geo: object
    box: tuple
    possible: bool = True

def osm_rows(path):
    body=path.read_bytes()
    assert sha(body)==LOCK['osmSHA256']
    doc=ET.fromstring(body)
    assert doc.get('license')=='http://opendatacommons.org/licenses/odbl/1-0/'
    bounds=doc.find('bounds').attrib
    w,s,e,n=tuple(map(float,(bounds['minlon'],bounds['minlat'],bounds['maxlon'],bounds['maxlat'])))
    box=ext([project((w,s)),project((e,n))])
    nodes={n.get('id'):(float(n.get('lon')),float(n.get('lat'))) for n in doc.findall('node') if n.get('visible')=='true'}
    ways={w.get('id'):w for w in doc.findall('way')}
    waypts=lambda w:[nodes[nd.get('ref')] for nd in w.findall('nd') if nd.get('ref') in nodes]
    tags=lambda e:{t.get('k'):t.get('v') for t in e.findall('tag')}
    result=[]
    for way in ways.values():
        t=tags(way)
        if 'building' not in t and 'building:part' not in t:continue
        ll=waypts(way)
        refs=[n.get('ref') for n in way.findall('nd')]
        closed=len(ll)>=4 and len(refs)==len(ll) and refs[0]==refs[-1] and len(set(refs[:-1]))==len(refs)-1
        q=physical_rows([ll[:-1] if closed else ll])
        xy=ext(q[0])
        if not xy: continue
        g=poly(q) if closed else None
        allowed=way.get('visible')=='true' and not any(k in t for k in ('building:part','building:min_level','amenity',
            'building:use','layer','man_made','demolished:building','disused:building','proposed:building','construction'))
        # Exclude names without copying them, or any address/contributor/occupant.
        allowed=allowed and not any(k=='name' or k.startswith('name:') for k in t)
        result.append(Row('w'+way.get('id'),{'version':int(way.get('version')),'tags':{k:t[k] for k in TAGS if k in t},
                          'outline':[list(p) for p in ll[:-1]] if closed else []},
                          q,g,xy,allowed and bool(g)))
    for relation in doc.findall('relation'):
        t=tags(relation)
        if 'building' not in t and 'building:part' not in t: continue
        xy=[];all_known=True
        for m in relation.findall('member'):
            k=m.get('ref')
            if m.get('type')=='way' and k in ways:
                q=waypts(ways[k]); all_known=all_known and len(q)==len(ways[k].findall('nd'));xy.extend(q)
            elif m.get('type')=='node' and k in nodes: xy.append(nodes[k])
            else: all_known=False
        # If located only partially, a conservative global obstacle is safer.
        bb=ext([project(p) for p in xy]) if all_known else box
        result.append(Row('r'+relation.get('id'),{'version':int(relation.get('version')),'tags':{k:t[k] for k in TAGS if k in t},
                         'outline':[]},[],None,bb or box,False))
    return result,box,[w,s,e,n]

def atlas_rows(repo,box):
    p=repo/'public/world/buildings'
    index=(p/'index.json').read_bytes()
    pack=(p/'tiles.pack').read_bytes()
    assert sha(index)==LOCK['atlasIndexSHA256']
    assert sha(pack)==LOCK['atlasPackSHA256']
    j=json.loads(index)
    assert sha(pack)==j['sha256'] and len(pack)==j['bytes'] and len(j['tiles'])==295 and j['count']==85866
    result=[];chunks={}
    for t in j['tiles']:
        w,s,e,n=t['bounds']
        q=ext([project((w,s)),project((e,n))])
        if not overlap(q,box):continue
        wire=pack[t['offset']:t['offset']+t['bytes']]
        assert len(wire)==t['bytes'] and sha(wire)==t['sha256']
        rows=json.loads(gzip.decompress(wire))['features']
        assert len(rows)==t['count']
        chunks[t['id']]={k:t[k] for k in ('offset','bytes','count','sha256')}
        for i,f in enumerate(rows):
            loops=physical_rows([f['footprint'],*f.get('holes',[])])
            q=ext(loops[0])
            if not overlap(q,box):continue
            g=poly(loops)
            result.append(Row(t['id']+':'+str(i),{'tile':t['id'],'ordinal':i,'feature':f},loops,g,q,
                              bool(g) and len(loops)==1 and 4<=len(loops[0])<=28))
    return result,chunks

def family(osm,stock):
    t=osm.raw['tags']; b=t.get('building')
    keys=[k for k,f in LOCK['families'].items() if b in f['building']]
    if len(keys)!=1:return None,'no typed family'
    key=keys[0];p=LOCK['families'][key];h=stock.raw['feature']['height'];a=stock.geo.GetArea()
    if not (p['areaM2'][0]<=a<=p['areaM2'][1]):return None,'floor-plan-area'
    v=t.get('building:levels')
    if v is not None and not re.fullmatch(r'[1-9]',v):return None,'levels malformed'
    if key=='apartments':
        if v is None or int(v) not in p['levelsRequired']:return None,'apartments no admissible levels'
        if not p['roofHeightPerFloorM'][0]*int(v)<=h<=p['roofHeightPerFloorM'][1]*int(v)+2:return None,'roof envelope inconsistent with levels'
    else:
        if v is not None and int(v) not in p['levelsIfProvided']:return None,'roof envelope inconsistent with levels'
        if not p['highestLiDARHeightM'][0]<=h<=p['highestLiDARHeightM'][1]:return None,'roof envelope outside family'
    return key,None

def pairs(osm, stock, box):
    values={}
    for O in osm:
        for N in stock:
            if not overlap(O.box,N.box):continue
            if not O.geo or not N.geo:
                values[O.key,N.key]=None
                continue
            if not O.geo.Intersects(N.geo):continue
            v=O.geo.Intersection(N.geo).GetArea()
            if v>0:values[O.key,N.key]=(v,v/O.geo.GetArea(),v/N.geo.GetArea())
    def obstacle(v):
        return v is None or v[0]>=LOCK['alternateOverlapAreaM2'] and max(v[1:])>=LOCK['alternateIndividualFraction']
    result=[]
    for O in osm:
        if not O.possible or not within(O.box,box,6.0):continue
        for N in stock:
            key=O.key,N.key
            v=values.get(key)
            if not v or not N.possible or not within(N.box,box,6.0):continue
            j=v[0]/(O.geo.GetArea()+N.geo.GetArea()-v[0]);delta=O.geo.Centroid().Distance(N.geo.Centroid())
            if j<LOCK['minimumIoU'] or min(v[1:])<LOCK['minimumEachCover'] or delta>LOCK['maximumCentroidDeltaM']:continue
            cap=max(sampled_upper((O.geo,O.points),(N.geo,N.points)),sampled_upper((N.geo,N.points),(O.geo,O.points)))
            if cap>LOCK['maximumHausdorffUpperM']:continue
            alt=sorted([list(k) for k,m in values.items() if k!=key and (k[0]==O.key or k[1]==N.key) and obstacle(m)])
            x,z=O.geo.Centroid().GetX(),O.geo.Centroid().GetY()
            i,jb=math.floor((x-box[0])/100),math.floor((z-box[2])/100)
            kind,why=family(O,N)
            result.append(dict(osmId=O.key,stockId=N.key,osm=O.raw,stock=N.raw,intersection=v[0],cover=[v[1],v[2]],
                iou=j,centroidDeltaM=delta,hausdorffUpperM=cap,stockAreaM2=N.geo.GetArea(),
                gameCenter=[x,z],blockingPeers=alt,semanticKind=kind,semanticRefusal=why,
                bucket='held' if (3*i+5*jb)%4==0 else 'author',block=[i,jb],
                sourceEligible=not alt and kind is not None))
    return sorted(result,key=lambda p:(p['stock']['tile'],p['stock']['ordinal'],p['osmId']))

def run(repo,osmfile):
    osm,box,wgs=osm_rows(osmfile)
    nr,chunks=atlas_rows(repo,box)
    match=pairs(osm,nr,box)
    return {'prelock':sha((ROOT/'PRELOCK.json').read_bytes()),'scope':LOCK['scope'],'osmLicense':'ODbL 1.0',
            'osmAttribution':'© OpenStreetMap contributors','osmBounds':wgs,'osmSourceSHA256':LOCK['osmSHA256'],
            'atlasIndexSHA256':LOCK['atlasIndexSHA256'],'atlasSHA256':LOCK['atlasPackSHA256'],
            'gameBox':box,'chunks':chunks,'osmTypeCounts':dict(Counter(v.raw['tags'].get('building','part-only') for v in osm)),
            'stockBoundsCount':len(nr),'geometricStrong':len(match),'eligible':sum(p['sourceEligible'] for p in match),
            'pairs':match}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('repo',type=Path);p.add_argument('osm',type=Path);p.add_argument('out',type=Path)
    a=p.parse_args();d=run(a.repo,a.osm)
    with a.out.open('x') as f: json.dump(d,f,separators=(',',':'),ensure_ascii=True,allow_nan=False);f.write('\n')
    print(len(d['chunks']),d['stockBoundsCount'],d['geometricStrong'],d['eligible'])
    for p in d['pairs']:print(p['osmId'],p['stockId'],p['osm']['tags'],p['semanticKind'] or p['semanticRefusal'],
                             p['bucket'],p['block'],round(p['iou'],4),p['blockingPeers'])
