"""Pure evaluator: pair residuals at identical original EPSG:3979 COG centres, then equally weight EPSG:2961 metre bins."""
from __future__ import annotations
import collections
import numpy as np
from model import check, native_nodata

POLICY = {
    'globalNativePercent':95,
    'minimumPerWindowNativePercent':90,
    'minPairedBins':1550,'minAllParentsEach':32,'highParentsMinimumCount':12,'highParentsEach':64,
    'minEachFoldEachParent':8,'maxCandidateAbsoluteP90M':.4,'maxCandidateP90FractionOfStock':.68,
    'maxGlobalAbsSignedMedianM':.15,'maxPerParentAbsoluteErrorMeanRegressionM':.15,
}

def stats(d):
    x=np.asarray(d,dtype=np.float64)
    if x.size==0:return None
    check(x.shape==(len(x),2) and np.isfinite(x).all(),'fixed paired finite residuals')
    def m(a):
        absolute=np.abs(a)
        return {'medianAbsoluteM':float(np.median(absolute)),'absoluteP90M':float(np.quantile(absolute,.9,method='linear')),
                'meanAbsoluteM':float(np.mean(absolute)),'medianSignedM':float(np.median(a))}
    out=dict(zip(('old','candidate'),(m(x[:,j]) for j in (0,1))))
    o,n=(out[k]['absoluteP90M']for k in ('old','candidate'))
    out['candidateP90OverOld']=n/o if o>0 else None
    return out

