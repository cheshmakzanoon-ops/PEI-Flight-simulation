#!/usr/bin/env python3
"""Exact source-only game/OSM identity on the immutable utility study bboxes."""
import argparse,json,gzip,re
from collections import defaultdict,Counter
from itertools import product
from pathlib import Path
from osgeo import ogr
from identity import Row,LOCK as START, ext,overlap,within,project,atlas_rows,osm_rows,physical_rows,poly,pairs,sha

L=json.loads(Path(__file__).with_name('UTILITY-LOCK.json').read_bytes())
T=40.
def cells(box):
    a,b,c,d=box
    return product(range(int(a//T),int(b//T)+1),range(int(c//T),int(d//T)+1))
def join_grid(rows):
    ds=defaultdict(list)
    for i,r in enumerate(rows):
        for k in cells(r.box):ds[k].append(i)
    return ds
def indexed(rows,grid,b):
    return [rows[i] for i in sorted({i for k in cells(b) for i in grid[k]})]
def disqualify(tags):
    return any(tags.get(k) is not None for k in ['name','building:part','building:min_level','building:use','layer',
        'demolished:building','disused:building','proposed:building','construction','amenity','man_made'])
def get_keys(feat,tags):
    return {k:feat.GetField(k.replace(':','_')) for k in tags if feat.GetFieldIndex(k.replace(':','_'))>=0
            and feat.GetField(k.replace(':','_')) is not None}
def old_osm(gpkg,bounds):
    d=ogr.Open(str(gpkg))
    shape=[]
    unknown=[]
    for typ in ['multipolygons','other_relations']:
        layer=d.GetLayerByName(typ)
        layer.SetSpatialFilterRect(*bounds)
        for f in layer:
            tags=get_keys(f,['name','building','building:part','building:levels','building:min_level','building:use','roof:shape',
                    'roof:levels','building:material','height','layer','demolished:building','disused:building','proposed:building',
                    'construction','amenity','man_made'])
            w=f.GetField('osm_way_id') if f.GetFieldIndex('osm_way_id')>=0 else None
            r=f.GetField('osm_id')
            assert bool(w)!=bool(r)
            id=('w'+w) if w else ('r'+r)
            q=f.GetGeometryRef()
            if q is None or q.IsEmpty():unknown.append(id);continue
            b=q.GetEnvelope()
            e=ext([project((b[0],b[2])),project((b[1],b[3]))])
            ll=[];xy=[];g=None
            if q.GetGeometryName()=='MULTIPOLYGON' and q.GetGeometryCount()==1:
                p=q.GetGeometryRef(0)
                ll=[[(float(x),float(y)) for x,y,*_ in p.GetGeometryRef(i).GetPoints()[:-1]] for i in range(p.GetGeometryCount())]
                xy=physical_rows(ll)
                g=poly(xy)
            blocked=disqualify(tags)
            tags.pop('name',None)
            shape.append(Row(id,{'tags':tags,'outline':[[*p] for p in ll[0]] if ll else []},xy,g,e,
               bool(g) and bool(w) and len(ll)==1 and not blocked))
    return sorted(shape,key=lambda v:v.key),unknown
def exact_cycle(a,b):
    a,b=tuple(map(tuple,a)),tuple(map(tuple,b))
    if len(a)!=len(b) or not a:return False
    return any(a==c[i:]+c[:i] for c in (b,b[::-1]) for i,v in enumerate(c) if a[0]==v)
def qualify(osm,stock,box):
    idxs,idxo=join_grid(stock),join_grid(osm)
    out=[];reasons=Counter();tagged=Counter()
    for O in osm:
        k=O.raw['tags'].get('building')
        if k not in L['classes']:continue
        tagged[k]+=1
        if not O.possible or not within(O.box,box,6.0):
            reasons[k+':incomplete, ambiguous type, or off-boundary']+=1;continue
        if 'building:levels' in O.raw['tags'] and O.raw['tags']['building:levels']!='1':
            reasons[k+':non-one explicit level']+=1;continue
        ns=indexed(stock,idxs,O.box)
        # Use the previously escrowed geometry evaluator with same constants.
        obs={v.key:v for r in ns for v in indexed(osm,idxo,r.box)}
        obs[O.key]=O
        # Mark competitors noncandidate without hiding even partial geometry.
        side=[O]+[Row(n.key,n.raw,n.points,n.geo,n.box,False) for n in obs.values() if n.key!=O.key]
        rr=pairs(side,ns,box)
        if len(rr)!=1:reasons[k+':no sole strong full roof']+=1;continue
        rr=rr[0]
        if not rr['sourceEligible']:reasons[k+':competing plan or height envelope']+=1;continue
        rr['semanticKind']=k;out.append(rr)
    return out,dict(tagged),dict(reasons)
def protected(repo,out,chunks):
    def keys(name,marker):
        text=(repo/'src/render'/name).read_text()
        v=text.split(marker+'={',1)[1].split('} as const',1)[0]
        return {k:{i[0] for i in json.loads(rows)} for k,rows in re.findall(r'^\s*"(q[0-3]+)":(\[.*\]),?\s*$',v,re.M)}
    home=keys('home-envelopes.generated.ts','HOME_FORMS');farm=keys('farm-shells.generated.ts','FARM_PROFILES')
    neutral=keys('neutral-roofs.generated.ts','NEUTRAL_ROWS')
    fit=json.loads((repo/'src/sim/fitted-roofs.json').read_text())['roofs']
    atlasdata=repo/'public/world/buildings'
    packed=(atlasdata/'tiles.pack').read_bytes()
    rows={k:json.loads(gzip.decompress(packed[c['offset']:c['offset']+c['bytes']]))['features'] for k,c in chunks.items()}
    for v in fit:
        ts=rows.get(v['tile'])
        if not ts:continue
        for i,f in enumerate(ts):
            r=f['footprint']
            if len(r)==v['vertices'] and r[0]==v['firstLonLat']:neutral.setdefault(v['tile'],set()).add(i)
    for p in out:
        t,i=p['stock']['tile'],p['stock']['ordinal']
        p['knownAuthoredOwner']=i in (home.get(t,set())|farm.get(t,set())|neutral.get(t,set()))
    return out
def run(repo,gpkg,current):
    output={}
    for j,desc in L['districts'].items():
        w,s,e,n=desc['bbox'];game=ext([project((w,s)),project((e,n))])
        O,unknown=old_osm(gpkg,desc['bbox']);stock,chunks=atlas_rows(repo,game)
        p,label,reject=qualify(O,stock,game)
        p=protected(repo,p,chunks)
        raw=desc.get('current')
        ccounts=creject=None
        cp={}; cunknown=[]
        if raw:
            prev=START['osmSHA256']
            try:
                START['osmSHA256']=desc['sha']
                cur,actual,box=osm_rows(current/raw)
                assert box==desc['bbox'] and actual==game
            finally: START['osmSHA256']=prev
            vals,ccounts,creject=qualify(cur,stock,game)
            cp={x['osmId']:x for x in vals}
        for q in p:
            r=cp.get(q['osmId'])
            q['currentExact']=bool(r and q['stockId']==r['stockId'] and exact_cycle(q['osm']['outline'],r['osm']['outline'])
               and all(q['osm']['tags'].get(k)==r['osm']['tags'].get(k) for k in ['building','building:levels']))
            if q['currentExact']:q['currentVersion']=r['osm']['version']
            # Old-only results are dated census, not independent art authority.
            q['artSource']=q['currentExact'] and not unknown and not q['knownAuthoredOwner']
        typ={}
        for k in L['classes']:
            a=[q for q in p if q['semanticKind']==k];b=[q for q in a if q['artSource']]
            typ[k]={'old':len(a),'currentConfirmed':sum(q['currentExact'] for q in a),'artSource':len(b),
              'author':sum(q['bucket']=='author' for q in b),'held':sum(q['bucket']=='held' for q in b),'blocks':len({tuple(q['block'])for q in b})}
        output[j]=dict(bbox=desc['bbox'],pbfTagged=label,currentTagged=ccounts,pbfReject=reject,currentReject=creject,
                 oldSourceUnknown=unknown,stockRows=len(stock),chunks=chunks,typed=typ,rows=p)
    return {'lockSHA256':sha(Path(__file__).with_name('UTILITY-LOCK.json').read_bytes()),'source':L['pbf'],'owners':output,
       'attribution':'© OpenStreetMap contributors, ODbL 1.0. NRCan 2020 roofs OGL – Canada. Separate provenance, no imagery.'}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for k in ['repo','gpkg','current','out']:p.add_argument(k,type=Path)
    a=p.parse_args();d=run(a.repo,a.gpkg,a.current)
    with a.out.open('x') as f:json.dump(d,f,separators=(',',':'),allow_nan=False);f.write('\n')
    for k,v in d['owners'].items():print(k,v['stockRows'],v['pbfTagged'],v['currentTagged'],v['typed'],v['pbfReject'],v['currentReject'])
