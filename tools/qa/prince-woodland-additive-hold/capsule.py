#!/usr/bin/env python3
"""Verify the four frozen Prince additive HOLD observations, without opening a browser.

Optional --raw authenticates all original PNG/RGBA readbacks and reconstructs this
compact derived capsule. Default verification uses the archived derived signals:
it is not an independent recreation of source PNGs or new visual acceptance.
"""
import argparse
import gzip
from hashlib import sha256
import importlib.util
import json
from pathlib import Path

import numpy as np

SIZE = (760, 1200)
H, W = SIZE
NATIVE = '277603378c6a8634ba03414e69eb6f968f53095c779f31350aa3622d63d67d4c'
INDEPENDENT = '79cc8e454ffe6e310689ee16fcfb671111bc0e403b18ab3f8bda40cdc3728481'
AUTHORITY = 'efbfe0a9529e03e42f0d09878dbcd3f1d799bbdf0c2a38ba37976b1ffdafa0fd'
PRELOCK = '971044584d41ae0829c788865397ecc402237c1aa9ffd05f84dce2a963b53c2c'
TEMPLATES = '9574f1e63ab6da2f222e4cb0d1e412eb536f8bbb0c413e3f46ed8e25940b14e0'
FROZEN = '360a72a9f5e6c9f7dbe1efbf1522f7bdf89ecdfebde50adbe300eaaa1695ae0d'
CONTROLS = ('near', 'far', 'aircraft', 'hard', 'eleven')
OBS = ('oldUnion', 'combinedUnion', 'union')
ADDED = ('combinedUnion','union','id','depth','corner','c0','c1')
ARM_TAGS = ['old','new','off','oldUnionA','oldUnionB','combinedUnionA','combinedUnionB',
            'unionA','unionB','id0A','id0B','id1A','id1B','depthA','depthB',
            'corner0A','corner0B','corner1A','corner1B','corner2A','corner2B','corner3A','corner3B',
            'o0A','o0B','c0A','c0B','o1A','o1B','c1A','c1B','nearA','nearB',
            'farA','farB','aircraftA','aircraftB','hardA','hardB','elevenA','elevenB','again','restored']
STABLE = ('queue','crown','shade','planeRefs','planeDraws','planeRoster','hardCandidate',
          'hardCovered','hardRoster','poseProfile')
OBS_MASKS = tuple(t+s for t in OBS for s in ('Any','Full')) + CONTROLS + ('depthNear','depthDeep')


def req(cond, why):
    if not cond:
        raise ValueError(why)


def digest(data):
    return sha256(data).hexdigest()


def sibling(name):
    p = Path(__file__).with_name(name)
    spec = importlib.util.spec_from_file_location(name, p)
    obj = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(obj)
    return obj


def json_exact(data, expected, why):
    req(digest(data) == expected, why)
    return json.loads(data)


