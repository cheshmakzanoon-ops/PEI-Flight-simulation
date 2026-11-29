#!/usr/bin/env python3
"""Read-only audit of the separate controlled synthetic canopy-chart fixture.
The caller supplies raw PNGs and unmodified actual GPU texture bytes for a case.
This does not create or steer a renderer.
"""
from hashlib import sha256
import importlib.util
from pathlib import Path
import json
import sys
import numpy as np


def companion(name):
    p=Path(__file__).with_name(name)
    s=importlib.util.spec_from_file_location(name,p)
    q=importlib.util.module_from_spec(s);sys.modules[name]=q;s.loader.exec_module(q)
    return q


G=companion('native-ray-oracle.py')
M=companion('native-scope-score.py')
REQ=M.demand
AW,AH=1032,516
DEPTH=16777215
CARD='unchanged-two-card-carrier'


def cast_view(meta):
    return G.View.native({**meta,'nativeSize':[meta['width'],meta['height']]})


def r_data(meta):
    REQ(meta['ep']==meta['index']+30 and meta['samples']==4 and meta['dpr']==1
        and meta['logDepth'] is True and meta['output']=='srgb'
        and meta['context']['antialias'] is True and meta['context']['alpha'] is True
        and meta['context']['preserveDrawingBuffer'] is True
        and len(meta['sourceRoots'])==2,
        'wrong actual fixture profile')
    REQ(meta['aux']==[{'types':['color/labels/localDepthBits','physicalSeparableTie'],'count':4,'ep':meta['ep']}],
        'unexpected aux geometry-only cost')
    ra=meta.get('auxRestore')
    if ra is not None:
        exp=ra['first']
        REQ(0<ra['naiveColorMismatches']<=ra['count'] and ra['count']>=meta['index']+1 and exp,
            'no measured native clear-state counterexample')
        diff=[key for key,v in exp['before'].items() if v!=exp['naive'][key]]
        REQ(diff==['cClear'] and exp['before']==exp['corrected'],
            'new control did not restore exact native original state')
        a,b=(np.asarray(exp[k]['cClear']) for k in ('before','naive'))
        # Use the literal frozen sRGB clear 0xb2c1c8 and local r187's
        # nonexact inverse exponent (0.41666), not an ideal inverse of
        # the already rounded default framebuffer clear values.
        src=np.asarray([0xb2,0xc1,0xc8],dtype='f8')/255
        rgb=np.where(src<.04045,src*.0773993808,(src*.9478672986+.0521327014)**2.4)
        display=np.where(rgb<.0031308,rgb*12.92,1.055*rgb**.41666-.055)
        REQ(a[3]==b[3] and np.array_equal(rgb.astype('f4'),b[:3].astype('f4'))
            and np.array_equal(display.astype('f4'),a[:3].astype('f4')),
            'naive clear difference is not the exact local r187 working-space conversion')
    p=meta['privateIds']
    ids=[p['target'],*p['colors'],p['depth'],p['tie'],*p['programs']]
    REQ(min(ids)>0 and len(set(ids))==len(ids),'actual private objects alias')
    REQ({u[0] for u in meta['oldCarrier']['attributes']}=={'position','stem','shape','uv'}
        and len(set(meta['oldCarrier']['versions']))<=2,'unexpected actual carrier fields')
    trace=meta['records']
    old=trace['old']
    REQ(set(a[0]for a in old['actual'])==set(v[0]for v in old['queue']) and old['actual'][-1][0]=='original-synthetic-shadow',
        'actual old sorted support')
    old_ca=next(a for a in old['actual'] if a[0]==CARD)
    new_ca=next(a for a in trace['next']['actual'] if a[0]==CARD)
    REQ(old_ca[1]!=new_ca[1] and old_ca[3:]==new_ca[3:]
        and old_ca[3:7]==[True,True,True,True],
        'same geometry path actual linked output/shade/depth')
    for tag in ('next','again','off','zero','restore','failureFallback','afterFault','noLease','unsupportedFormat','unsupportedCamera','changedPose'):
        if tag not in trace:
            continue
        a=trace[tag]
        for k in ('queue','calls','triangles','state'):
            REQ(a[k]==old[k],f'{tag} changes original sorted default queue or physical raster {k}')
        ca=next(t for t in a['actual'] if t[0]==CARD)
        REQ(ca[3:]==old_ca[3:] and all(x==y for x,y in zip(a['actual'],old['actual'],strict=True)if x[0]!=CARD),
            f'{tag} altered actual protected coowner or old card A2C/depth')
        if tag in ('off','restore','failureFallback','noLease','unsupportedFormat','unsupportedCamera','changedPose'):
            REQ(a['real']=='old' and ca[:3]==old_ca[:3],f'{tag}: fallback not linked old program/VAO')
        if tag in ('next','again','zero','afterFault'):
            REQ(a['real']=='live' and ca[:3]==new_ca[:3],f'{tag}: after proof not real candidate')
    return {'realOldProgram':old_ca[1],'realCandidateProgram':new_ca[1],
            'actualFixtureShadowProgramAndVAO':[o[1:3]for o in old['actual']if o[0]=='original-synthetic-shadow'],
            'calls':old['calls'],'triangles':old['triangles'],
            'actualRestorationCount':ra['count'] if ra is not None else None}


