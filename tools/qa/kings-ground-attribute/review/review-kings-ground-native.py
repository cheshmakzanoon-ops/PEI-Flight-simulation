#!/usr/bin/env python3
"""Bind the private stock ground observer to the separate preregistered scorer."""
import argparse, hashlib, importlib.util, json, math
from pathlib import Path
import numpy as np

here=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('fixed',here/'check-ground-fixed-stations.py')
ind=importlib.util.module_from_spec(spec);spec.loader.exec_module(ind)
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
J=lambda p:json.loads(p.read_bytes())
V=['28-12','29-12','28-13','29-13']
SIDE=['28-13','29-13']
COVER='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9'
BASE_XZ=(79256.82469726921,9294.468816409564)
ALL_ROLES='old off roleA0 roleB0 settledA0 settledB0 roleA1 roleB1 settledA1 settledB1 raw baseOnly restore'.split()

def original_raw_shape(path,meta):
    m=meta['reads'];assert set(m)==set(ALL_ROLES)
    images={}
    for k,e in m.items():
        p=path/(k+'.png');rgb=ind.image(p);images[k]=rgb
        assert H(p)==e['pngSHA256']
        assert hashlib.sha256(rgb.tobytes()).hexdigest()==e['topDownSHA256']
        assert hashlib.sha256(rgb[::-1].tobytes()).hexdigest()==e['nativeRGBAFromBottom']
    assert np.array_equal(images['old'],images['off']) and np.array_equal(images['old'],images['restore'])
    assert all(np.array_equal(s[:,:,3],images['old'][:,:,3]) for s in images.values())
    old=m['old']
    assert old==m['restore'];base={b[0]:b for b in old['linked']};assert set(base)==set(SIDE)
    for key,p in m.items():
        assert p['calls']==old['calls'] and p['tris']==old['tris'] and p['queueSHA256']==old['queueSHA256']
        assert len(p['linked'])==2 and {x[0] for x in p['linked']}==set(SIDE)
        for row in p['linked']:
            tile,program,vao,detail,texture_unit,cover,cover_unit,depth_write,depth_test=row
            assert depth_write and depth_test and cover==base[tile][5] and detail==base[tile][3]
            assert all(type(x) is int and x>0 for x in (program,vao,detail,cover))
            assert texture_unit>=0 and cover_unit>=0 and texture_unit!=cover_unit
    assert base[SIDE[0]][5]==base[SIDE[1]][5] and base[SIDE[0]][3]!=base[SIDE[1]][3]
    signed_distinct=True;ful=[]
    def delta(x,y):return images[x][:,:,:3].astype('i2')-images[y][:,:,:3].astype('i2')
    for i in range(2):
        u=delta('roleA'+str(i),'roleB'+str(i));v=delta('settledA'+str(i),'settledB'+str(i))
        for d in (u,v):assert np.all(d*np.sign(ind.MAGENTA)>=0)
        q=np.any(u!=0,axis=-1);s=np.any(v!=0,axis=-1)
        assert not np.any(s&~q)
        ful.append({'ordinaryBoundingRole':int(q.sum()),'warmNativeQualifiedRole':int(s.sum()),
                    'fullyPureWarmNativeRole':int((v==ind.MAGENTA).all(-1).sum())})
        signed_distinct&=m['settledA'+str(i)]['linked']!=m['old']['linked']
    return {'nativeOldActiveGroundDraws':base,'eachRoleInjectedSuccessfully':bool(signed_distinct),
            'observedCoverageCounts':ful,'all13PNGsGLTopBottomAndAlphaVerified':True,'queueSHA256':old['queueSHA256'],
            'actualOrdinaryCallsAndTriangles':[old['calls'],old['tris']]}

def audit_ready(meta,pin):
    assert meta['sourceIds']==V and [q['id'] for q in meta['identity']]==V
    assert meta['cover']['sha']==COVER and meta['cover']['box']==[3711,1607,2,4] and meta['cover']['rawBox']==[[10,255]]*8
    assert meta['cover']['version']>=1 and meta['cover']['sourceVersion']>=1
    assert [len(a) for a in meta['armedVersions']]==[4,4]
    assert all(type(a[k]) is int and a[k]>=0 for a in meta['armedVersions'] for k in (0,1,3))
    by={x['id']:x for x in meta['identity']}
    assert len({t['image'] for t in by.values()})==4
    for a in by.values():
        id_=a['id'];b=a['verified'];i,j=map(int,id_.split('-'))
        assert b['id']==id_ and b['sha']==pin[id_] and a['lod']==112 and a['status']=='ready'
        assert a['ready']==a['readyValue'] and a['clock']-a['readyValue']>=.38
        assert a['detailBox']==[i/32,j/22,32,22] and a['textureEpoch'][0]>0
    a,b=by[SIDE[0]],by[SIDE[1]];N0,N1=by[V[0]]['readyValue'],by[V[1]]['readyValue']
    assert a['cardinal'][1]==b['readyValue'] and b['cardinal'][3]==a['readyValue']
    assert a['cardinal'][0]==N0 and a['diagonal'][0]==N1 and b['cardinal'][0]==N1 and b['diagonal'][3]==N0
    assert a['clock']==b['clock'] and a['cardinal'][1]<a['clock']-.379999 and b['cardinal'][3]<b['clock']-.379999
    return True

