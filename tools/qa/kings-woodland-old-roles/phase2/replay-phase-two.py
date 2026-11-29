#!/usr/bin/env python3
"""Independent native readback for the four presealed original Kings forest views.

Receipt is strictly old-stock optical scope. Opposed resolved MSAA colors do
not certify positions or transparency of individual hardware samples.
"""
import argparse
import hashlib
import importlib.util
import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import label

QUAL=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('stock_card',QUAL/'projected-stock-card.py')
card=importlib.util.module_from_spec(spec)
spec.loader.exec_module(card)
H=lambda bytes_:hashlib.sha256(bytes_).hexdigest()
J=lambda path:json.loads(path.read_bytes())
digest=lambda path:H(path.read_bytes())
SIG='6123e39a9f1ad01613564930e219ff92656ddb0b750f7e8600651d41181d4e47'
MANIFEST='daf017b554031ccc8a71853ee67883052bf98b504ecdb4b6e11c9375c00cf738'
INITIAL='14f4de42b97eb608c72cc98d44c9d0b63df099b2d17f648f19de3f9af5e8df0d'
NAMES=('primary-120','companion-120','primary-240','companion-240')
ARMS='old off unionA unionB id0A id0B nearA nearB farA farB aircraftA aircraftB restored'.split()
MARKS='unionA unionB id0A id0B'.split()
POS=np.asarray((255,-255,255),dtype=np.int16)
ID_4=np.eye(4,dtype=int).ravel().tolist()
METRIC={'position':[-.5,.5,0,.5,.5,0,-.5,-.5,0,.5,-.5,0],
        'uv':[0,1,1,1,0,0,1,0],'index':[0,2,1,2,3,1]}
EXPECTED_TILES=(('28-12','28-12','29-12','29-12','29-12','28-12'),('29-13',)*4)

def as_words(xs):
    return list(struct.unpack('<7I',struct.pack('<7f',*xs)))

def safe_path(base,name):
    child=base/name
    assert not Path(name).is_absolute() and '..' not in Path(name).parts
    assert child.resolve().is_relative_to(base.resolve())
    return child

def check_sources(stage,initial,expected_manifest):
    ml=stage/'FROZEN.sha256'
    assert digest(ml)==expected_manifest
    seen=set()
    for x in ml.read_text().splitlines():
        he,name=x.split(None,1)
        assert name not in seen and digest(safe_path(stage,name))==he,name
        seen.add(name)
    s=stage/'COMMON-STOCK-SELECTION.json'
    assert digest(s)==SIG and digest(initial)==INITIAL
    provision=J(s)
    assert provision['allOrderedWordsMatch'] and provision['intakeRawSHA256']==INITIAL
    assert digest(stage/'accepted-original-source.json')==provision['actorSelectorOutputSHA256']
    pinned_source=J(stage/'stock-source.json')
    tiles={a['id']:a['sha256'] for a in pinned_source['stream-v1']['tiles']}
    return provision,J(initial),J(stage/'stock-static-pins.json'),tiles,pinned_source['oldAtlasSHA']

def read_arms(raw,i,q):
    expected=q['native'];assert set(expected)==set(ARMS)
    frames={}
    for name in ARMS:
        p=raw/f'{i}-{name}.png';im=np.asarray(Image.open(p).convert('RGBA'))
        row=expected[name]
        assert im.shape==(760,1200,4) and im.dtype==np.uint8
        assert digest(p)==row['png'],p
        assert H(im.tobytes())==row['RGBA'],p
        assert H(im[::-1].tobytes())==row['pixels'],p
        frames[name]=im
    old=frames['old'];assert all(np.array_equal(p[:,:,3],old[:,:,3]) for p in frames.values())
    assert np.array_equal(old,frames['off']) and np.array_equal(old,frames['restored'])
    assert expected['old']['png']==expected['off']['png']==expected['restored']['png']
    return frames

