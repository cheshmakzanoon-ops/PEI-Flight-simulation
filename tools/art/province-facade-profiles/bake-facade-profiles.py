"""Build a tiny optional visual grammar catalogue keyed to the exact PEI roof atlas.

Every packed entry is a styling aid, not a claim about occupants, real floors,
actual openings, wall setbacks or materials. Input geometry is never rewritten.
"""
from pathlib import Path
from hashlib import sha256,blake2s
from collections import Counter
import argparse,gzip,json,math,struct
RECORD=struct.Struct('<BBBBH')
HEADER=struct.Struct('<4sHH')
MODES=('hold','compact-low','compact-tall','elongated-low','elongated-tall','wide-low','large-or-complex')
R=6371008.8
def digest(b):return sha256(b).hexdigest()
def dimensions(ring):
    wy=sum(y for x,y in ring)/len(ring)
    x0,y0=ring[0]
    sx=R*math.pi/180*math.cos(wy*math.pi/180);sy=R*math.pi/180
    p=[((x-x0)*sx,(y-y0)*sy)for x,y in ring]
    edges=list(zip(p,p[1:]+p[:1]))
    area=abs(sum(a*d-b*c for ((a,b),(c,d))in edges))*.5
    lengths=[math.hypot(x-u,y-v)for ((x,y),(u,v))in edges]
    if min(lengths)<.01 or not math.isfinite(area):return None
    best=None
    for ((u,v),(x,y)),size in zip(edges,lengths):
        a,b=(x-u)/size,(y-v)/size
        span=[a*x+b*y for x,y in p];depth=[-b*x+a*y for x,y in p]
        w,h=max(span)-min(span),max(depth)-min(depth)
        key=w*h
        if best is None or key<best[0]:best=(key,min(w,h),max(w,h))
    if best is None or best[0]<1e-8:return None
    return area,best[1],best[2],area/best[0],len(edges)
def profile(feature,owner):
    p=feature.get('footprint')
    h,lo=feature.get('height'),feature.get('minHeight')
    if not isinstance(p,list) or len(p)<3 or len(p)>40 or feature.get('holes') or not isinstance(h,(int,float)) or not isinstance(lo,(int,float)) or not 0<lo<=h<50:
        return 0,0,0,0,0
    d=dimensions(p)
    if d is None:return 0,0,0,0,0
    area,short,long,fill,edges=d
    if not 22<=area<=10000 or short<2.6 or long/short>8 or fill<.45:
        return 0,0,0,0,0
    # Heights constrain styling bands, never assert a physical floor count.
    # Lowest roof returns can be noisy, so clip how much they affect the look.
    eave=max(h*.65,min(h,lo))
    high=eave>=5.3
    if area>400 or edges>12 or fill<.61:
        mode=6
    elif short>=10.5 and eave<5.3 and area>=130:
        mode=5
    elif long/short>=1.9:
        mode=4 if high else 3
    else:
        mode=2 if high else 1
    num_bands=max(1,min(5,round(eave/3.05)))
    # Coarse whole-building rhythm (later fit each wall continuously). No
    # geometry, roof material or window coordinates are encoded.
    bay=max(1,min(8,round(long/(3.7 if mode in (1,2,3,4) else 5.0))))
    seed=int.from_bytes(blake2s(owner.encode()+json.dumps(p,separators=(',',':')).encode(),digest_size=2).digest(),'little')
    palette=seed%5
    return mode,num_bands,bay,palette,seed
def go(atlas,out):
    meta=json.loads((atlas/'index.json').read_bytes());wire=(atlas/meta['file']).read_bytes()
    assert meta['count']==85866 and len(meta['tiles'])==295 and digest(wire)==meta['sha256']
    assert meta['source']['record'].endswith('7a5cda52-c7df-427f-9ced-26f19a8a64d6')
    assert meta['source']['license']=='https://open.canada.ca/en/open-government-licence-canada'
    counts=Counter();total=0;pack=bytearray();index=[]
    for t in meta['tiles']:
        block=wire[t['offset']:t['offset']+t['bytes']];assert digest(block)==t['sha256']
        data=json.loads(gzip.decompress(block));features=data['features'];assert len(features)==t['count']
        body=bytearray(HEADER.pack(b'PFP1',len(features),RECORD.size))
        cohort=Counter()
        for i,f in enumerate(features):
            fields=profile(f,f"{t['id']}/{i}")
            assert 0<=fields[0]<len(MODES)
            body.extend(RECORD.pack(*fields))
            cohort[MODES[fields[0]]]+=1;total+=1
        compressed=gzip.compress(body,compresslevel=9,mtime=0)
        index.append({'id':t['id'],'sourceTile':t['sha256'],'offset':len(pack),'bytes':len(compressed),'records':len(features),
                      'sha256':digest(compressed),'roles':dict(sorted(cohort.items()))})
        pack.extend(compressed);counts.update(cohort)
    assert total==meta['count']
    out.mkdir()
    (out/'profiles.pack').write_bytes(pack)
    result={'schema':1,'scope':'Illustrative façade profiles only. No current material, uses, floors, openings, or install.',
            'sourceIdentitySHA256':meta['sha256'],'source':meta['source'],'records':total,'chunks':len(index),
            'entryLayoutLE':'4×u8 policy/bands/rhythm/palette then u16 seed; hold all zero',
            'tileHeaderLE':'PFP1, u16 record count, u16 record bytes',
            'counts':dict(sorted(counts.items())),'sha256':digest(pack),'packedBytes':len(pack),'countByTile':index}
    (out/'profiles.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({k:result[k] for k in ('records','chunks','counts','packedBytes','sha256')}))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('atlas',type=Path);p.add_argument('out',type=Path)
    a=p.parse_args();go(a.atlas,a.out)