def unpack_images(meta,img,endpoint,guard_images):
    v=cast_view(meta);A=v.chart()
    p=G.old_card_projected_closed(v,A)
    old_root=endpoint('oldRoot1');new_root=endpoint('liveRoot1')
    ctrl={'protectedB':endpoint('oldRoot2')}
    for k in ('ground','far','front','wing'):
        if k+'oldA' in img:
            ctrl[k]=endpoint(k+'old')
    report=M.check_frame(meta['pose']['key'],
        dict(old=img['old'],new=img['next'],off=img['off'],again=img['again'],restored=img['restore']),
        old_root,new_root,ctrl,p,guard_images)
    REQ(np.array_equal(img['zero'],img['old']),
        'linked current shader with no role was not exact old')
    hit,hit_full,hitdiff=M.pair(*endpoint('hit'))
    old_m,old_f,_=M.pair(*old_root)
    b_old,b_full,bd=M.pair(*endpoint('oldRoot2'))
    b_seen,b_live_full,bd_new=M.pair(*endpoint('liveRoot2'))
    REQ(np.array_equal(b_old,b_seen) and np.array_equal(b_full,b_live_full) and not (hit&~old_m).any()
        and not (np.any(M.diff(img['next'],img['old'])!=0,axis=2)&~hit).any(),
        'old protected B ownership or signed donor support mismatch')
    # Literal mixed palette response is kept separately. It is not a
    # certificate of sample permutation or the old-only beauty arm.
    report['controls']['protectedB']={'partialAny':int(b_old.sum()),'opaqueFull':int(b_full.sum()),
        'literalRawEndpointDeltaDifferent':int((bd!=bd_new).any(2).sum()),
        'literalMaxDeltaDifference':int(np.abs(bd-bd_new).max()),
        'fullyMarkedIdentityExact':True}
    for k in ('ground','far','front','behind','wing','shadow'):
        if k+'oldA' not in img:
            continue
        signed=endpoint(k+'old');live=endpoint(k+'live')
        mask,full,d=M.pair(*signed);live_mask,live_full,dl=M.pair(*live)
        REQ(np.array_equal(mask,live_mask) and np.array_equal(full,live_full),
            f'{k}: actual inherited signed support/opaque endpoint changed')
        independentlyOffFrustum=False
        if k=='shadow' and not mask.any():
            # This literal original receiver can be below the tilted test
            # image. Negative coverage can only be structural in that case.
            vtx=[(-3,-5.35,-1),(5,-5.35,-1),(5,-5.34,5),(-3,-5.34,5)]
            sh=np.stack([v.clip(x)for x in vtx])
            independentlyOffFrustum=bool(np.all(sh[:,3]>0)and np.all(sh[:,1]<-sh[:,3]))
        if k!='behind':
            REQ(mask.any()or independentlyOffFrustum,f'{k}: missing visible owner proof')
        report['controls'][k]={'partialAny':int(mask.sum()),'opaqueFull':int(full.sum()),
            'independentlyOffFrustum':independentlyOffFrustum,
            'literalRawEndpointDeltaDifferent':int((d!=dl).any(2).sum()),
            'literalMaxDeltaDifference':int(np.abs(d-dl).max())}
        if k=='shadow':
            old_shadow=report['controls'][k]
            orig=meta['records']['old']['actual'];mark=meta['records']['shadowoldA']['actual']
            o=[u[1:3] for u in orig if u[0]=='original-synthetic-shadow']
            m=[u[1:3] for u in mark if u[0]=='original-synthetic-shadow']
            REQ(len(o)==len(m)==2 and o[0]!=o[1] and m[0]==m[1],
                'show what actual marker is (not original transparent program)')
            old_shadow.update(markerDoubleSidedCloneBlendsTwice=True,
                              literalMaximumPartialMarkerCode=int(np.abs(d).max()),
                              originalTransparentSamplePositionsUnproven=True)
    ids=np.zeros(p.shape,dtype=np.uint8);pure=old_f&hit_full
    for group in range(3):
        d=M.diff(*endpoint('code'+str(group)))
        highs=d==255;lows=d==-255;pure &= (highs|lows).all(2)
        for c in range(3):
            if 3*group+c>=8:
                pure&=lows[:,:,c]
            else:
                ids|=highs[:,:,c].astype(np.uint8)<<(3*group+c)
    ids=np.where(pure,ids,0)
    REQ(not np.any(pure&(ids==0)),'pure calibration id zero')
    report['signedOwnPurePrimitivePixels']=int(pure.sum())
    return v,A,report,p,ids,hit


