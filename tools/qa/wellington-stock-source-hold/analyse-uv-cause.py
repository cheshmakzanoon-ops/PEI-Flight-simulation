"""Exact old source numeric diagnosis only; this never starts or authorizes a scout."""
import hashlib,json,math,struct,sys
from decimal import Decimal as D,localcontext
from pathlib import Path
import numpy as np
d=Path(sys.argv[1]); raw=Path(sys.argv[2]).read_bytes()
def H(x):return hashlib.sha256(x).hexdigest()
assert H(raw)=='8f39f54b9f741e55cb57e4160656b4e02b2829c76ca5accdd676e9f2df42c4c7'
n=json.loads(raw);assert not n['cuts'] and not n['transport'] and n['dispatch']['time']==0
q=n['dispatch']; assert q['d']==0 and (q['draws']==[{'mode':4,'first':0,'n':24897,'linked':True,'depth':True,'programOwner':True}])
a=json.loads((d/'uv-owner-0.json').read_bytes()); b=json.loads((d/'uv-owner-1.json').read_bytes())
assert a['delta']==0 and b['delta']==1 and a['engine']==b['engine']=='literal' and a['n']==b['n']==24897
assert q['ownerMesh']['matrix']==a['matrix']==b['matrix']
assert [q[k]for k in 'xyz']==b['spawn']
actual={k:v for k,v in q['oldProgramSource']['hashes'].items() if not k.startswith('shader')}
assert b['lanes']==actual
different=[k for k in actual if a['lanes'][k]!=b['lanes'][k]]
assert different==['uv']
rawUV=[(d/('uv-owner-'+str(j)+'.uv')).read_bytes() for j in range(2)]
assert [H(z)for z in rawUV]==[a['lanes']['uv'],b['lanes']['uv']]
A,B=[np.frombuffer(z,'<f4').reshape(-1,2) for z in rawUV]
v,axis=np.nonzero(A.view('<u4')!=B.view('<u4'))
diff=np.abs(A[v,axis].astype(np.float64)-B[v,axis].astype(np.float64))
starts=a['ownerStarts']+[a['n']];assert starts==b['ownerStarts']+[b['n']] and len(starts)==410
ord=np.searchsorted(starts,v,side='right')-1
counts=[{'oldOrdinal':int(i),'wholeVertexSpan':starts[i:i+2],'words':int((ord==i).sum()),
     'uv':[int(z) for z in np.bincount(axis[ord==i],minlength=2)],
     'maximumAbsoluteUVDelta':float(diff[ord==i].max())} for i in np.unique(ord)]
assert [x['oldOrdinal']for x in counts]==[243,360,393]
assert len(v)==90 and len(np.unique(v))==78 and [14,76]==np.bincount(axis,minlength=2).tolist()
assert all(not ((v>=l)&(v<r)).any() for l,r in [(6396,6444),(16827,16869)])
with localcontext() as c:
    c.prec=130
    rad=math.pi/180
    phi=D(46.5*rad)
    s,S=phi,phi
    c0,C=D(1),D(1)
    for i in range(1,95):
      c0=-c0*phi*phi/D(2*i-1)/D(2*i);s=-s*phi*phi/D(2*i)/D(2*i+1)
      C+=c0;S+=s
    assert abs(c0)<D('1e-130') and abs(s)<D('1e-130')
    half1=76762.59317717304; half2=76762.59317717305
    hi=6378137*rad*float(C)/math.sqrt(1-6.69437999014e-3*float(S)**2)
    lo=6378137*rad*math.nextafter(float(C),0)/math.sqrt(1-6.69437999014e-3*float(S)**2)
    assert (lo,hi)==(half1,half2)==(a['scale'][0],b['scale'][0])
def key(v):return struct.pack('>d',v).hex()
out={'scope':'SOURCE-ONLY CAUSAL COUNTERFACTUAL. One consumed old attempt refused before Begin; no authentic signed transport terminal, no flight or optical frame, no art, no re-arm.','priorReceiptSHA':H(raw),
     'prior':{'cuts':0,'transportRecorded':False,'dispatchPhysicalTriangles':8299},
     'scale': {'exactFloat64InputPhi':key(float(phi)), 'nodeCosBit':key(math.nextafter(float(C),0)),
       'decimal130RoundedCosBit':key(float(C)),'nodeLongitudeScale':lo, 'nodeLongitudeScaleBit':key(lo),
       'plusOneLongitudeScale':hi,'plusOneLongitudeScaleBit':key(hi),'reportedDispatchMatchedExactly':True,
       'reportedXMinusNodeM':q['x']-a['spawn'][0]},
     'diagnosis':{'allFiveOtherAttributesAndMatrixExact':True,'wholeUVWordCount':A.size,
       'changedWords':len(v),'distinctVertices':len(np.unique(v)),'U':int((axis==0).sum()),'V':int((axis==1).sum()),
       'maximumAbsoluteUVDelta':float(diff.max()),'bothSelectedOriginalUVUnchanged':True,
       'wholeCPUUV_SHA':a['lanes']['uv'],'reconstructedWholeAlternateUV_SHA':b['lanes']['uv'],
       'directNativeReceiptUV_SHA':actual['uv'],'instanceSourceRows':counts}}
print(json.dumps(out,indent=2))
