"""Offline role-and-reprojection audit of source-pinned Charlottetown stock road captures."""
import base64
from hashlib import sha256
from itertools import combinations
import json
import math
from pathlib import Path
import re
import struct
import sys

import numpy as np
from PIL import Image

dir_, repo, stage = map(Path,sys.argv[1:4])
raw=stage/'raw'
baseline=dir_.parent/'baseline-replay'
H,W=640,1080
true_origin=[7500,0,27500]
sha=lambda x:sha256(x).hexdigest()
read=lambda p:json.loads(p.read_bytes())
matrix=lambda a:np.asarray(a,float).reshape(4,4,order='F')
cpkt='src/render/mapped-crossings.generated.ts'
patt=r' "([\d,-]+)": \[\s+(\d+),\s+"([^"]+)",\s+"([^"]+)",\s+"([^"]+)"'
parse=lambda p:{m[0]:(int(m[1]),m[2],m[3],base64.b64decode(m[4],validate=True)) for m in re.findall(patt,p.read_text())}
rd=lambda a:{struct.unpack_from('<I',q)[0]:q for i in range(0,len(a),169)for q in [a[i:i+169]]}
old=repo/cpkt
assert (stage/cpkt).read_bytes()==old.read_bytes()
stock,new=parse(old),parse(dir_/'mapped-crossings.generated.ts')
assert set(stock)==set(new)
tile='1,5'
assert all(stock[k]==new[k] for k in stock if k!=tile)
n,surface,hook,rawold=stock[tile]
n2,surface2,hook2,rawnew=new[tile]
oldrec,newrec=rd(rawold),rd(rawnew)
assert (n,surface,hook)==(n2,surface2,hook2) and n==37260
assert len(oldrec)==9 and len(newrec)==12 and all(newrec[k]==q for k,q in oldrec.items())
prev=bytearray(n)
for i,k in enumerate(oldrec):prev[k:k+6]=bytes([i+1])*6
expected_slot=sha(prev)
assert expected_slot=='6a7be4b0c97e7826e4d207025268d6c7ff0e8a49dd002ed1b4c1e249d5fe6430'
x2=read(dir_/'three-old-roads.json')
assert (stage/'src/road-probe-roster.json').read_bytes()==(dir_/'three-old-roads.json').read_bytes()
assert x2['tile']==tile and x2['fullVertexCount']==n and x2['stockBefore']==len(oldrec)
x3=x2['rows']
select=read(dir_/'selected-supplement.json')
refs=read(baseline/'way-refs.json')
setup={i:{int(o['id']):o for o in read(baseline/f'{i}.json')}for i in ('locations','lines')}
cens={o['way']:o for o in read(baseline/'qualified.json')}
before_owners=read(baseline/'tile-geometry.json')
after_owners=read(dir_/'tile-geometry.json')
assert all(before_owners[k]['original']==after_owners[k]['original'] for k in before_owners)

def metric_rect(r):
    a=np.asarray(r['axis'][:2],float)
    u=np.asarray(r['axis'][2:],float)
    # Actual metric shader uses dot(offset,axis) and dot(offset,leftPerpAxis).
    # Invert the exact F32 basis, not a renormalized assumed direction/corners.
    c=np.array([u,[-u[1],u[0]]])
    l,d=r['halfLength'],r['halfWidth']
    return a,c,np.array([l,d]),a+np.array([[l,d],[-l,d],[-l,-d],[l,-d]])@np.linalg.inv(c).T
