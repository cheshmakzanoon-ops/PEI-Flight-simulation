#!/usr/bin/env python3
"""One evaluator-only original COG score. The prepare command has no network path."""
from __future__ import annotations
import sys
sys.dont_write_bytecode=True
import argparse,json,os,re
from pathlib import Path
import numpy as np
from model import check,preflight,sha,normalized,mesh_pin,continuity_pin,windows_pin,positions,predictions,MeshPair,lift,strata_flags,strata_summary
from source import URL,TAG,SIZE,HEAD_SHA,MAX_WIRE,MAX_REQUESTS,prior_parser, Stream, values_in_scope, custody
from score import compare,POLICY

D=Path(__file__).resolve(strict=True).parent
PLAN='9fdb6450d026a8213fe1313ca8fb7d7fc8708d186bef983ca7f01d61cee2cbed'
RULE='5e86cebf40b7c27340e7d0c8d3bdc3bf503c7084c45b54cac6b65c7c9916d49a'
STRATA='37e31e50a6d7a7e4a0b8e021b214a4d05a7922ddea9a5b0a5400273db1f31ca5'
PROTOCOL='c8fe6dbb84013ebb14e5db843b8f1495d84b58a3b09565f5eaf91d9f58061f44'
AUTHORITY='AUTHORITY.json'
MANIFEST='EVALUATOR.sha256'
USED='CONSUMED.once'
RESULT_DIR='AUTHORIZED_SCORE'
LIVE='52b43ee62c4393271fa1474eb85b5e0b49a321adb22b1428cb256e7e1a1ecce0'
REVIEW='7a80e129286566151e78e1a2e8e6ffda6aee7a319f294bdd44d60cf042f5f7f8'
HEX=re.compile(r'[0-9a-f]{64}\Z')
EV_FILES={'model.py','windows.json','native-cell-plan.json','policy.json','evaluate.py','score.py','source.py','test_evaluator.py','README.md','strata.json','protocol.md'}

def dry(repo,modeldir):
    m=MeshPair(modeldir)
    w=preflight(D/'windows.json',windows_pin)
    q=preflight(D/'native-cell-plan.json',PLAN)
    policy=json.loads(preflight(D/'policy.json',RULE))
    check(-lift==policy['exactGameVerticalAlignmentM'] and policy['metrics']==POLICY and policy['nativeGridPlanSHA256']==PLAN
        and policy['source']=={'url':URL,'strongETag':TAG,'objectBytes':SIZE,'primaryHeaderSHA256':HEAD_SHA},'original immutable consistency policy')
    plan=positions(w,m);check(q==normalized(plan),'stored and independently replayed same original 1m sample plan')
    a=Path(repo)/'public/world/terrain.json'
    terrain=json.loads(a.read_bytes())
    check(terrain['verticalDatum']=='CGVD2013' and terrain['unit']=='metre' and terrain['sources'][0]['agency']=='Natural Resources Canada','matched declared game bare-earth datum')
    pred=predictions(plan,m)
    flags=strata_flags(plan,m)
    check(preflight(D/'strata.json',STRATA)==normalized(strata_summary(plan,flags))
          and policy['strataSHA256']==STRATA,'literal source-free core/taper labels for all planned cells')
    preflight(D/'protocol.md',PROTOCOL)
    check(policy['independentProtocolSHA256']==PROTOCOL,'independent numerical contract unchanged')
    return plan,pred,flags,prior_parser(repo)

