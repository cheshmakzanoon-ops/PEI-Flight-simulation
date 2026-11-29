"""Once-only, offline blind scoring for exact detached Souris /39 geometry."""
import argparse, importlib.util, json, math, sys
from collections import defaultdict
from pathlib import Path
import numpy as np

def load_py(name,filename):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(filename))
    o=importlib.util.module_from_spec(spec);sys.modules[name]=o;spec.loader.exec_module(o);return o
p=load_py('souris_local_read','read-author-once.py');T=p.t
FITTER='be5b420da6e6faa31a277c8b6228a82d8621c142a184aeaf451517885842a205'
MODEL='832da8bdc17bee21f4f2db6fea2d57fe9e880f1e0eaef6f4b35c892d24f16944'
GEOMETRY='2c10739d33e083ef35563249bf84b3be534a67d0dcc2aa72b2ca58eab0bb85f7'
CACHE='d172eaf93922d080298d514791a0e2c9a347e872a28a8bbd57f7a3848f7ec9ca'
REGISTERED='98fcd802e32afd3cef5d4040c40ccd0c49575274f8d2f792487b0bc102a1d7ed'
Q=lambda a,c:float(np.quantile(np.asarray(a),c,method='linear'))
def stats(values):
    return {'n':len(values),'absMedian':Q(np.abs(values),.5),'signedMedian':Q(values,.5),
        'absP90':Q(np.abs(values),.90),'above65Fraction':float(np.mean(np.abs(values)>.65))}
def interpolator(g,registration):
    assert registration['geometrySHA256']==GEOMETRY and registration['authority']=='EPSG2961/CGVD2013'
    assert registration['intendedToActualComponentAbsM']<=.002
    source={k:np.asarray(v,dtype=float)for k,v in registration['actualF32NativeVerticesXY'].items()}
    assert set(source)==set(g['nativeVertexXY'])
    dest={k:np.asarray(v,dtype=float)for k,v in g['emittedVerticesLocalF32'].items()}
    mats=[]
    for orig,side,a,b,c in g['detachedFaces']:
        s=np.asarray([source[a],source[b],source[c]])
        y=np.asarray([dest[k][1] for k in (a,b,c)])
        assert abs(np.linalg.det((s[1:]-s[0]).T))>1e-9
        mats.append((s[0],np.linalg.inv((s[1:]-s[0]).T),y))
    def eval(xy):
        out=[]
        for c,iv,z in mats:
            ab=iv@(xy-c);w=np.r_[1-ab.sum(),ab]
            if (w>=-1e-9).all() and (w<=1+1e-9).all():out.append(float(w@z))
        if not out or max(out)-min(out)>.002:raise ValueError('original face ambiguity or outside emitted fold')
        return out[0]
    return eval

