"""Anatomical labels in the OLD modeled gable only, with no new gate or heights."""
from pathlib import Path
from ranges import J,sha,get
import numpy as np,json
p=J('PRELOCK.json','0f0053582f6d3917a0c6f75c556afa658e33692c3785487550808c4cb11d3679')
q=J('NO-Z-CENSUS.json','787e0c9f274d68b3324c6859962f180da92c2271ab04b74f44d79ab80551a66c')
x=[]
for r,s in zip(p['roles'],q['rows'],strict=True):
 assert r['i']==s['i']
 P=np.asarray(r['orderedOldOutline3979']);R=np.asarray(r['priorModeledRidge3979']);n=np.asarray(r['normalToModelSecondSide'])
 signed=(P-R[0])@n
 fingers=[]
 for j in range(4):
  f=signed[[j,(j+1)%4]]
  use='gable-end outline (shares both modeled roof sides)' if f[0]*f[1]<0 else 'long modeled eave edge'
  k=s['rawPerEdge'][j];assert k['edge']==j
  fingers.append({'edge':j,'roleInEarlierPurelyModeledGable':use,'inwardDensityBins':k['roofDensityBins'],'pairedBins':k['pairedDensityBins'],'fixedBins':k['fixedBinCount'],
   'pairedSamplingPass':k['pairedSampleEdgePass'],'pairOfMathematicalSideDistancesM':f.tolist(),
   'outwardUnflaggedClass6PulsesInFixedBand':k['withinOutwardClass6DiagnosticBandCount']})
 assert [v['edge']for v in fingers if v['roleInEarlierPurelyModeledGable'].startswith('long')]==[0,2]
 assert not fingers[2]['pairedSamplingPass']
 x.append({'i':r['i'],'edgeRows':fingers,'passesBothLongerModeledEaveEdges':fingers[0]['pairedSamplingPass'] and fingers[2]['pairedSamplingPass']})
print(json.dumps({'scope':'Anatomical labels from archived modeled ridge, NOT measured roof plane/edge. All source results unchanged.',
 'fixedNoZCensusSHA256':sha(get('NO-Z-CENSUS.json')),'rows':x},indent=2))