roles=[]
for r in x3:
    w=r['way']
    q=next(o for o in select if o['way']==w)
    nd=setup['locations'][q['node']]
    way=setup['lines'][w]
    rr=refs[str(w)]
    assert rr[1:-1]==[q['node']] and len(rr)==3
    assert q['style']==nd['marking']==way['marking'] and way['width'] is None and way['surface']=='asphalt'
    assert all(q[k]==v for k,v in cens[w].items())
    offset=r['start']
    assert offset not in oldrec and offset in newrec and offset%6==0
    bb=newrec[offset]
    assert r['position']==list(struct.unpack_from('<18f',bb,4))
    assert r['normal']==list(struct.unpack_from('<18f',bb,97))
    assert r['axis']==list(struct.unpack_from('<4f',bb,76))
    assert r['halfLength']==struct.unpack_from('<f',bb,92)[0] and bb[96]==('lines','zebra','ladder').index(q['style'])+1
    p=np.asarray(r['position']).reshape(6,3)[:,[0,2]]
    assert np.array_equal(p[1],p[4]) and np.array_equal(p[2],p[3])
    ring=p[[0,1,5,2]]
    edge=np.roll(ring,-1,axis=0)-ring
    lines=np.array([edge[:,1],-edge[:,0]]).T
    rect=metric_rect(r)[-1]
    dd=np.einsum('rij,ij->ri',rect[:,None,:]-ring[None,:,:],lines)/np.linalg.norm(edge,axis=1)
    assert (dd>0).all() or (dd<0).all()
    oldd=next(z for z in after_owners[tile]['mappedPanels'] if z['way']==w)
    assert oldd['start']==offset and [oldd['row'],oldd['originalSegment']]==q['nrn'][:2]
    roles.append({'way':w,'style':q['style'],'roadVertexStart':offset,'oldSourceRowSegmentSubstep':[oldd[k]for k in ('row','originalSegment','first','substep')],'minMetricRectangleInsideOriginalPanelEdgeM':float(np.abs(dd).min())})

def flat_poly_physical(q,r):
    """Convex halfplane intersections in actual old affine triangle, incl six clip limits."""
    p=np.asarray(r['position']).reshape(2,3,3)
    centre,axes,limit,_=metric_rect(r)
    m=matrix(q['world'])
    want=np.eye(4);want[:3,3]=true_origin
    assert np.array_equal(m,want)
    relevant=matrix(q['p'])@(matrix(q['v'])@m)
    found=[]
    for u in p:
        xx=u[:,[0,2]]
        coeff=np.linalg.solve(np.column_stack((xx,np.ones(3))),u[:,1])
        xy=np.array([[1.,0.,0.],coeff,[0.,1.,0.],[0.,0.,1.]])
        proj=relevant@xy
        bary=np.linalg.inv(np.column_stack((xx,np.ones(3))).T)
        rect=np.c_[np.r_[axes,-axes],np.r_[limit-axes@centre,limit+axes@centre]]
        frustum=np.r_[proj[3]+proj[:3],proj[3]-proj[:3]]
        coefs=np.r_[bary,rect,frustum]
        # Intersect every boundary pair and keep only points in the continuous closed polytope.
        knots=[]
        for a,b in combinations(coefs,2):
            mat=np.array([a[:2],b[:2]])
            if abs(np.linalg.det(mat))<1e-13:continue
            n=np.linalg.solve(mat,[-a[2],-b[2]])
            if np.min(coefs[:,:2]@n+coefs[:,2])<-2e-10:continue
            vv=proj@[*n,1]
            assert vv[3]>0
            s=vv[:2]/vv[3]*[W/2,-H/2]+[W/2,H/2]
            if not any(np.linalg.norm(s-z)<=1e-8 for z in knots):knots.append(s)
        if len(knots)<3:continue
        xy=np.asarray(knots)
        ord_=np.argsort(np.arctan2(*(xy-xy.mean(axis=0)).T[::-1]))
        found.append(xy[ord_])
    return found