def rank(a):
    from laspy.copc import CopcReader
    assert T.H(a.split)==T.SPLIT and T.H(a.model)==MODEL and T.H(a.geometry)==GEOMETRY and T.H(a.registration)==REGISTERED
    assert T.H(Path(__file__).with_name('fit-author.py'))==FITTER
    assert T.H(a.approval)==a.approval_sha
    approval=T.J(a.approval)
    assert approval['authorizeOneOfflineHistoricalComparison'] is True
    assert approval['root']=='q130333/39' and approval['model']==MODEL and approval['geometry']==GEOMETRY and approval['cache']==CACHE and approval['registeredF32']==REGISTERED
    assert not a.out.exists() and not (a.cache/'HELD-FINAL-ONCE').exists()
    assert T.H(a.cache/'TRANSPORT.private.json')==CACHE
    t=T.J(a.cache/'TRANSPORT.private.json')
    assert t['sourceMetadata']['knownProjectWKT']==T.WKT and t['heldValuesRead'] is False and t['combinedIncludingPrior']<=5_000_000
    assert T.H(a.cache/'AUTHOR-ONLY.json')==T.J(a.model)['source'] and (a.cache/'AUTHOR-ONE-TIME').is_file()
    model=T.J(a.model)['winner'];g=T.J(a.geometry);split=T.J(a.split)
    assert not g['openedHeld'] and model
    root_to_strip={tuple(y):j for j in range(3)for y in split['gridHalfMetres']['held'+str(j)]}
    assert len(root_to_strip)==102 and not (set(root_to_strip)&set(map(tuple,split['gridHalfMetres']['author'])))
    nodes=[T.Node(*q)for q in t['originalCompressedLeavesOnly']]
    assert len(nodes)==5 and all(T.proper(q,t['sourceMetadata']['dataStart'])for q in nodes)
    physical=interpolator(g,T.J(a.registration));basis=np.asarray(model['basisNative']);center=np.asarray(split['center']);coef=np.asarray(model['planeCoeffs'])
    with T.ByteWindow(a.cache,False,T.SPLIT)as rd:
        with CopcReader(rd,close_fd=False,http_num_threads=1,decompression_selection=T.selection(False)) as c:
            source=c._fetch_and_decompress_points_of_nodes(nodes)
        groups=list(p.author_groups(source,set(root_to_strip)))
        with (a.cache/'HELD-FINAL-ONCE').open('x')as f:f.write(GEOMETRY+'\n'+MODEL+'\n'+a.approval_sha+'\n')
        rd.seek(0)
        with CopcReader(rd,close_fd=False,http_num_threads=1,decompression_selection=T.selection(True)) as c:
            points=c._fetch_and_decompress_points_of_nodes(nodes)
    for name in ('X','Y','gps_time',*p.FIELDS):
        assert np.array_equal(np.asarray(getattr(source,name)),np.asarray(getattr(points,name)),equal_nan=True)
    med=defaultdict(list)
    for k,duplicates,xy in groups:
        assert k in root_to_strip
        Z={int(points.Z[n])for n in duplicates}
        if len(Z)!=1:continue
        z=float(Z.pop()*points.scales[2]+points.offsets[2])
        if math.isfinite(z):med[k].append((*xy,z))
    rows=[];worst=0.
    for k,xyz in sorted(med.items()):
        xy=np.median(xyz,axis=0)
        assert all(.5*d+.01<z<.5*d+.49 for d,z in zip(k,xy[:2]))
        u,v=(xy[:2]-center)@basis;v-=model['ridge']
        analytic=float(np.array([1,u,v,max(0.,v)])@coef)
        actual=physical(xy[:2]);worst=max(worst,abs(actual-analytic))
        rows.append((root_to_strip[k],v,float(xy[2]),actual))
    if worst>.002:raise ValueError('wrong candidate registration for all old held roles')
    r=np.asarray(rows,dtype=float).reshape(-1,4)
    h=r[:,2];d=r[:,3]-h
    if len(r)>=1:
        global_=stats(d)
        strips=[stats(d[r[:,0]==j])if (r[:,0]==j).any() else {'n':0}for j in range(3)]
        sides=[stats(d[r[:,1]<-.50])if(r[:,1]<-.50).any()else {'n':0},stats(d[r[:,1]>.50])if(r[:,1]>.50).any()else {'n':0}]
        stripes=[[int(((r[:,0]==j)&(r[:,1]<-.50)).sum()),int(((r[:,0]==j)&(r[:,1]>.50)).sum())]for j in range(3)]
        base1=stats(np.full_like(h,model['authorFlatAbsoluteZ'])-h)
        base2=stats(np.full_like(h,model['stockOriginalAbsoluteZ']+model['signedStockShiftByAuthor'])-h)
        g90=global_['absP90'];gains=[{'absolute':b['absP90']-g90,'ratio':1-g90/b['absP90'] if b['absP90']>0 else None}for b in (base1,base2)]
        gate={'coverage':len(r)>=66 and all(s['n']>=16 for s in strips) and all(min(a)>=5 for a in stripes),
              'global':g90<=.38 and global_['absMedian']<=.17 and abs(global_['signedMedian'])<=.14 and global_['above65Fraction']<=.08,
              'stripsAndSides':all(q.get('absP90',math.inf)<=.48 for q in strips+sides),
              'versusBothFlats':all(g['absolute']>=.25 and g['ratio'] is not None and g['ratio']>=.35 for g in gains)}
        aggregate={'general':global_,'strips':strips,'sides':sides,'sideSupportPerStrip':stripes,
            'authorMedianFlat':base1,'originalRolledToAuthorMedian':base2,'gains':gains,
            'twoComparatorsNumericallyEqual':base1==base2,'heldGates':gate,'accepted':all(gate.values())}
    else:aggregate={'accepted':False,'reason':'no admitted original held pulses'}
    result={'scope':'Historical interior model only; once-only exact original held strips. No art or gameplay approval.',
      'model':MODEL,'geometry':GEOMETRY,'registeredF32':REGISTERED,'approved':a.approval_sha,'firstHeldEvaluation':True,
      'newNetworkBytes':0,'heldBinsUsed':len(rows),'maxRegisteredF32FitDifferenceM':worst,
      'aggregate':aggregate}
    T.dumping(a.out,result)
    print(json.dumps({'resultSHA256':T.H(a.out),'pass':aggregate['accepted'],'heldBins':len(rows),
        'general':aggregate.get('general'),'heldGates':aggregate.get('heldGates')},allow_nan=False))
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for x in ('split','cache','model','geometry','registration','approval','out'):parser.add_argument(x,type=Path)
    parser.add_argument('--approval-sha',required=True);rank(parser.parse_args())