def replay(stage,raw):
    assert H(stage/'PRELOCK.md')==ind.AUTHORITY
    for file in ('SOURCE.sha256','BUILT.sha256'):
        for line in (stage/file).read_text().splitlines():
            sha,dest=line.split(None,1)
            rel=stage if file=='SOURCE.sha256' else stage/'sealed-stock'
            p=ind.absolute(rel,dest);assert H(p)==sha,dest
    a=J(raw/'receipt.json'); assert a['sourceIds']==V and not a['errors']
    q=a['dispatch'];assert q['mode']=='dispatch' and q['view']==0 and q['route']=='kings-woodland-view' and q['t']==0
    source=J(stage/'ground-receiver-forecast.json')['realOriginalFourDetailOwners'];rows=[]
    for i,c in enumerate(a['frames']):
        p=raw/str(i);m=J(p/'raw-metadata.json')
        assert c['reads']==m['reads'] and c['progress']==m['progress'] and c['trueFlight']==m['trueFlight'] and c['signatures']==m['signatures']
        assert c['exactOriginalAlphaQueueAndRestores'] and m['begin']=={'id':'start','trusted':True}
        assert [s['id'] for s in m['signatures']]==[s['tile'] for s in m['cuts']]==SIDE
        f=m['trueFlight'];assert f['status']=='flying' and not f['engineOut'] and not f['stalled'] and f['heading']==3.4033920413889422 and f['throttle']==.56 and f['bank']==0
        d=math.hypot(f['x']-BASE_XZ[0],f['z']-BASE_XZ[1]);assert abs(d-m['progress'])<1e-8
        gate=rows[-1]['distanceM']+5 if i else 240
        assert gate==m['threshold'] and 0<=m['progress']-gate<=5.5
        rain=audit_ready(m,source);old=original_raw_shape(p,m)
        handoff={k:x for k,x in m.items() if k in ('P','V')};handoff['camera']=m['eye'];handoff['distanceM']=m['progress'];handoff['images']={};handoff['geometry']={}
        handoff['originalOwnerValidation']={'exactOriginalPhysics':True,'exactNoOpAndRestore':True,'exactNaturalDrawScope':True,
          'sameActualGroundAndCover':True,'fourOldDetailOwnersFullySettled':rain,'oldGlSamples':4}
        mp={'westA':'settledA0','westB':'settledB0','eastA':'settledA1','eastB':'settledB1','old':'old','off':'off','restored':'restore','texture':'raw','base':'baseOnly'}
        for k,z in mp.items():
            q=m['reads'][z];handoff['images'][k]={'file':z+'.png','pngSHA256':q['pngSHA256'],'rgbaTopDownSHA256':q['topDownSHA256'],'rgbaBottomUpSHA256':q['nativeRGBAFromBottom']}
        for k,s,g in zip(('west','east'),m['signatures'],m['cuts'],strict=True):
            assert (g['position'],g['uv'],g['index'])==(113**2,113**2,112**2*6)
            handoff['geometry'][k]={'tile':s['id'],'worldMatrix':s['matrixWorld'],'n':112,'positionSHA256':s['position'],
              'indexSHA256':s['indices'],'uvSHA256':s['tex'],'oldLinkedProgramSHA256':s['shader'],
              'worldTriSubsetFromAttestedDraw':g['triangles']}
        r=ind.replay_case(handoff,p)
        r.update({'rawFrameMetaSHA256':H(p/'raw-metadata.json'),'oldNativeValidation':old,'actualTime':f['time']})
        rows.append(r)
    complete=bool(a['complete'] and len(rows)==2)
    return {'scope':'Detached strictly original old direct texture/lighting causality evidence. No repair, feature, photo-real, plant, or physical claim.',
      'sourceManifest':H(stage/'SOURCE.sha256'),'buildManifest':H(stage/'BUILT.sha256'),'nativeReceipt':H(raw/'receipt.json'),
      'prospective':ind.AUTHORITY,'twoActualOriginalFramesComplete':complete,
      'strongRegisteredDirectDetailBoth':bool(complete and all(x['directContributes'] for x in rows)),
      'baseOnlyIsolatesTestedOldEffectBoth':bool(complete and all(x['baseSupportsIsolatedCause'] for x in rows)),
      'rows':rows}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('sealed_stage',type=Path);p.add_argument('raw',type=Path);a=p.parse_args()
    print(json.dumps(replay(a.sealed_stage,a.raw),indent=2,allow_nan=False))