def pscore(polys):
    mask=np.zeros((H,W),bool)
    for p in polys:
        lo=np.maximum(0,np.ceil(p.min(axis=0)-1).astype(int))
        hi=np.minimum([W,H],np.floor(p.max(axis=0)).astype(int)+1)
        yy,xx=np.indices((hi-lo)[::-1],dtype=float)
        center=np.stack((xx+.5+lo[0],yy+.5+lo[1]),axis=2)
        ed=np.roll(p,-1,axis=0)-p
        axes=np.r_[np.eye(2),np.c_[ed[:,1],-ed[:,0]]]
        keep=np.ones_like(yy,dtype=bool)
        for u in axes:
            proj=p@u
            sc=center@u
            reach=.5*np.abs(u).sum()
            keep &= (sc+reach>=proj.min())&(sc-reach<=proj.max())
        mask[lo[1]:hi[1],lo[0]:hi[0]]|=keep
    return mask

final={'unchangedProductionRoadTableSha256':sha(old.read_bytes()),'frozenRoadObserverSealSha256':sha((stage/'FROZEN.sha256').read_bytes()),
       'exactWholeGeometrySourcePins':before_owners[tile]['original'],'exactStockCrossingSlotSha256Offline':expected_slot,
       'proposedRoles':roles,'nativeFrames':[]}
for j,t in enumerate((18,22)):
    F=raw/str(j)
    if not (F/'record.json').exists():break
    d,record=read(F/'unexamined.json'),read(F/'record.json')
    assert d['trust'] and d['north']==record['north']==tile and d['pose']==record['pose']
    assert t<=d['pose']['plane']['time']<=t+.14 and d['pose']['plane']['status']=='flying'
    arms=d['frames'];col={}; sig={}; wbytes={}
    assert len(arms)==8 and all(a['queue']==arms[0]['queue'] and a['draws']==arms[0]['draws'] and a['tris']==arms[0]['tris'] for a in arms)
    for arm in arms:
        i=arm['id']
        png=(F/(i+'.png')).read_bytes()
        assert base64.b64decode(arm['png'].split(',',1)[1],validate=True)==png
        img=np.asarray(Image.open(F/(i+'.png')).convert('RGBA'),np.uint8)
        assert img.shape==(H,W,4)
        assert record['hashes'][i]['png']==sha(png) and record['hashes'][i]['rgba']==sha(img.tobytes())
        wbytes[i]=sha(png)
        col[i]=img.astype(np.int16)
    assert np.array_equal(col['old'],col['restore'])
    assert all(np.array_equal(v[:,:,3],col['old'][:,:,3]) for v in col.values())
    body=[]
    for i,r in enumerate(x3):
        delta=(col[f'A{i}'][:,:,:3]-col[f'B{i}'][:,:,:3])*[1,-1,1]
        sign=bool(delta.min()>=0 and delta.max()<=255)
        mk=(delta!=0).any(2)
        full=(delta==255).all(2)
        support=flat_poly_physical(d['pose'],r)
        mask=pscore(support)
        other=(mk&~mask)
        coords=np.argwhere(mk);bounds=None if not len(coords) else list(map(int,np.r_[coords.min(0)[::-1],coords.max(0)[::-1]+1]))
        info={'way':r['way'],'wholeSignedPixels':int(full.sum()),'actualVisibleAny':int(mk.sum()),'exactClosedEnvelope':int(mask.sum()),'exterior':int(other.sum()),'opposedSigns':sign}
        assert info==next(v for v in record['roles'] if v['way']==r['way'])
        body.append(info|{'nativeSignedXYXY':bounds})
    freeze=(bool(all(q['actualVisibleAny']>=2 and q['exterior']==0 and q['opposedSigns'] for q in body)))
    assert record['passed']==freeze
    final['nativeFrames'].append({'lockedT':t,'actualT':d['pose']['plane']['time'],'ordinaryRolePass':freeze,'pVWorldFullEnvelopeStrict':True,
     'originalOwnerHistory':d.get('ownerHistory'), 'pngSHA256s':wbytes, 'roles':body,
     'exactStockRestoreAlphaQueue':True})
final['complete']=len(final['nativeFrames'])==2
final['fixedVisibilityPass']=final['complete'] and all(x['ordinaryRolePass'] for x in final['nativeFrames'])
print(json.dumps(final,indent=2))