def obs_decode(raw_path, r, admitted, A, G, i):
    from PIL import Image
    full = {}
    for name, hashes in r['native'].items():
        p = raw_path / f'{i}-{name}.png'
        with Image.open(p) as img:
            frame = np.asarray(img.convert('RGBA'))
        req(frame.shape == (*SIZE, 4) and np.all(frame[:,:,3] == 255), 'native viewport/alpha')
        req(digest(p.read_bytes()) == hashes['png'] and digest(frame.tobytes()) == hashes['RGBA'], 'native PNG/RGBA hash drift')
        full[name] = frame
    orig, new = full['old'], full['new']
    req(np.array_equal(orig, full['off']) and np.array_equal(orig, full['restored'])
        and np.array_equal(new, full['again']), 'loss of stock restored or repeated pixels')
    alpha = orig[:,:,3]
    pair = lambda k:(full[k+'A'],full[k+'B'])
    signals = {}
    for key in OBS:
        signals[key+'Any'],signals[key+'Full'] = A.opposed_role(*pair(key),alpha)
    for ctrl in CONTROLS:
        _,signals[ctrl] = A.opposed_role(*pair(ctrl),alpha)
    both = signals['unionFull']
    signals['depthNear'],signals['depthDeep'] = G.depth_anchors(both,*pair('depth'))
    ids,pure = A.pure_new_id([pair('id0'),pair('id1')],both,alpha,admitted)
    req(np.array_equal(pure,ids > 0),'invalid full root evidence')
    for k, group in enumerate(r['triple']):
        for c, role in enumerate(group):
            a = A.difference(*pair('o'+str(k)))[:,:,c]
            b = A.difference(*pair('c'+str(k)))[:,:,c]
            req(np.all(a >= 0) and np.all(b >= 0),'singular endpoint channel wrong sign')
            if role in admitted:
                for tag, mat in (('old',a),('joined',b)):
                    signals[f'{tag}role{role}Any'],signals[f'{tag}role{role}Full'] = mat>0,mat==255
            else:
                req(not a.any() and not b.any(),'unexpected nonadmitted single-role marker')
    extra = {'id':ids,
             'corner':G.corners_from_opposed(both,*[pair(f'corner{j}')for j in range(4)]),
             'delta':np.abs(A.difference(new,orig)).max(2).astype(np.uint8)}
    v,u = np.nonzero(signals['far'] & (extra['delta'] > 0))
    extra['farRGB'] = np.column_stack((u,v,orig[v,u,:3],new[v,u,:3])).astype('<u2')
    return {**{k:np.packbits(m,axis=None,bitorder='little')for k,m in signals.items()},**extra}


def same_keys_and_values(p,q):
    return set(p) == set(q) and all(p[k].dtype == q[k].dtype and np.array_equal(p[k],q[k]) for k in p)


def pack(raw, packet, frames, custody, A, G):
    observed = {}
    for i,r in enumerate(frames):
        observed.update({f'{i}-{k}':v for k,v in obs_decode(raw,r,custody[i][0],A,G,i).items()})
    np.savez_compressed(packet,**observed)


def scope_and_owner(native, A, M, templates_seal):
    req(native['complete'] and native['errors']==[] and native['authority']==AUTHORITY and len(native['frames'])==4,
        'native capture scope or completeness')
    req(native['begin']=={'id':'start','trusted':True}
        and native['dispatch']['departure']=='prince-woodland-view'
        and native['dispatch']['mode']=='dispatch' and native['dispatch']['view']==0, 'exact trusted Dispatch and initial Chase')
    custody=M.NativeArtCustody(A,templates_seal)
    results=[]
    for i,r in enumerate(native['frames']):
        results.append(custody.check(r,i))
        active = [k for k,ids in enumerate(r['binding']['ids']) if ids]
        req(r['armNames']==ARM_TAGS and tuple(r['native'])==tuple(ARM_TAGS),'raw arm ordering or enumeration')
        old=r['native']['old']
        req(old==r['native']['off']==r['native']['restored'] and r['native']['new']==r['native']['again'],
            'native reversible submission')
        for name,arm in r['native'].items():
            has_branch=name in ('new','again') or name.startswith(ADDED)
            family=active if has_branch else []
            req(all(arm[k]==old[k]for k in STABLE) and arm['crown']==arm['shade']==1,
                'stock coowner/pose ordering')
            req(arm['calls']==old['calls']+len(family)
                and arm['triangles']==old['triangles']+(r['binding']['tris']if family else 0)
                and sorted(arm['add'])==family
                and set(arm['linked'])=={'original crown','original shade'}|{f'branch {k}'for k in family},
                'unexpected co-render or count')
    return results


