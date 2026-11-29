#!/usr/bin/env python3
"""Independent check of predeclared fixed visible branch anchors between real neutral native draws.
This is not a producer for visible points; a conservative same-triangle native proof is supplied first.
"""
import math
import numpy as np

def mat(x):
    a=np.asarray(x,dtype=np.float64).reshape(4,4,order='F');assert np.isfinite(a).all();return a

def projection(world, P, V, require_on_frame=True):
    a=V@np.r_[world,1.];g=P@a
    assert g[3]>0 and (not require_on_frame or np.all(abs(g[:3])<=g[3])), 'source anchor not in real image'
    return np.array([600.*(1.+g[0]/g[3]),380.*(1.-g[1]/g[3])]),float(-a[2])

def role_anchor_pair(source_seven_words, immutable_anchor_world_xyz, primary, companion, native_verified_hits):
    off=companion['actualMovementM']-primary['actualMovementM'];assert 5.0<=off<=10.5
    matrices=[(mat(r['P']),mat(r['V']))for r in (primary,companion)]
    eye=np.linalg.inv(matrices[0][1])[:3,3];assert np.max(abs(eye-primary['camera']))<1e-8
    other=np.linalg.inv(matrices[1][1])[:3,3];assert np.max(abs(other-companion['camera']))<1e-8
    assert len(immutable_anchor_world_xyz)==2 and len(native_verified_hits)==2
    assert all(len(row)==2 and all(type(x) is bool and x for x in row)for row in native_verified_hits), 'not both visible physical anchor identities'
    reported=[];projected=[]
    for world in immutable_anchor_world_xyz:
        w=np.asarray(world,dtype='f8');assert w.shape==(3,) and np.isfinite(w).all()
        projected.append([projection(w,*a)for a in matrices]);
    for abc in projected:reported.append(dict(primaryScreen=abc[0][0].tolist(),companionScreen=abc[1][0].tolist(),primaryDepth=abc[0][1],companionDepth=abc[1][1],motion=(abc[1][0]-abc[0][0]).tolist()))
    depth0=projected[1][0][1]-projected[0][0][1];depth1=projected[1][1][1]-projected[0][1][1]
    actual_diff=np.asarray(reported[1]['motion'])-np.asarray(reported[0]['motion']);disp_norm=float(np.linalg.norm(actual_diff))
    stem=np.asarray(source_seven_words[:3]);h=source_seven_words[3];ray=eye-(stem+[0.,h*.5,0.]);n=ray/np.linalg.norm(ray)
    d=np.clip((n[1]-.19)/(.80-.19),0,1);p=d*d*(3-2*d);center=stem+[0.,h*(.47+.18*p),0.]
    plane_motion=[]
    for w in immutable_anchor_world_xyz:
        w=np.asarray(w);d=n@(w-eye);assert abs(d)>1e-8
        t=(n@(center-eye))/d;assert t>0
        plane=eye+(w-eye)*t; q=[projection(plane,*a,False)[0]for a in matrices];plane_motion.append(q[1]-q[0]);
    residual=float(np.linalg.norm(actual_diff-(plane_motion[1]-plane_motion[0])))
    return dict(realOrdinaryNeutralForwardDistanceM=off,bothAnchorsActuallyOpticalAccordingToIndependentProof=True,
                positiveCameraDepthGapsM=[depth0,depth1],relativeMotionVectorPx=actual_diff.tolist(),relativeMotionMagnitudePx=disp_norm,
                fixedFirstOldPlaneCounterfactualResidualPx=residual,planesNote='Descriptive only; compares first rays to one fixed original plane, not exact moving billboard.',
                anchors=reported,meetsFrozenDepthAndDisplacement=bool(depth0>=3 and depth1>=3 and disp_norm>=1.0))