def check_live(a,b):
    l=json.loads(a);r=json.loads(b)
    check(l['complete'] is True and l['passedVisibleMarker'] is True and l['errors']==[] and
          r['complete'] is True and r['pass'] is True and len(l['frames'])==len(r['frames'])==2,'both old-only native evidence files passed in scope')
    out=[]
    for x,y,low in zip(l['frames'],r['frames'],(127.65,129.5)):
        check(y['time']==x['simSeconds'] and low<=x['simSeconds']<=low+.16 and x['markerGate'] is True and y['pass'] is True,
             'same two originally prelocked old native views')
        roles={'1029','1030','1141','1142'}
        check(x['pureSignedPixels']==y['pure'] and y['pure']>=12000 and y['wholeOldProjectedPixelSquares']>=12000 and
             y['nativeBeyondExactPhysical']==0 and y['alphaAndOffAndRestoreNative'] is True and
             set(x['sameFourNativeParentPurePixels'])==set(y['perRole'])==roles,'live pure, role and original restorations')
        for q in roles:
            a=y['perRole'][q]
            check(a['pure']==x['sameFourNativeParentPurePixels'][q] and a['pure']>=64 and
                 a['outsideIndependentClosed']==a['outsideNative19']==0,'actual original anchored optical role')
        check(y['actualGeometry']=={'position':'ea9d63f5d4d52e601d8bcdba6bf9b4e4f2893954a69f3643d4f1cb91e83dd83b',
           'normal':'25c0b802f5de393db35a237c1df4fa7cb66db176d9d923248c40c231bd906f11',
           'uv':'f86d226f4b033ad084c8e29988d5711cbb09f7d1694610e9d871e97199bb6275',
           'index':'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa'} and
          y['oldPNuvESupportedExceptPerimeterY']==233 and y['perimeterLegalProfiles']=={'0':['112'],'1':['56'],'2':['56'],'3':['112']},
          'independently authenticated exact live E/N/UV and stock-only foreign tile rim P adjustment')
        out.append({'time':y['time'],'nativePure':y['pure'],'projectedWholePixelSquares':y['wholeOldProjectedPixelSquares'],
                    'exactOldExteriorAdjustmentOnly':233})
    return out

def verify_manifest(manifest,stamp):
    b=preflight(manifest,stamp);seen=set()
    for line in b.decode('ascii').splitlines():
        p=line.split('  ')
        check(len(p)==2 and HEX.fullmatch(p[0]) and p[1] in EV_FILES and p[1] not in seen,'exact evaluator-only seal line')
        preflight(D/p[1],p[0]);seen.add(p[1])
    check(seen==EV_FILES,'complete code, registration, documentation and synthetic tests in exact seal')
    return stamp

def canonical_workspace():
    # Authority carries the separately issued original absolute workspace and its directory identity.
    # A copied directory or symlink cannot reuse the same token, even with identical bytes.
    d=D.resolve(strict=True);check(D==d and d.is_dir(),'original evaluator workspace')
    st=d.stat()
    return {'canonicalEvaluatorDirectory':d.as_posix(),'workspaceDeviceInode':[st.st_dev,st.st_ino]}

def anchored_existing(name):
    p=D/name
    check(p.resolve(strict=True)==p and p.is_file() and not p.is_symlink(),'canonical evaluator file address')
    return p

def authorize(a):
    check(HEX.fullmatch(a.approval_sha256) is not None,'approval checksum must come from the parent separately')
    byte=preflight(anchored_existing(AUTHORITY),a.approval_sha256)
    lock=json.loads(byte)
    check(set(lock)=={'schema','purpose','authority','ready','dataSharesOnly','manifestSHA256','geometrySHA256','nativePlanSHA256',
                      'policySHA256','actualOldSHA256','independentOldSHA256','noRetry','canonicalEvaluatorDirectory','workspaceDeviceInode'},
          'explicit bounded source release schema')
    check(lock['schema']==1 and lock['purpose']=='queens-15-16-original-cog-consistency-exactly-once' and
      lock['authority']=='root-to-independent-evaluator' and lock['ready'] is True and lock['noRetry'] is True and
      lock['dataSharesOnly']=='aggregate' and lock['geometrySHA256']==mesh_pin and lock['nativePlanSHA256']==PLAN and
      lock['policySHA256']==RULE and lock['actualOldSHA256']==LIVE and lock['independentOldSHA256']==REVIEW,
      'root must release exactly this evaluator-only native plan and both independent old frames')
    check(all(lock[k]==v for k,v in canonical_workspace().items()),'authorization bound to one original evaluator workspace, not a copy')
    check(isinstance(lock['manifestSHA256'],str) and HEX.fullmatch(lock['manifestSHA256']) is not None,'frozen code seal digest')
    a0=verify_manifest(anchored_existing(MANIFEST),lock['manifestSHA256'])
    views=check_live(preflight(a.actual_old,LIVE),preflight(a.independent_old,REVIEW))
    return {'releaseSHA256':a.approval_sha256,'manifestSHA256':a0,'prequalifiedOldViews':views}

