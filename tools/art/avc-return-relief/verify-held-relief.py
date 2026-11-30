"""Independent untouched direct-return readout of exact original emitted triangles."""
import hashlib,json,subprocess,sys,math
from pathlib import Path
from collections import defaultdict
import numpy as np

S,D,O=map(Path,sys.argv[1:4]);hash_bytes=lambda b:hashlib.sha256(b).hexdigest();hash_file=lambda p:hash_bytes(p.read_bytes())
assert not O.exists()
raw=(D/'RELIEF.json').read_bytes();R=json.loads(D.joinpath('RECEIPT.json').read_bytes())
assert hash_bytes(raw)==R['detachedPayload']=='ab383a2234e4defcafb65d689e139e2c5dbe474c591aabdc944fc4ee2889c160'
G=json.loads(raw);assert G['abi']=='detached-avc-support-v1'and G['datum']=='CGVD2013'and G['shapeAuthorityOnly']
P=np.asarray(G['vertices'],dtype='<f4').reshape((-1,3));E=np.asarray(G['indices'],dtype='<u2').reshape((-1,3))
assert hash_bytes(P.tobytes())==R['typed']['P'];assert hash_bytes(E.tobytes())==R['typed']['E']
assert len(E)==1685 and len(P)==len(G['source'])==1010
local=np.array([r['source_XY_Z']for r in G['source']],np.float64)
assert abs(P[:,1]-local[:,2]).max()<2e-6
X=P[:,0].astype(np.float64)+G['originXZ'][0];Z=P[:,2].astype(np.float64)+G['originXZ'][1]
theta=math.radians(46.5);a,e=6378137.,.00669437999014
T=1-e*math.sin(theta)**2
sx=a*math.pi/180*math.cos(theta)/math.sqrt(T);sy=-a*(1-e)*math.pi/180/T**1.5
LL=np.column_stack((X/sx-63.2,Z/sy+46.5))
conv=subprocess.run(['gdaltransform','-s_srs','EPSG:4326','-t_srs','EPSG:2961'],
 input=''.join('%.15f %.15f\n'%tuple(p)for p in LL),check=True,capture_output=True,text=True)
typed=np.loadtxt(conv.stdout.splitlines(),ndmin=2)[:,:2]
assert np.linalg.norm(typed-local[:,:2],axis=1).max()<=.00020
held=np.load(S);s=held['data'];assert held['columns'].tolist()==['easting','northing','observed_z','outline_abs_distance','inside_01']
assert held['scope'][0:2].tolist()==['93','held'] and np.array_equal(np.load(S)['ring'],np.array(R['literalRoom']))
assert np.isfinite(s).all()
sourceMeta=json.loads(S.with_suffix('.json').read_bytes())
assert sourceMeta['npz']==hash_file(S) and sourceMeta['valueBytes']==hash_bytes(s.astype('<f8').tobytes()) and sourceMeta['role']=='held'
g=s[(s[:,4]==1)&(s[:,3]>1.5)]
assert len(g)==4348
xy,truth=g[:,:2],g[:,2]
def membership(points,T):
    a,b,c=T
    x,y=points.T
    X,Y=b-a
    U,V=c-a
    det=X*V-Y*U
    assert abs(det)>.095
    u=((x-a[0])*V-(y-a[1])*U)/det
    v=(X*(y-a[1])-Y*(x-a[0]))/det
    return np.column_stack((1-u-v,u,v))
answers=np.full(len(g),np.nan);ambiguous=0;nearBoundaryExcluded=0
for face in E:
    model=typed[face];ideal=local[face,:2]
    lo=np.maximum(model.min(axis=0),ideal.min(axis=0));hi=np.minimum(model.max(axis=0),ideal.max(axis=0))
    j=np.flatnonzero((xy>=lo).all(axis=1)&(xy<=hi).all(axis=1))
    if not len(j):continue
    wm=membership(xy[j],model);wr=membership(xy[j],ideal)
    used=(wm>=0).all(axis=1)&(wr>=0).all(axis=1)
    nearBoundaryExcluded+=int(np.count_nonzero((wm>=0).all(axis=1)^(wr>=0).all(axis=1)))
    j=j[used]; pred=wm[used]@P[face,1]
    shared=np.isfinite(answers[j])
    ambiguous+=int(shared.sum())
    assert not shared.any() or np.max(abs(answers[j][shared]-pred[shared]))<.001
    answers[j]=pred
ok=np.isfinite(answers);assert ok.any()
d=answers[ok]-truth[ok]
def bins(X,values):
    v=defaultdict(list)
    for xy,d in zip(X,values):v[tuple(np.floor(xy).astype(int))].append(d)
    return np.array([np.median(vals)for vals in v.values() if len(vals)>=3])
validBins=bins(xy[ok],d)
blockN=len(np.unique(np.floor(xy[ok]/4),axis=0))
n=len(d);oldAbs=np.quantile(np.abs(45.13702392578125-truth[ok]),.90)
quant=lambda x,k:float(np.quantile(abs(x),k)) if len(x) else None
bias=float(np.median(d))
out={'scope':'Sparse exact detached surfaces only; no error inference for abstained footprint or walls, no geometric approval for use in player.',
 'sameAcquisitionSpatialHoldOnly':True,'geometryHash':hash_bytes(raw),'heldValueSHA':sourceMeta['valueBytes'],'allEligibleHeld':len(g),
 'exactCoveredHeld':n,'abstainedLoad':len(g)-n,'heldSupportRate':n/len(g),
 'held1mBinsMin3':len(validBins),'held4mCells':blockN,'edgeToggleCandidatesDiscarded':nearBoundaryExcluded,'doubleCoverEdge':ambiguous,
 'rawAbsP90M':quant(d,.9),'rawAbsP95M':quant(d,.95),'medianSignedBiasM':bias,
 'equal1mMedianAbsP90M':quant(validBins,.9),'stockFlatAbsP90M':float(oldAbs),'stockP90GainM':float(oldAbs-quant(d,.9)),
 'subroles':{}}
for r,k in [('low',truth[ok]<32),('high',truth[ok]>=32)]:
    sub=d[k];p90=quant(sub,.90)
    out['subroles'][r]={'coveredHeld':len(sub),'p90M':p90,'qualifiesSeparateDescribedLevels':len(sub)>=15 and (p90 if p90 is not None else np.inf)<=.90}
out['registeredOverallPass']=n>=math.ceil(.09*len(g)) and len(validBins)>=30 and blockN>=10 and quant(d,.90)<=.72 and quant(d,.95)<=1.05 and abs(bias)<=.18 and out['equal1mMedianAbsP90M']<=.60 and out['stockP90GainM']>=10.
O.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