def queues(q):
    old=q['native']['old'];ref=q['queueOriginal']
    assert H(json.dumps(ref,separators=(',',':'),ensure_ascii=False).encode())==old['queueSHA']
    source={k:[x for x in ref if x[0]==k] for k in ('crown','shadow','aircraft')}
    assert len(source['crown'])==len(source['shadow'])==1
    assert source['crown'][0][3]==source['shadow'][0][3]
    a=old['airRoster'];assert a and old['planeDraws']==len(source['aircraft'])
    assert all(x in [p[2:6] for p in source['aircraft']] for x in a)
    assert q['original']>0 and q['original']<=q['total'] and q['sourceVersion']>=0
    off=q['native']['off'];root=old['physical'][0];shade=old['physical'][1]
    assert [root['role'],shade['role']]==['crown','shadow']
    assert root['args']==shade['args']==[4,6,5123,0,q['total']]
    for p in (root,shade):
        assert p['samples']==4 and p['depthTest'] and p['depthFunc']==515 and p['blend']
        assert p['program']>0 and p['vao']>0
    assert (root['a2c'],root['depthWrite'],root['srcAlpha'],root['dstAlpha'])==(True,True,0,1)
    assert (shade['a2c'],shade['depthWrite'],shade['srcAlpha'],shade['dstAlpha'])==(False,False,1,771)
    assert q['mat']['forceSingleShadow'] is True and q['mat']['transparentShadow'] is True and q['mat']['sideShadow']==2
    stable=('crown','shade','planeDraws','airRoster','calls','triangles','queueSHA')
    for k,v in q['native'].items():
        assert all(v[id_]==old[id_] for id_ in stable) and v['crown']==v['shade']==1
        assert len(v['physical'])==2 and v['physical'][1]==shade
        x=v['physical'][0]
        expect=old if k in ('old','restored','aircraftA','aircraftB') else off
        assert x==expect['physical'][0]
        assert all(x[k2]==val for k2,val in root.items() if k2 not in ('program','vao'))
    assert off['physical'][0]['program']!=root['program']
    return {'calls':old['calls'],'triangles':old['triangles'],
            'oldCrownGL':[root['program'],root['vao']],
            'markedCrownGL':[off['physical'][0]['program'],off['physical'][0]['vao']],
            'unchangedOriginalShadowGL':[shade['program'],shade['vao']],
            'shadowProof':'Original shader body, queue item, instanced GL submission, program/VAO and flags only; no hidden per-sample alpha claim.',
            'registeredOpaqueAircraftSourceEntries':len(a),'oldQueueSHA256':old['queueSHA']}

