#!/usr/bin/env python3
"""Independent transparent-A/B image math for the preregistered raw additive rehearsal.
This sums actual opposed marks; no id inference from a blended pixel, screenshot crop, or position-only guessing.
Source custody, world geometry no-padding and native state must be checked separately.
"""
from typing import Mapping
import numpy as np
from scipy.ndimage import label

NATIVE_SIZE=(760,1200,4)
EXPECTED=np.array([255,-255,255],dtype='i2')

def _shape(a, expected_alpha=None):
    assert a.dtype==np.uint8 and a.shape==NATIVE_SIZE
    if expected_alpha is not None:assert np.array_equal(a[:,:,3],expected_alpha)

def difference(f,r):return f[:,:,:3].astype('i2')-r[:,:,:3].astype('i2')

def opposed_role(a,b,native_alpha):
    _shape(a,native_alpha);_shape(b,native_alpha)
    d=difference(a,b);assert np.all(d*np.sign(EXPECTED)>=0), 'opposed union direction mismatch'
    return (d!=0).any(2),(d==EXPECTED).all(2)

def pure_new_id(arms, whole_role, native_alpha, known):
    assert len(arms)==2 and 0<len(known)<=12 and not ({0,11}&set(known))
    r=np.zeros(NATIVE_SIZE[:2],dtype=np.uint8);valid=whole_role.copy()
    for k,pair in enumerate(arms):
        a,b=pair;_shape(a,native_alpha);_shape(b,native_alpha)
        high=(a[:,:,:3]==255)&(b[:,:,:3]==0);low=(a[:,:,:3]==0)&(b[:,:,:3]==255)
        for j in range(3):
            if 3*k+j>=4:valid &= low[:,:,j];continue
            valid &= high[:,:,j]|low[:,:,j];r |= high[:,:,j].astype(np.uint8)<<(3*k+j)
    assert not np.any(valid&~np.isin(r,list(known))), 'native full endpoint claims an unknown or forbidden original role'
    return np.where(valid,r,0),valid

def old_and_combined_role_edges(pairs, native_alpha):
    """pairs are [(authorized independent single-root channel->ID tuple, old A/B, combined A/B), ...]."""
    result={}
    for roles,old,combined in pairs:
        assert len(roles)==3 and all(x not in result for x in roles if x)
        for a in [*old,*combined]:_shape(a,native_alpha)
        parent=difference(*old);joined=difference(*combined)
        assert not np.any(parent<0) and not np.any(joined<0), 'single-role channel changed in wrong direction'
        for k,code in enumerate(roles):
            o=parent[:,:,k]>0;v=joined[:,:,k]>0
            if not code:
                assert not o.any() and not v.any(), 'spare channel treated as optical aperture'
            else:
                assert code!=11 and code not in result
                result[code]=(o,v)
    return result

def shape(mask):
    yy,xx=np.nonzero(mask);n=len(xx)
    if n==0:return dict(n=0,biggest=0,extent=[0,0])
    data=mask[yy.min():yy.max()+1,xx.min():xx.max()+1]
    a,nc=label(data,np.ones((3,3),int));count=int(np.bincount(a.ravel(),minlength=nc+1)[1:].max())
    return dict(n=n,biggest=count,extent=[int(np.ptp(xx))+1,int(np.ptp(yy))+1])

def score(old,candidate,restored,old_union,combined_union,branch_union,branch_bits,role_edges, controls:Mapping[str,tuple], independent_projected_branches:Mapping[int,np.ndarray]):
    for a in (old,candidate,restored):_shape(a,old[:,:,3]);
    assert np.array_equal(old,restored), 'native old renderer did not restore the literal frame'
    alpha=old[:,:,3];assert np.all(alpha==255)
    dd=np.max(np.abs(difference(candidate,old)),axis=2);actual=dd>0;strong=dd>2
    [ou,of],[cu,cf],[bu,bf]=[opposed_role(*pair,alpha)for pair in (old_union,combined_union,branch_union)]
    e=old_and_combined_role_edges(role_edges,alpha);new_ids,new_proven=pure_new_id(branch_bits,bf,alpha,e)
    A=int(ou.sum());B=int((cu&~ou).sum());holes=int((of&~cf).sum())
    assert set(e)==set(independent_projected_branches) and all(np.any(m)and m.shape==alpha.shape and m.dtype==np.bool_ for m in independent_projected_branches.values())
    independent_branch_limit=np.logical_or.reduce(list(independent_projected_branches.values()));spill={
        'changedOutsideActuallyVisibleBranch':int((actual&~bu).sum()),
        'changedOutsideProjectedExactBranch':int((actual&~independent_branch_limit).sum()),
        'markedBranchOutsideProjectedExactBranch':int((bu&~independent_branch_limit).sum()),
        'newCombinedSilhouetteOutsideIndependentBranch':int((cu&~ou&~independent_branch_limit).sum()),
    }
    oall=np.logical_or.reduce([a for a,_ in e.values()]);call=np.logical_or.reduce([b for _,b in e.values()])
    # The per-channel edges may not recover the sub-sample latent identity; any observed one-hot coverage still needs the same actual registered union.
    assert not np.any(oall&~ou) and not np.any(call&~cu), 'putative edge support violates full signed original or combined role union'
    roles={};leaders=0
    for role,(a,b)in e.items():
        A0=int(a.sum());Ai=int((b&~a).sum());m=(new_ids==role);pure=shape(m);px=int((m&~independent_projected_branches[role]).sum())
        lead=bool(pure['n']>=96 and pure['biggest']>=24 and min(pure['extent'])>=9 and not px)
        roles[role]={'oldSingleChannelObservedRole':A0,'combinedObservedRole':int(b.sum()),'newRelativeSilhouettePx':Ai,
                      'growthPct':(100*Ai/A0 if A0 else None),'growthUnder15PctOrNoObservation':Ai*100<=15*A0,
                      'pureNewRoleConnected':pure,'strongWithinNewPure':int((m&strong).sum()),'pureNewRoleOutsideIndependentlyProjectedRole':px,'legible':lead}
        leaders+=int(lead)
    peer={k:dict(full=int(full.sum()),changed=int((full&actual).sum()))for k,pair in controls.items()for _,full in [opposed_role(*pair,alpha)]}
    return dict(oldUnionAny=A,combinedUnionAny=int(cu.sum()),addedOutsideOldUnion=B,growthPct=(100*B/A if A else None),growthUnionUnder8PctOrNoObservation=B*100<=8*A,
                lostPureOldFullUnionPixels=holes,oldOpaqueRolePixels=int(of.sum()),actualChangedPx=int(actual.sum()),actualRgbStrongGT2=int(strong.sum()),
                pureNewRolePx=int(new_proven.sum()),mixedNewRolePx=int(bu.sum()-new_proven.sum()),visibleOriginalRootLeaders=leaders,
                protectedFullIndependentRGB=peer,scopeSpills=spill,roles=roles,
                passesNumericalPrimary=bool(A>0 and B*100<=8*A and holes==0 and strong.sum()>=2000 and leaders>=4
                  and not any(spill.values())and all(v['growthUnder15PctOrNoObservation']and not v['pureNewRoleOutsideIndependentlyProjectedRole']for v in roles.values())
                  and all(v['full']>0 and not v['changed']for v in peer.values())))