def inspect_atlas(meta,s):
    c,l,z,t=(s[k]for k in ('linear','labels','zbits','tie'))
    REQ(all(a.shape==(AH,AW,4)and a.dtype==np.uint8 for a in (c,l,z,t)),'wrong actual aux readback bytes')
    markers={}
    # Raw readRenderTargetPixels/bottom-left origin; no screenshot flip.
    zz=np.ascontiguousarray(z).view('<f4').reshape(AH,AW)
    REQ(np.isfinite(zz).all() and (zz>=0).all()and (zz<=1).all(),'real aux depth invalid')
    for j in [0,1]:
        cell=l[:,j*516:(j+1)*516,:]
        rgba=c[:,j*516:(j+1)*516,:]
        tie=t[:,j*516:(j+1)*516,0]
        d=zz[:,j*516:(j+1)*516]
        REQ((cell[:,:,:3]==[j+1,31,meta['ep']]).all(),'foreign/empty real slot inside current exact owner')
        gutter=np.ones((516,516),bool);gutter[2:-2,2:-2]=False
        REQ(np.all(cell[gutter,3]==0) and not rgba[gutter].any() and not tie[gutter].any()and np.all(d[gutter]==1),
            'nonempty signed two-texel gutter')
        absent=(cell[:,:,3]==0);present=~absent
        REQ(not rgba[absent].any()and np.all(d[absent]==1)and not tie[absent].any()
            and (rgba[present,3]==255).all()and (d[present]<1).all(),
            'raw real aux colour/empty-depth/label deassociation')
        depths=3.6/(18.1-(2*d[present].astype('f8')-1)*17.9)
        REQ((depths<meta['charts'][j]['d']-.025+1e-5).all(),
            'behind-stock physical donor appeared in the native map')
        markers[j+1]={'rawNonemptyTexels':int(present.sum()),'ties':int((tie>0).sum()),
                      'rawPrimitiveWords':sorted(int(k)for k in np.unique(cell[:,:,3])if k)}
    tex=np.stack([l[:,:,0],l[:,:,3],c[:,:,3]],axis=2)
    return markers,tex


