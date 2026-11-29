"""Read-only check of the fixed published Hunter River one-shot aggregate."""
import argparse
from pathlib import Path
import json
import math

DEFAULT=Path(__file__).resolve().parents[3]/'docs/qa/regional-roof-screen/hunter-historical-core-hold.json'

def require(cond,message):
    if not cond: raise ValueError(message)

def run(r):
    require(r['schema']=='hunter-q03132-row24-only-historical-core-hold-1','different study')
    require(r['owners']==dict(sealedLeaf='q03132',scoredOnly=24,otherScopedRoof=217,otherWasNotFittedOrEvaluated=True),'different roof scope')
    require(r['locks']['geometrySHA256']=='0eaa4ba59f245987198e9dee40cf1e830163e452573636bef4ed0ea8aac4e69c'
            and r['locks']['candidateF32SHA256']=='73c30634388ff3b44ad709db4ddca070df6b890b6d64ffab0295205d4280ef00','changed study lock')
    require(r['eligible']==dict(heldByStrip=[54,90,72],reservedNoValues=200),'changed scope')
    s=r['source']
    require(s['originalName']=='pei_2020_374000_699000.copc.laz' and s['sourceVintage']==2020 and
            s['horizontalCRS']=='EPSG:2961' and s['verticalDatum']=='CGVD2013 orthometric metres' and
            s['exactETag']=='"3844633bcb3dfee3343a97aea14a6221-23"' and
            s['originalBytes']==191277318 and s['actualVerifiedBodyBytes']==2652878 and
            s['combinedBodyCapBytes']==8000000 and s['exactConditional206Requests']==10 and
            s['compressedNodes']==7 and s['additionalBytesForHeld']==0,'transport changed')
    require(r['frozenPhysicalChecks']==dict(
       authorAbsoluteP90M=.35, heldMedianM=.17, heldP90M=.38, heldMagnitudeMedianErrorM=.14,
       heldStripAndSideP90M=.48, heldTailThresholdM=.65,maxHeldTailRatio=.08,
       oldAndFlatImprovementMinimumM=.25,oldAndFlatImprovementMinFraction=.35,
       exactGameplayReceiverRegistrationMaxM=.002,reliefM=[.75,8],fullEdgeClearanceM=[1.2,18],
       heightVersusGameCapRangeM=[-9,5]),'absolute gates changed')
    require(r['frozenCoverageChecks']==dict(
       authorMinimumBins=24, authorMinRatio=.35, minEachAuthorPitchSide=8, heldGlobalMinBins=66,
       heldMinPerStrip=[17,27,22],heldMinRatioPerStrip=.3,heldMinEachPitchSideEachStrip=5,
       heldMinEachPitchSideOverall=15),'coverage gates changed')
    a=r['author'];require(a['occupied']==a['availableSlots']==39 and a['fixedOptions']==15 and
          a['optionsEligible']==7 and 0<=a['absMedianM']<=a['absP90M']<=.35 and
          a['oldDonorTriangles']==6 and a['detachedFaces']==12 and a['nativePositionOnlyRays']==1116,
          'unqualified author record')
    one=r['oneShot'];b=one['actual'];st=b['stats'];v=b['sideByStripCounts'];n=one['heldBins']
    require(n==sum(st[f'strip{i}']['occupied'] for i in range(3))==st['global']['occupied'] and
            n<=one['distinctOriginalPulses'] and 0<=one['maximumSourceVsF32AtAllScoredM']<=.002,
            'inconsistent holdout count or registration')
    require(set(st)=={'global','strip0','strip1','strip2','slope0','slope1'},'different scored groups')
    for q in st.values():
        require(type(q['occupied']) is int and 0<=q['occupied']<=n and
                0<=abs(q['signedMedianM'])<=q['absMedianM']<=q['absP90M']<100,'invalid published metric')
    require([sum(row[i] for row in v['withinStripPitch'])for i in (0,1)]==v['acrossAllPitch'] and
            sum(v['acrossAllPitch'])+v['nearUnassignedButInGlobal']==n and
            [st[f'slope{i}']['occupied'] for i in range(2)]==v['acrossAllPitch'],'invalid slope totals')
    fails=[]
    def need(v,name):
        if not v: fails.append(name)
    need(0<=b['absoluteRegistrarMaxM']<=.002,'actual-f32-registration')
    need(n>=66,'held global coverage')
    for i,(p,lo) in enumerate(zip([54,90,72],[17,27,22])):
        c=st[f'strip{i}']['occupied']; z=v['withinStripPitch'][i]
        need(c>=lo and c>=p*.3,f'strip {i} coverage')
        require(0<=sum(z)<=c,'invalid strip slope counts')
        need(min(z)>=5,f'strip {i} signed physical slopes')
    need(min(v['acrossAllPitch'])>=15,'global signed slope counts')
    g=st['global']
    need(g['absMedianM']<=.17,'global absolute median')
    need(abs(g['signedMedianM'])<=.14,'global signed median')
    need(g['absP90M']<=.38,'global absolute P90')
    for name in ['strip0','strip1','strip2','slope0','slope1']:
        need(st[name]['absP90M']<=.48,f'{name} P90')
    need(0<=b['errorTailCount']<=n*.08,'high error tail')
    flat=b['flatBaselinesP90M']
    require(one['originalAuthorFlatComparatorsAreNumericallySame'] is True and
            abs(flat['aligned old typed flat']-flat['author flat'])<1e-9,'not independent comparators')
    for name in ['aligned old typed flat','author flat']:
        p=flat[name]
        require(math.isfinite(p) and p>0,'invalid flat comparator')
        delta=p-g['absP90M']
        need(delta>=.25 and delta/p>=.35,name+' baseline inequality')
    require(fails==b['failed']==one['analyticFailed'] and bool(fails) and
            r['decision']=='HOLD; stock remains' and b['result']=='HOLD','decision mismatch')
    return fails, n, g['absP90M']

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('aggregate',type=Path,nargs='?',default=DEFAULT)
    q=p.parse_args().aggregate.read_bytes()
    require(len(q)<18000,'expected compact aggregate, not original data')
    f,n,e=run(json.loads(q))
    print(f'HOLD; {n} independent held cells, actual native P90 {e:.5f} m.')
    print('Retaining the stock roof: '+ '; '.join(f))