def registration(q,i,provision,tiles):
    e=provision['immutableWords'][i//2];r=q['register']
    assert [x['id'] for x in r]==list(range(1,len(e)+1))
    assert [x['words'] for x in r]==e
    assert [x['expectedTile'] for x in r]==list(EXPECTED_TILES[i//2])
    assert len({x['slot'] for x in r if x['slot']>=0})==sum(x['slot']>=0 for x in r)
    top_tiles={k:(h,warm) for k,h,warm in q['admittedHeightTiles']}
    assert len(top_tiles)==4 and {k:x[0] for k,x in top_tiles.items()}==tiles
    selected={}
    for z in r:
        assert z['projectedEpoch']==q['sourceVersion']
        if z['slot']<0:
            assert (z['slot'],z['tuple'],z['actualTile'],z['liveSlant'],z['horizontal'],z['admitted'])==(-1,None,None,None,None,False);continue
        assert z['tuple'] is not None and as_words(z['tuple'])==z['words']
        x,y,ww,h,w,family,tone=z['tuple'];assert all(map(math.isfinite,z['tuple'])) and h>0 and w>0 and family in (0,1,2,3)
        slant=math.dist(q['pose'],(x,y+.63*h,ww));hd=math.hypot(x-q['pose'][0],ww-q['pose'][2]);assert abs(slant-z['liveSlant'])<1e-8 and abs(hd-z['horizontal'])<1e-8
        if z['admitted']:
            assert 0<=z['slot']<q['original'] and z['actualTile']==z['expectedTile'] and top_tiles[z['actualTile']][1]
            assert 50<=slant<=90 and hd>50
            selected[z['id']]=z['tuple']
    return selected

def visible(q,imgs,selected):
    P,V=card.matrix(q['matrixP']),card.matrix(q['matrixV']);eye=np.array(q['pose'],dtype=np.float64)
    assert np.max(abs(np.linalg.inv(V)[:3,3]-eye))<1e-8
    assert abs(P[1,1]-1/math.tan(math.radians(26.5)))<1e-13 and abs(P[0,0]/P[1,1]-760/1200)<1e-13
    vp=P@V
    delta=lambda tag:imgs[tag+'A'][:,:,:3].astype(np.int16)-imgs[tag+'B'][:,:,:3].astype(np.int16)
    in_union=delta('union');union=(in_union!=0).any(-1);full_union=(in_union==POS).all(-1)
    difference=delta('id0');id_diff=(difference!=0).any(-1)
    a,b=(imgs[k][:,:,:3] for k in ('id0A','id0B'))
    high=(a==255)&(b==0);low=(a==0)&(b==255)
    code=high.astype(np.uint8)@[1,2,4];binary=(high|low).all(-1)&(imgs['old'][:,:,3]==255)
    allowed=np.isin(code,list(selected));pure=binary&full_union&allowed
    wrong_id=int((binary&full_union&~allowed).sum());unknown_outside_union=int((binary&allowed&~full_union).sum())
    role_chg=np.logical_or.reduce([np.any(imgs[k]!=imgs['old'],axis=2) for k in MARKS])
    xy=np.argwhere(union|role_chg|id_diff)[:,[1,0]]
    union_support=np.zeros(len(xy),bool);results={}
    for r in q['register']:
        k=r['id'];detected=pure&(code==k);hit=np.argwhere(detected)[:,[1,0]]
        poly=card.projected(selected[k],eye,vp,1200,760) if k in selected else np.empty((0,2))
        union_support|=card.intersects(poly,xy)
        spill=int((~card.intersects(poly,hit)).sum());count=len(hit)
        if count:
            lo=hit.min(0);hi=hit.max(0)+1;extent=(hi-lo).tolist()
            sub=detected[lo[1]:hi[1],lo[0]:hi[0]]
            cc,n=label(sub,np.ones((3,3),np.uint8));big=int(np.bincount(cc.ravel(),minlength=n+1)[1:].max())
        else:
            extent=[0,0];big=0
        results[k]={'admitted':k in selected,'pure':count,'largest8':big,'extent':extent,'outsideOwn':spill,
                    'legible':bool(count>=64 and big>=24 and min(extent)>=9 and not spill)}
    outside=np.zeros(union.shape,bool);outside[xy[:,1],xy[:,0]]=~union_support
    clr=int((outside&role_chg).sum());uspill=int((outside&union).sum());idspill=int((outside&id_diff).sum())
    ctl={}
    for key in ('near','far','aircraft'):
        d=delta(key);s=(d==POS).all(-1)
        ctl[key]=[int(s.sum()),int((s&union).sum())]
    leg=[k for k,a in results.items() if a['legible']]
    pass_=not any([clr,uspill,idspill,wrong_id,unknown_outside_union]+[r['outsideOwn'] for r in results.values()]) and all(p[0]>0 and p[1]==0 for p in ctl.values())
    return {'purePixels':int(pure.sum()),'fullUnionPixels':int(full_union.sum()),'unionPixels':int(union.sum()),
            'mixedOrUnknownUnassigned':int((union&~pure).sum()),'fullUnknownNonregisteredIDs':wrong_id,
            'fullRegisteredEndpointOutsideUnion':unknown_outside_union,'anyRGBAOutsideExactOriginalCard':clr,
            'unionRGBOutsideExactOriginalCard':uspill,'identityRGBOutsideExactOriginalCard':idspill,
            'protectedControlsPureAndAnyOriginalRoleOverlap':ctl,'legs':leg,'register':results,'correctScope':pass_}

def replay(stage,raw,initial,expected_manifest):
    mandate,phaseone,pins,tiles,atlas=check_sources(stage,initial,expected_manifest)
    raw_receipt=raw/'receipt.json';n=J(raw_receipt)
    assert n['base']==phaseone['base'] and n['authority']==SIG and n['gate']==digest(stage/'GATE.md')
    d=n['dispatch'];assert d['mode']=='dispatch' and d['view']==0 and d['site']=='kings-woodland-view' and d['t']==0
    assert d['origin']==phaseone['dispatch']['origin']
    assert n['begin']=={'id':'start','trusted':True}
    rows=[];all_author_counts=True
    for i,obs in enumerate(n['frames']):
        assert i<4 and obs['name']==NAMES[i]
        p=raw/(obs['name']+'.json');assert digest(p)==obs['metadata'];q=J(p)
        f=q['flight'];o=q['origin'];assert o==d['origin']
        assert q['name']==obs['name'] and q['distanceM']==obs['d'] and f['time']==obs['actualTime'] and q['pose']==obs['pose'] and q['sourceVersion']==obs['revision']
        threshold=rows[-1]['actualM']+5 if i%2 else (120 if not i else 240)
        assert q['thresholdM']==threshold and 0<=q['distanceM']-threshold<=5.5
        assert abs(math.hypot(f['x']-o['x'],f['z']-o['z'])-q['distanceM'])<1e-9
        assert f['speed']>0 and f['heading']==3.4033920413889422 and f['bank']==0 and f['throttle']==.56 and f['status']=='flying' and not f['stalled'] and not f['engineOut']
        assert not rows or q['distanceM']>rows[-1]['actualM'] and f['time']>rows[-1]['time']
        assert q['metric']==METRIC and q['ownerMatrix']==[ID_4,ID_4]
        assert len(q['fields'])==12 and q['fields'][3:10]==pins['index-position-uv-shaders']
        assert [q['atlas'][k] for k in ('w','h','uri')]==[1024,512,'/art/canopy.webp']
        shots=read_arms(raw,i,q);actual=registration(q,i,mandate,tiles)
        result=visible(q,shots,actual)
        author=q['scored']
        same=bool(author and author['unionPixels']==result['unionPixels'] and author['unionFull']==result['fullUnionPixels']
          and author['purePixels']==result['purePixels'] and author['legible']==result['legs']
          and author['register']==[dict(id=k,**v) for k,v in result['register'].items()]
          and author['protected']==result['protectedControlsPureAndAnyOriginalRoleOverlap']
          and author['allSignedOutside']==result['anyRGBAOutsideExactOriginalCard']
          and author['unionOutside']==result['unionRGBOutsideExactOriginalCard'])
        all_author_counts &= same
        result.update({'pose':q['name'],'actualM':q['distanceM'],'time':f['time'],'sourcesEpoch':q['sourceVersion'],
                       'metadataSHA256':obs['metadata'],'allLocalOpticalCountsMatchAuthor':same,
                       'costAndAuthority':queues(q),'everyRGBAArmTopBottomAndPNGSHARechecked':True})
        rows.append(result)
    pairs=[]
    for i in range(0,len(rows)-1,2):
        a=rows[i]['legs'];b=rows[i+1]['legs'];both=sorted(set(a)&set(b))
        pairs.append({'primary':a,'companion':b,'sameReadablyPersistent':both,'fixedOpticalMinimum':len(a)>=4 and len(both)>=2})
    full=bool(n['complete'] and len(rows)==4 and not n['errors'] and not n['scoringErrors'])
    if full:
        assert n['atlasHTTP']['sha256']==atlas and n['atlasHTTP']['status']==200 and n['atlasHTTP']['count']>0
    official_pass=bool(n['pass'])
    safe=bool(full and all_author_counts and all(p['fixedOpticalMinimum'] for p in pairs) and all(r['correctScope'] for r in rows))
    return {'scope':'Independent stock-only optics in one unchanged virtual Kings route. No art candidate/mount, modern natural-tree inventory or individual MSAA sample positions.',
            'originalSelectionSHA256':SIG,'frozenBuildSHA256':expected_manifest,'firstNativeIntakeSHA256':INITIAL,
            'rawReceiptSHA256':digest(raw_receipt),'complete':full,'actualObserverErrors':n['errors'],'scoreErrors':n['scoringErrors'],
            'independentAndAuthorCountsMatch':all_author_counts,'paired':pairs,'producerPrelockPassed':official_pass,
            'qualifiesOnlyForLaterDetachedArtReview':safe and official_pass,'rows':rows}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('stage',type=Path)
    p.add_argument('raw',type=Path)
    p.add_argument('first_receipt',type=Path)
    p.add_argument('--approved-manifest-sha256',default=MANIFEST)
    args=p.parse_args()
    print(json.dumps(replay(args.stage,args.raw,args.first_receipt,args.approved_manifest_sha256),indent=2,allow_nan=False))