def coords(v,id):
    site=next(q for q in G.CFG['fixedPrimitives'] if q['id']==id)
    p=G.xyz(site['center'])
    xy,_=v.coords(p)
    return tuple(np.floor(xy).astype(int)[::-1])


def check_case(meta,img,surface):
    base=r_data(meta)
    key=meta['pose']['key']
    REQ(all(np.array_equal(img[k][:,:,3],img['old'][:,:,3])for k in img),'whole original destination-alpha changed')
    if meta['pose'].get('step',False):
        v=cast_view(meta)
        p=G.old_card_projected_closed(v,v.chart())
        delta=(M.diff(img['next'],img['old'])!=0).any(2)
        REQ(not (delta&~p).any(),'step outside unpadded old geometry')
        return {**base,'controlledIntermediateOnly':True,'colorCount':int(delta.sum())},None
    ep=lambda name:(img[name+'A'],img[name+'B'])
    neg=[]
    for k in ('staleEpoch','staleGeneration','unsupportedFormat','unsupportedCamera','changedPose','noLease',
              'unknownSlot','failureFallback'):
        if k in img:
            neg.append((k,img[k],None))
    original_reject=M.pair(*ep('reject'))[0]
    for k in ('poison','falseEmpty','tie'):
        if k+'RejectA' in img:
            mal=M.pair(*ep(k+'Reject'))[0]
            neg.append((k,img[k],mal & ~original_reject))
    v,a,report,p,rid,hit=unpack_images(meta,img,ep,neg)
    atlas,tex=inspect_atlas(meta,surface)
    if meta['pose']['caseNo'] in (3,4):
        ctrl='front' if meta['pose']['caseNo']==3 else 'behind';cold=5 if ctrl=='front' else 14
        mm,mf,_=M.pair(*ep(ctrl+'old'));u,uf,_=M.pair(*ep('uncoveredBlock'))
        point=coords(v,cold)
        REQ(uf[point] and np.array_equal(img['next'][point],img['old'][point])and not hit[point],
            'no actual control support or new output through old opaque blocker')
        role=M.pair(*ep('oldRoot1'))[1]
        REQ((mf[point] and not role[point])if ctrl=='front' else (not mm[point]and role[point]and 14 not in atlas[1]['rawPrimitiveWords']),
            'reversed original scene-depth cause not demonstrated')
        report['externalDepthControl']=ctrl
    if 'tie' in img:
        REQ('tied-tie' in surface and np.count_nonzero(surface['tied-tie'][:,0:516,0])>np.count_nonzero(surface['tie'][:,0:516,0]),
            'no actual new independent coplanar tie in the corresponding physical auxiliary map')
        recipe=meta['faults']['station'];y,x=recipe['y'],recipe['x']
        REQ(recipe['orig']==[1,31,meta['ep'],5] and recipe['w']>0 and surface['tied-tie'][y,x,0]>0,
            'unanchored native tie mask/identity')
    if 'wrongA_BActive' in img:
        REQ(np.array_equal(img['wrongA_BActive'],img['BOnly']),'cross-root binding changed A or legitimate B')
        REQ(meta['faults']['throw']=={'expected':True,'defaultPreserved':True,'nativeRestored':True,'admitted':False,'ep':-1},
            'failed private write kept stale product ready')
        report['observedOldFallbackAfterThrow']=True
    if 'unsupportedFormat' in img:
        REQ(meta['faults']['profile']=={'foreignFormat':False,'foreignCamera':False,'changedSameCamera':False,'missing':False},
            'actual wrong-format/camera/lease authority not vetoed')
    if key=='foreign12':
        REQ(12 in atlas[2]['rawPrimitiveWords'],'foreign valid donor was not actually in different slot')
        REQ(np.array_equal(img['BOnly'][coords(v,5)],img['old'][coords(v,5)]),
            'valid foreign colour appeared on A')
    return {**base,**report,'auxMapExact':atlas},(v,a,rid,tex)
