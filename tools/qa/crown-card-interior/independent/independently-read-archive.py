#!/usr/bin/env python3
"""Check detached synthetic native readbacks, with no access to an active renderer."""
import argparse,gzip,hashlib,json,sys
from pathlib import Path
import importlib.util
import numpy as np
nested=Path(__file__).with_name('check-actor-case.py')
meta=importlib.util.spec_from_file_location('actor_check',nested)
C=importlib.util.module_from_spec(meta);sys.modules[meta.name]=C;meta.loader.exec_module(C)
G=C.G;R=C.REQ;M=C.M
H=lambda b:hashlib.sha256(b).hexdigest()
FROZEN_CAMERA_SOURCE='c09fc7df320456500ba6f87f2464fb5fcebf67a6259b9e57b655e61f44324545'


def pair_motion(left,right):
    a,b=(left,right)
    views=[a[0],b[0]];charts=[a[1],b[1]];tex=[a[3],b[3]]
    profile=[]
    for role in (5,6):
        w=next(o['center']for o in G.CFG['fixedPrimitives']if o['id']==role)
        a5=G.physical_anchor_at_both(G.xyz(w),views,charts,(0,0),[a[2]==role,b[2]==role],tex,1)
        R(a5 is not None and all(x['ownTriangle']==role for x in a5),'fixed actual simultaneous same-eye tap anchor unsupported')
        profile.append(a5)
    gap=np.asarray([m['cameraDepth']for m in profile[1]])-np.asarray([m['cameraDepth']for m in profile[0]])
    motions=np.asarray([[m['floatingXY']for m in k]for k in profile])
    d=float(np.linalg.norm(np.diff(np.diff(motions,axis=1),axis=0)))
    R((gap>=1.8).all()and d>=1.5,'not optically qualified repeated physical depth/motion')
    return {'bothSamePhysicalAnchors':profile,'actualDepthSeparationM':gap.tolist(),'actualDifferentialNativePixels':d}


def main():
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument('stage',type=Path,help='fixture directory with its immutable authority')
    a.add_argument('raw',type=Path,help='actual raw readback directory')
    a.add_argument('--manifest',required=True,help='literal preapproved source manifest SHA256')
    a.add_argument('--partial',action='store_true',help='log available observations without claiming acceptance')
    opts=a.parse_args()
    S,D=opts.stage,opts.raw
    mani=(S/'FROZEN.sha256').read_bytes()
    R(opts.manifest==H(mani),'wrong fully sealed synthetic run')
    for row in mani.decode().splitlines():
        want,name=row.split(None,1);R(H((S/name).read_bytes())==want,f'source custody {name}')
    f=(S/'source/fixture.json').read_bytes();R(H(f)==FROZEN_CAMERA_SOURCE,'literal synthetic case or art changed')
    F=json.loads(f);cal=F['poses']
    signed=(D/'receipt.json').read_bytes();r=json.loads(signed)
    R(r['preset']==opts.manifest and r['scene']==H(f),'archive belongs to some other run')
    R(r['start']['trustedDOMButton'] is True and r['start']['context']['r187']=='187','trusted synthetic start')
    if not opts.partial:R(r['complete']and not r['errors'] and len(r['poses'])==22,'not a complete undisturbed prescribed run')
    out=[];got={};old_id=None;program=None
    for k,spec in enumerate(r['poses']):
        name=spec['name'];B=D/name
        raw=(B/'pose.json').read_bytes();R(H(raw)==spec['sha'],'actual saved synthetic pose digest')
        q=json.loads(raw);plan=cal[k]
        R(q['pose']['key']==name==plan['key'] and q['index']==plan['i']==k and q['ep']==plan['epoch']
          and q['pose']['block']==plan['block'] and q['pose']['caseNo']==plan['caseNo']
          and q['eye']==plan['eye'] and q['P']==plan['P']
          and np.max(np.abs(np.asarray(q['V'])-np.asarray(plan['V'])))<1e-13,
          'not the sealed same scene physical synthetic camera row')
        R(len(q['files'])==spec['arms'] and len(q['raw'])==spec['raw'],'incomplete frame receipt')
        imgs={}
        for t,p in q['files'].items():
            im=M.load_rgba(B/(t+'.png'),p['png'],p['topRGBA'])
            R(H(im[::-1].tobytes())==p['rawGLbottom']==q['records'][t]['readback'],'unmatched Chromium actual default draw')
            imgs[t]=im
        rawsurf={}
        for t,p in q['raw'].items():
            b=(B/p['file']).read_bytes();s=gzip.decompress(b)
            R(H(b)==p['gzip'] and H(s)==p['bottomRGBA'] and p['size']==[1032,516],
                'native unfiltered per-slot atlas digest')
            rawsurf[t]=np.frombuffer(s,dtype='u1').reshape(516,1032,4)
        y,inputs=C.check_case(q,imgs,rawsurf)
        R(old_id is None or q['oldCarrier']==old_id,'original draw owner/typed epoch switched across whole same scene')
        nextp=[y['realOldProgram'],y['realCandidateProgram'],y['actualFixtureShadowProgramAndVAO'],q['privateIds']]
        R(program is None or program==nextp,'old/candidate/aux program or private attachment changed across camera route')
        old_id=q['oldCarrier'];program=nextp
        out.append({'key':name,**y})
        if inputs:got[name]=inputs
        print(f"{k:2d} {name}: {y.get('strongGT2',y.get('colorCount'))} witnessed local, {y['calls']} unchanged scene calls",file=sys.stderr,flush=True)
    p={}
    for a,b in (('lateral-left','lateral-right'),('calibration-center','calibration-advance')):
        if a in got and b in got:p[a+' → '+b]=pair_motion(got[a],got[b])
    if not opts.partial:R(len(p)==2,'not enough completed true qualified movement covers')
    print(json.dumps({'scope':'Independent controlled synthetic exact chart proof, no playable PEI or aesthetic claim.',
        'rawReceiptSHA256':H(signed),'complete':r['complete'],'errors':r['errors'],
        'allNumericalNativeChecksSatisfied':bool(r['complete'] and not r['errors'] and len(p)==2 and len(out)==22),
        'rows':out,'pairs':p},indent=2,allow_nan=False))
if __name__=='__main__':main()