def check_frame(q, obs, independent, ids_source, typed, geom, P, A):
    expected=set(OBS_MASKS)|{'id','corner','delta','farRGB'}|{
        stem+str(k)+mode for k in ids_source for stem in ('oldrole','joinedrole') for mode in ('Any','Full')}
    req(set(obs)==expected,'unexpected derived capsule field')
    def mask(k):
        v=obs[k]
        req(v.dtype==np.uint8 and v.shape==(H*W//8,),f'bad packed mask {k}')
        return np.unpackbits(v,bitorder='little').reshape(SIZE)!=0
    def image(k,dtype):
        v=obs[k]
        req(v.dtype==dtype and v.shape==SIZE,f'bad raster {k}')
        return v
    old,old_full=mask('oldUnionAny'),mask('oldUnionFull')
    joined,joined_full=mask('combinedUnionAny'),mask('combinedUnionFull')
    branch,branch_full=mask('unionAny'),mask('unionFull')
    n,d=mask('depthNear'),mask('depthDeep')
    rawid=image('id',np.dtype('u1'))
    corner=image('corner',np.dtype('<u2'))
    delta=image('delta',np.dtype('u1'))
    changed=delta>0;strong=delta>2;add=joined & ~old
    req(not any((f & ~a).any()for f,a in ((old_full,old),(joined_full,joined),(branch_full,branch),(n,branch_full),(d,branch_full),(rawid>0,branch_full),(corner>0,branch_full)))
        and not (n&d).any() and (corner<4096).all() and set(np.unique(rawid))<=set(ids_source)|{0},
        'unqualified resolved endpoints or ID')
    physical={k:P.exact_closed_branch_projection(*geom[row[-2]],row,q['matrixP'],q['matrixV'],typed[k]['spin'])for k,row in ids_source.items()}
    exact=np.logical_or.reduce(list(physical.values()))
    spill={'changedOutsideActuallyVisibleBranch':int((changed&~branch).sum()),
           'changedOutsideProjectedExactBranch':int((changed&~exact).sum()),
           'markedBranchOutsideProjectedExactBranch':int((branch&~exact).sum()),
           'newCombinedSilhouetteOutsideIndependentBranch':int((add&~exact).sum())}
    count=lambda m:int(np.count_nonzero(m))
    summary=dict(oldUnionAny=count(old),combinedUnionAny=count(joined),addedOutsideOldUnion=count(add),
        lostPureOldFullUnionPixels=count(old_full&~joined_full),actualChangedPx=count(changed),actualRgbStrongGT2=count(strong),
        pureNewRolePx=count(rawid>0),mixedNewRolePx=count(branch&(rawid==0)),
        registeredIndependentGeometryScope={str(k):count(x)for k,x in physical.items()},scopeSpills=spill)
    summary['growthPct']=100*summary['addedOutsideOldUnion']/summary['oldUnionAny']
    req(all(independent[k]==v for k,v in summary.items()),'capsule/signed independent frame mismatch')
    roles={}
    for k in physical:
        a,b=mask(f'oldrole{k}Any'),mask(f'joinedrole{k}Any')
        af,bf=mask(f'oldrole{k}Full'),mask(f'joinedrole{k}Full')
        req(not ((a&~old).any() or (b&~joined).any() or (af&~a).any()or(bf&~b).any()),'isolated mark escapes matching registered union')
        n0,n1=count(a),count(b&~a);m=(rawid==k);s=A.shape(m);spill_k=count(m&~physical[k])
        p={'oldSingleChannelObservedRole':n0,'combinedObservedRole':count(b),'newRelativeSilhouettePx':n1,
           'growthPct':100*n1/n0 if n0 else None,'growthUnder15PctOrNoObservation':100*n1<=15*n0,
           'pureNewRoleConnected':s,'strongWithinNewPure':count(m&strong),
           'pureNewRoleOutsideIndependentlyProjectedRole':spill_k,
           'legible':bool(s['n']>=96 and s['biggest']>=24 and min(s['extent'])>=9 and not spill_k)}
        req(independent['roles'][str(k)]==p and independent['oldRootSameIdentityFullReduction'][str(k)]==count(af&~bf),
            'native individual root evidence mismatch')
        roles[k]=p
    leaders=sum(int(v['legible'])for v in roles.values())
    req(leaders==independent['visibleOriginalRootLeaders'],'independent legibility mismatch')
    controls={}
    for name in CONTROLS:
        m=mask(name)
        if m.any():
            controls[name]={'full':count(m),'changed':count(m&changed)}
    req(controls==independent['protectedFullIndependentRGB'],'protected full role mismatch')
    rgb=obs['farRGB'];vy,ux=np.nonzero(mask('far')&changed)
    req(rgb.dtype==np.dtype('<u2') and rgb.shape==(len(ux),8)
        and np.array_equal(rgb[:,0],ux) and np.array_equal(rgb[:,1],vy) and (rgb[:,2:]<=255).all()
        and np.array_equal(np.abs(rgb[:,2:5].astype('i2')-rgb[:,5:8]).max(1),delta[vy,ux]),
        'literal far-control RGB witness mismatch')
    q0=summary
    passes=bool(q0['oldUnionAny']>0 and q0['addedOutsideOldUnion']*100<=8*q0['oldUnionAny']
        and not q0['lostPureOldFullUnionPixels'] and q0['actualRgbStrongGT2']>=2000 and leaders>=4
        and not any(spill.values()) and all(p['growthUnder15PctOrNoObservation']for p in roles.values())
        and all(not p['changed']for p in controls.values()) and all(k in controls for k in ('near','far','aircraft')))
    req(passes==independent['passesNumericalPrimary'],'frozen primary gate mismatch')
    print(f"{q['distanceM']:9.4f} m | {q0['actualRgbStrongGT2']:5d} strong | {q0['growthPct']:7.3f}% silhouette | {controls['far']['changed']:2d} far-control RGB changes | gate {'PASS' if passes else 'HOLD'}")
    return {'ids':rawid,'corners':corner,'near':n,'deep':d}


def check_parallax(frames, masks, independent, custody, geom, G):
    result=[]
    for k,row in enumerate(independent):
        j0,j1=2*k,2*k+1
        ps,qs=(frames[j0],frames[j1])
        coseq=[i for i in sorted(set(custody[j0][0])&set(custody[j1][0]))
               if np.any(masks[j0]['ids']==i)and np.any(masks[j1]['ids']==i)]
        req(coseq==row['sameVisibleOriginalBranchRoles'],'same ordinary companion roles mismatch')
        def pose(q):return {'P':q['matrixP'],'V':q['matrixV'],'camera':q['pose'],'actualMovementM':q['distanceM']}
        done=[]
        for i in coseq:
            rs=custody[j0][0][i]
            req(rs==custody[j1][0][i],'companion rotated original shape identity')
            m=G.registered_station_support(*geom[rs[-2]],rs,i,pose(ps),pose(qs),masks[j0],masks[j1],custody[j0][1][i]['spin'])
            done.append(m)
        prior=row['fixedNativeUniqueCornerMatching']
        for actual,native in zip(done,prior,strict=True):
            for tag in ('rootId','fixedSites','uniqueProvokedTriangleDonors','sameNearSitesActualCodeInBoth',
                        'sameDeepSitesActualCodeInBoth','passes'):
                req(actual[tag]==native[tag],'frozen station/corner count mismatch')
            if actual['passes']:
                for a,b in zip(actual['anchors'],native['anchors'],strict=True):
                    for tag in ('rawIndexTriangle','literalEBO','actualUniqueProvokingVertexCode',
                                'fixedPositiveBarycentricWeightsTwelfths','readbackTruePixels'):
                        req(a[tag]==b[tag],'same physical triangle changes')
                    req(np.allclose(a['trueFixedWorldXYZ'],b['trueFixedWorldXYZ'],rtol=0,atol=1e-8),'station coordinates')
                for tag in ('positiveCameraDepthGapsM','relativeMotionMagnitudePx'):
                    req(np.allclose(actual['articleGeometry'][tag],native['articleGeometry'][tag],rtol=0,atol=1e-8),
                        'independent physical parallax mismatch')
        r={'advance':qs['distanceM']-ps['distanceM'],'rawPairedRoots':sum(int(x['passes']) for x in done),
           'passed':len(coseq)>=2 and any(x['passes']for x in done)}
        req(5<=r['advance']<=10.5 and abs(r['advance']-row['realForwardAdvanceM'])<1e-10
            and r['passed']==row['frozenDepthAndParallaxPass'],'ordinary forward timing or depth gate mismatch')
        result.append(r)
    return result


def main():
    req(__debug__,'run without Python -O: imported custody helpers intentionally use assertions')
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('archive',type=Path)
    p.add_argument('--authority',type=Path,default=Path(__file__).resolve().parent.parent/'prince-woodland-old-roles'/'approved.json')
    p.add_argument('--raw',type=Path,help='optional full original raw folder, for byte-verified rederivation')
    p.add_argument('--pack-raw',action='store_true',help='write the compact bit packet from supplied original PNGs')
    a=p.parse_args()
    folder=a.archive
    req(digest((folder/'PRELOCK.md').read_bytes())==PRELOCK,'original prospective rule changed')
    auth=json_exact(a.authority.read_bytes(),AUTHORITY,'original signed authority changed')
    receipt=json_exact(gzip.decompress((folder/'native.json.gz').read_bytes()),NATIVE,'exact original receipt changed')
    review=json_exact((folder/'independent.json').read_bytes(),INDEPENDENT,'exact independent receipt changed')
    gseal=json_exact((folder/'template-seal.json').read_bytes(),TEMPLATES,'exact original candidate template seal changed')
    req(review['rawReceiptSHA256']==NATIVE and review['prelockSHA256']==PRELOCK
        and review['frozenManifestSHA256']==FROZEN,'independent receipt belongs to different run')
    P=sibling('independent-branch-projection.py');M=sibling('branch-meta.py')
    G=sibling('native-branch-anchors.py');A=sibling('additive-optical.py')
    frames=receipt['frames'];custody=scope_and_owner(receipt,auth,M,gseal)
    with np.load(folder/'template-position-index.npz',allow_pickle=False)as packet:
        req(set(packet.files)=={f'{j}-{k}'for j in range(4)for k in ('P','E')},'compact geometry fields differ')
        geom={}
        for j in range(4):
            pair=[packet[f'{j}-{k}']for k in ('P','E')]
            req(pair[0].dtype==np.dtype('<f4') and pair[1].dtype==np.dtype('<u2')
                and all(b.ndim==2 and b.shape[1]==3 for b in pair)
                and all(digest(b.tobytes())==r['sha'] for b,r in zip(pair,gseal[j],strict=False)),
                'current analytic projection P/E not pinned to native streams')
            geom[j]=pair
    path=folder/'signed-negative.npz'
    if a.raw is not None:
        req(digest((a.raw/'receipt.json').read_bytes())==NATIVE,'optional original receipt mismatch')
    if a.pack_raw:
        req(a.raw is not None,'--pack-raw requires explicit original raw directory')
        pack(a.raw,path,frames,custody,A,G)
    with np.load(path,allow_pickle=False)as obs:
        req(len(obs.files)==len(set(obs.files))
            and all(len(k)>2 and k[0] in '0123' and k[1]=='-'for k in obs.files),'unknown or duplicate frame field')
        masks=[]
        for i,q in enumerate(frames):
            data={k[2:]:obs[k]for k in obs.files if k.startswith(f'{i}-')}
            if a.raw and not a.pack_raw:
                req(same_keys_and_values(data,obs_decode(a.raw,q,custody[i][0],A,G,i)),
                    'compact raster does not rederive from verified original PNGs')
            masks.append(check_frame(q,data,review['frames'][i],*custody[i],geom,P,A))
        parallax=check_parallax(frames,masks,review['companions'],custody,geom,G)
    req(not review['independentPreregisteredNumericalPass'] and not review['authoredAdditionalPerIdentityFullPreservation']
        and all(x['passed']for x in parallax)
        and all(s['growthPct']>8 and s['protectedFullIndependentRGB']['far']['changed']>0
                for s in review['frames']), 'not the four locked known failures')
    print(f"Verified detached HOLD. Genuine branch motion: {parallax[0]['rawPairedRoots']}/{parallax[1]['rawPairedRoots']} same roots over "
          f"{parallax[0]['advance']:.4f}/{parallax[1]['advance']:.4f} m. No feature or performance claim.")


if __name__=='__main__':
    main()