def compare(plan, old_new, values, planned_flags):
    vs=np.asarray(values)
    check(vs.dtype==np.dtype('<f4') and vs.ndim==1,'only literal little-endian Float32 source centres')
    check(np.isfinite(vs).all(),'malformed nonfinite source is not declared NoData')
    pt=np.asarray(old_new,dtype=np.float64)
    check(len(vs)==plan['uniqueNativeCells'] and pt.shape==(len(vs),2) and np.isfinite(pt).all(),
          'paired old/new prediction at every original reference slot before NoData')
    wins=plan['windows'];rows=plan['rows'];positionkeys={(rc[0],rc[1])for rc in rows}
    check(len(positionkeys)==len(rows)==len(vs) and rows==sorted(rows),'unique canonical native plan')
    valid=vs!=native_nodata
    raw=collections.Counter();sample=collections.defaultdict(list);owners={};category={}
    groupsPure=collections.defaultdict(list);flags=np.asarray(planned_flags)
    check(flags.dtype==np.dtype('uint8') and flags.shape==vs.shape and np.all((flags==1)|(flags==2)),'predeclared all-planned raster centres contact strata')
    for k,(_,_,e,n,w) in enumerate(rows):
        check(type(w)is int and 0<=w<len(wins),'literal window assignment')
        key=(e,n);check(owners.setdefault(key,w)==w,'no metric bin counted in multiple roles')
        category[key]=category.get(key,0)|int(flags[k])
        if valid[k]:
            raw[w]+=1
            sample[key].append(pt[k]-float(vs[k]))
    check(len(owners)==plan['uniqueMetricBins'],'immutable metric denominator')
    den=collections.Counter(owners.values())
    bywin=collections.defaultdict(list)
    for key,v in sorted(sample.items()):
        p=np.median(np.asarray(v),axis=0)
        bywin[owners[key]].append(p);groupsPure[category[key]].append(p)
    perc=lambda n,N,p:N>0 and 100*n>=p*N
    w_metrics=[];groups=collections.defaultdict(list);fold=collections.defaultdict(list);global_d=[];global_actual=[]
    for i,w in enumerate(wins):
        f=w['fold'];q=w['parent'];c=len(bywin[i]); b=raw[i]; raw_n=w['qualifiedNativeCells'];den_n=den[i]
        check(w['eligibleMetricBins']==den_n and w['window']==i and c<=den_n and b<=raw_n,'access-independent denominator')
        groups[q].extend(bywin[i]);fold[f].extend(bywin[i]);global_d.extend(bywin[i]);global_actual.append((q,f,c))
        w_metrics.append({'parent':q,'fold':f,'plannedNativePixels':raw_n,'validNativePixels':b,'nativeNoData':raw_n-b,
            'plannedMetricBins':den_n,'validMetricBins':c,'nativeCoveragePass':perc(b,raw_n,POLICY['minimumPerWindowNativePercent'])})
    all_checks=stats(global_d); n=len(global_d);nv=int(valid.sum());npair=len(pt)
    check(sum(w['plannedNativePixels']for w in w_metrics)==npair,'exact sum of all original source slots')
    parents=[]
    for q,x in sorted(groups.items()):
        count=len(x);m=stats(x) if count>=POLICY['minAllParentsEach'] else None
        d=None if m is None else m['candidate']['meanAbsoluteM']-m['old']['meanAbsoluteM']
        parents.append({'parent':q,'paired1mBins':count,'countsByFold':{f:p for p0,f,p in global_actual if p0==q},
            'stats':m,'candidateMinusOldMAEM':d,'passMAERegression':d is not None and d<=POLICY['maxPerParentAbsoluteErrorMeanRegressionM']})
    checks={
        'nativeCoverageGlobal':perc(nv,npair,POLICY['globalNativePercent']),
        'nativeCoverageFloorInEachOriginalWindow':all(w['nativeCoveragePass']for w in w_metrics),
        'pooledPairedMetricBins':n>=POLICY['minPairedBins'],
        'all19ParentsAboveFloor':len(parents)==19 and all(r['paired1mBins']>=POLICY['minAllParentsEach']for r in parents),
        'enoughParentsAboveHigherFloor':sum(o['paired1mBins']>=POLICY['highParentsEach']for o in parents)>=POLICY['highParentsMinimumCount'],
        'bothFoldsInEveryParent':len(global_actual)==38 and all(c>=POLICY['minEachFoldEachParent']for _,_,c in global_actual),
        'candidateAbsoluteP90':all_checks is not None and all_checks['candidate']['absoluteP90M']<=POLICY['maxCandidateAbsoluteP90M'],
        'candidateRelativeP90':all_checks is not None and all_checks['old']['absoluteP90M']>0
            and all_checks['candidate']['absoluteP90M']<=POLICY['maxCandidateP90FractionOfStock']*all_checks['old']['absoluteP90M'],
        'candidateSignedMedianBias':all_checks is not None and abs(all_checks['candidate']['medianSignedM'])<=POLICY['maxGlobalAbsSignedMedianM'],
        'noPerParentMAERegression':all(p['passMAERegression']for p in parents),
    }
    return {
        'decision':'PASS original 1 m finer-product consistency only; remains detached' if all(checks.values()) else 'HOLD original 1 m finer-product consistency; no alternate source or score',
        'checks':checks,
        'policy':POLICY,
        'summary':{'plannedNativeCells':npair,'validNativeCells':nv,'missingOriginalNoDataCells':npair-nv,
                   'plannedMetricBins':plan['uniqueMetricBins'],'pairedMetricBins':n,'validRasterCentresPerPairedBin':nv/n if n else None},
        'metricSemantics':'For each unchanged original source XY, signed errors = predicted surface minus original Float32 reference. Median paired errors for each EPSG2961 half-open 1 m cell, quantile(method=linear) then equal 1 m cell weights. The mask is the identical strictly declared source NoData only.',
        'bothModelsSameReference':all_checks if n>=POLICY['minAllParentsEach'] else None,
        'folds':{k:{'paired1mBins':len(fold[k]),'stats':stats(fold[k]) if len(fold[k])>=POLICY['minAllParentsEach'] else None}for k in ('A','B')},
        'strata':{name:{'plannedMetricBins':sum(v==j for v in category.values()),'paired1mBins':len(groupsPure[j]),
                       **({'stats':stats(groupsPure[j]) if len(groupsPure[j])>=POLICY['minAllParentsEach']else None} if j!=3 else {})}
                   for j,name in ((1,'core'),(2,'taper'),(3,'mixed'))},
        'originalWindowsCountsOnly':w_metrics,'parentAggregates':parents,
        'equalParentMeanOfMAEs':{k:float(np.mean([p['stats'][k]['meanAbsoluteM']for p in parents if p['stats']]))
                                 for k in ['old','candidate']} if all(p['stats'] is not None for p in parents) else None,
    }
