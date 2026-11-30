"""Model old pavement-to-stock-floor projected separation; not native visibility."""
import json,sys,hashlib
from pathlib import Path
import numpy as np
course,source,old,profile=map(Path,sys.argv[1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
A=course.read_bytes();B=source.read_bytes();assert sha(A)=='44db950c74b6ebd750970fe5f9890e42739e2584c3177c59c56cd3c5a217436b'
assert sha(B)=='e500e73bd37eba1eb8c887464d42ff80650b4e8b3048338c9fce4c12a5a6abec'
s=json.loads(B);c=json.loads(A);assert s['road']==796 and len(s['alignment'])==47
m=np.asarray([x['sourceTravel']for x in s['alignment']]);high=np.asarray([x['originalEdge']for x in s['alignment']]);low=high.copy()
low[:,1]=[x['states'][0][1]for x in s['alignment']]
assert np.all(high[:,1]>low[:,1])and np.allclose(high[:,1]-low[:,1],[x['oldEdgeAboveFloor']for x in s['alignment']],rtol=0,atol=1e-11)
W,H=1200,760
from itertools import product
q=json.loads(profile.read_bytes());assert q['road']==796 and len(q['raw'])==150
X=np.asarray([[x[1],x[2]]for x in q['raw']]);lo=X.min(0)-1;hi=X.max(0)+1
envelope=np.asarray(list(product((lo[0],hi[0]),(-5,90),(lo[1],hi[1]))))

v=lambda h:np.asarray(h).reshape(4,4,order='F')
def transform(g,p):
 f=np.c_[g,np.ones(len(g))]@v(p['V']).T@v(p['P']).T
 return np.c_[ (.5+.5*f[:,0]/f[:,3])*W,(.5-.5*f[:,1]/f[:,3])*H],(f[:,3]>0)&(f[:,2]>-f[:,3])
def cuts(p):
 x,a=transform(high,p);y,b=transform(low,p)
 available=a&b
 for k in (x,y):
  available&=(k[:,0]>=12)&(k[:,0]<=W-12)&(k[:,1]>=66)&(k[:,1]<=648)
  available&=~((k[:,0]>=340)&(k[:,0]<=860)&(k[:,1]<174))
 hi=np.c_[envelope,np.ones(len(envelope))]@v(p['V']).T@v(p['P']).T
 planes=np.array([[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1]])
 off=bool(np.any(np.max(hi@planes.T,axis=0)<0))
 delta=np.linalg.norm(x-y,axis=1)
 return {'window':p['cut'],'travel':p['actualModeledTravel'],'qualifiedProjectedSamples':int(available.sum()),
         'oldEdgeFloorDifferenceM':[float(np.min((high[:,1]-low[:,1])[available])),float(np.max((high[:,1]-low[:,1])[available]))] if available.any()else None,
         'projectedPixelSeparationMinMedianMax':np.percentile(delta[available],[0,50,100]).tolist()if available.any()else None,
         'positive2pxCount':int(np.sum(available&(delta>=2))),'roadConservativeEnvelopeOffFrustum':off,
         'modeledSourceStationM':[float(m[available][0]),float(m[available][-1])] if available.any()else None}
b=old.read_bytes();earlier=json.loads(b)['routes']['charlottetown-north-roofs']['frames'];prior={}
for k,d in earlier.items():
 app=d['frames']['app'];q=np.array([app['x'],app['z']]);U=high[:,[0,2]]
 prior[k]={'betweenRetainedMetadataVehicleAndNearestPavementSampleM':float(np.min(np.linalg.norm(U-q,axis=1)))}
rows=[{'hz':z['hz'],'cases':[cuts(p)for p in z['views']]}for z in c['schedule']]
forecast=all(all(x['positive2pxCount']>=6 for x in r['cases'][:2]) and
             r['cases'][2]['qualifiedProjectedSamples']==0 and r['cases'][2]['roadConservativeEnvelopeOffFrustum'] for r in rows)
print(json.dumps({'forecastBasicsOnly':forecast,'envelope':'selected modeled exact x,z ramp AABB with ±1 metre margin and height [-5,+90] m, rotated by old camera math; not actual old visibility.', 'scope':'47 actual old virtual pavement-edge source samples and approximate geometric screen separation to underlying stock floor alone. No proof of visible air gap, exact ramp lift, physical survey grade, vegetation coverage, artificial lighting, newer route acceptance or flight safety.',
 'courseSha':sha(A),'virtualOriginalSource':sha(B),'unrelatedOldNativeCoverOnly':prior,
 'models':rows},indent=2,allow_nan=False))