def claim_once(release):
    output=D/RESULT_DIR;used=D/USED
    check(not os.path.lexists(output) and not os.path.lexists(used),'the canonical one-shot evaluator is fresh (no alternatives)')
    fd=os.open(used,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600)
    with os.fdopen(fd,'wb')as u:
        u.write(normalized({'consumed':release,'state':'irreversible canonical pre-request marker'}))
        u.flush();os.fsync(u.fileno())
    output.mkdir(mode=0o700)
    return output

def run(a):
    release=authorize(a)
    plan,pred,flags,parser=dry(a.repository,a.meshes)
    output=claim_once(release['releaseSHA256'])
    import requests
    aggregate=None;ref=None
    with requests.Session() as session:
        stream=Stream(session)
        try:
            ref=values_in_scope(plan,stream,parser)
            aggregate=compare(plan,pred,ref,flags)
        except Exception as exc:
            # Do not expose raw source, data-bearing tracebacks or partially computed scores.
            aggregate={'decision':'HOLD exact original source failed integrity or transport; one-shot consumed','exceptionType':type(exc).__name__}
        finally:
            if ref is not None:ref.fill(np.float32(0.))
        receipt={'scope':'Frozen original vs coarse-derived intact 19. Consistency against the 2020 named fine DTM; may share survey inputs with original overview. No raw points, independent acquisition, refit, collision or playable accuracy claim.',
                 'geometrySHA256':mesh_pin,'geometryContinuitySHA256':continuity_pin,'originalSurveyFreeWindowSHA256':windows_pin,
                 'nativePlanSHA256':PLAN,'policySHA256':RULE,'independentProtocolSHA256':PROTOCOL,'strataSHA256':STRATA,'authority':release,
                 'actualOldSHA256':LIVE,'independentOldSHA256':REVIEW,
                 'alignment':'CGVD2013 unchanged; subtract common .12m virtual rendering lift only','referenceCustody':custody(stream),
                 'result':aggregate}
        (output/'aggregate.json').write_bytes(normalized(receipt))
    print(aggregate['decision'])
    return 0 if aggregate['decision'].startswith('PASS') else 1

def prep(a):
    plan,pred,flags,_=dry(a.repository,a.meshes)
    # Only density, pins and status; no per-centre model interpolation or reference value is printed.
    doc={'status':'ready for independent evaluator only; no author fit, no source touched or access granted',
         'geometrySHA256':mesh_pin,'continuitySHA256':continuity_pin,'nativePlanSHA256':PLAN,'policySHA256':RULE,
         'geometryPredictedForNativeCentres':len(pred),'independentOriginalWindowsSHA256':windows_pin,
         'plannedContactStrata':strata_summary(plan,flags),'unique1mMetricBins':plan['uniqueMetricBins'],'contributingNativeTileOrdinals':plan['compressedBlockOrdinals'],
         'maximumFutureWireBytes':MAX_WIRE,'maximumFutureConditionalRequests':MAX_REQUESTS,'fineSourceRead':False}
    print(normalized(doc).decode().strip());return 0

def main():
    p=argparse.ArgumentParser(description=__doc__)
    a=p.add_subparsers(dest='mode',required=True)
    pp=a.add_parser('prepare',help='pure geometry/version/seal sanity check before authority');pp.set_defaults(fn=prep)
    ap=a.add_parser('authorized-run',help='separate independent custodian only after parent release');ap.set_defaults(fn=run)
    for x in (pp,ap):
        x.add_argument('repository',type=Path);x.add_argument('meshes',type=Path)
    for n in ('actual-old','independent-old'):
        ap.add_argument('--'+n,type=Path,required=True)
    ap.add_argument('--approval-sha256',required=True)
    cfg=p.parse_args()
    try:return cfg.fn(cfg)
    except (TypeError, ValueError, KeyError, OSError) as e:
        # Preflight only. Exact filenames/literal check errors, never sample output.
        print('REFUSED before authorized read: '+type(e).__name__,file=sys.stderr)
        return 2

if __name__=='__main__':
    raise SystemExit(main())
