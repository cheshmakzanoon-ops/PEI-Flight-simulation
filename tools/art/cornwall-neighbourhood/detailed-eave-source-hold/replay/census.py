"""No point-Z accessed. Deterministic phase-aware exact old-edge/return census."""
import argparse,importlib.util,json
from pathlib import Path
from collections import Counter
import numpy as np
from laspy import CopcReader
from laspy.copc import Bounds
from ranges import Archive,get,J,sha
PLAN='0f0053582f6d3917a0c6f75c556afa658e33692c3785487550808c4cb11d3679'
REG='360e71cb38c3aa908a93925da106c4ea8e8aaac4874331ef35385e2d88754ec3'
Q=J('PRELOCK.json',PLAN);R=J('REGISTRY.json',REG);S=Q['source'];B=Q['bounded'];G=Q['gates']
assert [x['i'] for x in Q['roles']]==[404,537,554] and R['matches'][0]['attributes']['URL']==S['url']
NAMES=['X','Y','classification','synthetic','withheld','overlap','return_number','number_of_returns','scan_direction_flag','edge_of_flight_line','point_source_id','gps_time']
TYPES=['<i4','<i4','u1','u1','u1','u1','u1','u1','u1','u1','<u2','<f8']
def geo(repo):
 p=repo/'tools/qa/roof-copc-coherence.py';get(p,Q['inputs']['planOnlyCopcQa'])
 s=importlib.util.spec_from_file_location('qa',p);q=importlib.util.module_from_spec(s);s.loader.exec_module(q);return q
def wrap(acquire):
 return Archive(Path('copc-chunks'),S,get('official-head.bin',S['headSHA256']),PLAN,B['maxCopcBytesInclHeader'],B['maxCopcRequestsInclHeader'],acquire)
def check(ch):
 assert ch.header.vlrs.get_by_id('LASF_Projection',(2112,))[0].string.strip(chr(0))==S['literalWKT']
 assert ch.header.point_count==S['wholeCount'] and ch.header.point_format.id==6 and list(ch.header.scales)==[.001,.001,.001]
def nblock(X):
 return len(np.unique(np.floor(X/2).astype(int),axis=0))
def raw2d(q):
 A=np.empty(len(q),dtype=list(zip(NAMES,TYPES)))
 for n in NAMES:A[n]=np.asarray(getattr(q,n))
 return A
def stableSingle(A,names):
 _,ids,counts=np.unique(A[names],return_inverse=True,return_counts=True)
 return counts[ids]==1
def around(qa,ch,r):
 box=np.array(r['closedLAS2961'])
 raw=ch.query(bounds=Bounds(box[:2],box[2:]))
 assert len(raw)<=B['maxOneOwnerDecodedRows']
 b=np.asarray(r['closed3979']); x=qa.transform(np.c_[raw.x,raw.y],S['literalWKT'],'EPSG:3979')
 obs=((x>=b[:2]) & (x<=b[2:])).all(axis=1)
 I=np.flatnonzero(obs)
 X=x[I];A=raw2d(raw)[I]
 assert np.isfinite(A['gps_time']).all()
 first = (A['return_number']==1)&(A['number_of_returns']>=1)
 gate=np.zeros(len(A),bool)
 # A single physical GPS event cannot inflate a class's sample support even if
 # different XYZ is present in duplicate first-return records. Veto both.
 gate[first]=stableSingle(A[first],['point_source_id','gps_time'])
 withholdFree=gate&stableSingle(A,['X','Y','point_source_id','gps_time'])&(A['withheld']==0)&(A['synthetic']==0)&(A['overlap']==0)
 p=np.asarray(r['orderedOldOutline3979'])
 inside,D=qa.boundary(p,X)
 for _,neighbor in r['nearGuardPolys3979']:
  i,d=qa.boundary(np.asarray(neighbor),X)
  withholdFree&=(~i)&(d>G['excludeNearestOtherSignedFootprintM'])
 roof=withholdFree&(A['classification']==6)
 bare=withholdFree&(A['classification']==2)
 R=np.asarray(r['priorModeledRidge3979'])
 signed=(X-R[0])@np.asarray(r['normalToModelSecondSide'])
 g0,g1=G['datum']['outwardM']
 ground=bare & ~inside & (D>=g0) & (D<=g1)
 return dict(raw=raw,I=I,X=X,A=A,p=p,roof=roof,bare=bare,inside=inside,D=D,ground=ground,sign=signed)
def report(r,d):
 X=d['X'];A=d['A'];p=d['p'];inside=d['inside'];roof=d['roof'];bare=d['bare'];ground=d['ground'];D=d['D'];sg=d['sign']
 # Fixed station labels and each point paired only to its unique closest old edge.
 E=np.roll(p,-1,axis=0)-p;L=np.linalg.norm(E,axis=1)
 assert np.array_equal(L,np.asarray(r['edgesM'])) or np.max(abs(L-np.asarray(r['edgesM'])))<2.e-12
 w=(X[:,None,:]-p[None,:,:])
 at=np.einsum('ijk,jk->ij',w,E)/L
 dist=np.linalg.norm(w-(np.clip(at,0,L)/L)[...,None]*E[None,:,:],axis=2)
 u=np.argsort(dist,axis=1,kind='stable')[:,:2]
 dia=np.take_along_axis(dist,u,axis=1)
 closest=(dia[:,1]-dia[:,0])>G['uniqueClosestEdgeGapM']
 t=G['endpointTrimM'];f=G['minimumFractionOfEdgeBinsQualified']
 needR=G['minimumEdgeRoofPulsesPerBin'];needG=G['minimumEdgeGroundPulsesPerBin']
 rows=[]
 for e,l in enumerate(L):
  edge = closest & (u[:,0]==e) & (at[:,e]>=t) & (at[:,e]<l-t)
  def band(m,B):return edge&m&(dist[:,e]>=B[0])&(dist[:,e]<=B[1])
  i=band(roof&inside,G['roofInwardBandM']);g=band(bare&~inside,G['groundOutwardBandM']);o=band(roof&~inside,G['outwardClass6ScreenM'])
  nb=int(np.floor(l-2*t));q=np.linspace(t,l-t,nb+1)
  width=(l-2*t)/nb
  assert G['edgeFullStationBinMetreRange'][0]<=width<=G['edgeFullStationBinMetreRange'][1]
  held=[(q[j],q[j+1]) for j in range(nb)if j%3==G['holdStationModuloThree']]
  moat=np.min(np.stack([np.maximum(np.maximum(a-at[:,e],at[:,e]-b),0.)for a,b in held]),axis=0)
  author=moat>=G['authorMinStationGapToHeldM'];rows0=[]
  rr=pp=ap=hp=out=0
  for j,(s,e0) in enumerate(zip(q[:-1],q[1:])):
   h=j%3==G['holdStationModuloThree'];z=(at[:,e]>=s)&(at[:,e]<e0)
   a,b,c=(int(np.count_nonzero(z&x))for x in [i,g,o])
   ac,bc=(int(np.count_nonzero(z&author&x))for x in [i,g])
   r0=a>=needR;r1=r0 and b>=needG
   rr+=r0;pp+=r1;out+=c>=needR
   if h:hp+=r1
   else:ap+=(ac>=needR and bc>=needG)
   rows0.append({'bin':j,'stationM':[float(s),float(e0)],'phase':'hold' if h else 'author', 'inwardClass6Pulses':a,'outwardClass2Pulses':b,
    'outwardClass6Pulses':c,'moatSafeInwardClass6AndOutwardClass2Counts':None if h else [ac,bc]})
  rows.append({'edge':e,'lengthM':float(l),'fixedBinCount':nb,'roofDensityBins':rr,'roofOnlyCapacityOnEdge':rr/nb>=f,
   'pairedDensityBins':pp,'possiblePairedLengthM':width*pp,'pairedDensityFraction':pp/nb,
   'authorMoatSafePairedBins':ap,'heldPairedBins':hp,
   'pairedSampleEdgePass':pp/nb>=f and ap>=G['minPerEdgeNonAdjacentAuthorHeldPairedBins'][0] and hp>=G['minPerEdgeNonAdjacentAuthorHeldPairedBins'][1],
   'outwardClass6BinsAtSame3PulseThreshold':out,'withinClosedBandsRawInwardClass6Count':int(i.sum()),
   'inwardClass6CountsBySignedModelSlope':[int((i&(sg<-.08)).sum()),int((i&(sg>.08)).sum())],
   'withinClosedBandsRawOutwardClass2Count':int(g.sum()),'withinOutwardClass6DiagnosticBandCount':int(o.sum()),'allFixedBins':rows0})
 r0=roof&inside&(D>=G['interiorBoundaryReserveM'])
 signed=[r0&(sg<-G['interiorRidgeGapM']),r0&(sg>G['interiorRidgeGapM'])]
 slopes=[{'literalClass6IndependentFirstReturnCount':int(m.sum()),'physical2mBlocks':nblock(X[m])} for m in signed]
 both=all(x['literalClass6IndependentFirstReturnCount']>=G['minimumInteriorDistinctPulsesEachTwoModelSides'] and x['physical2mBlocks']>=G['minEach2mSpatialBlocks']for x in slopes)
 Eroof=[x['edge'] for x in rows if x['roofOnlyCapacityOnEdge']]
 Epaired=[x['edge'] for x in rows if x['pairedSampleEdgePass']]
 frac=float(sum(x['possiblePairedLengthM']for x in rows)/sum(L))
 return {'i':r['i'],'strictCropPointCount':len(A),'decodedBoundingRows':len(d['raw']),'pointClassCounts':{str(k):int(v)for k,v in sorted(Counter(A['classification']).items())},
  'nativeNoZSortedSHA256':sha(np.sort(A,order=NAMES).tobytes()),'roofOnlyDensityPassingEdges':Eroof,'roofAndExteriorGroundPassingEdges':Epaired,
  'pairedWholeOriginalPerimeterFraction':frac,'sideOfPriorModeledRidgeInteriorCapacities':slopes,'bothModeledSlopeDomainsSupportRawSamples':both,
  'numericalSupportProspectTwoSlopesAndAtLeastThreeEdges':len(Eroof)>=3 and both,
  'preZEavePlanAuthorityAllFourEdgesProspect':len(Epaired)==4 and frac>=G['minimumFractionOfCompletePerimeterPaired'] and both,
  'fixedExteriorClass2BeforeDTMStencilCount':int(ground.sum()),'fixedExteriorClass2BeforeDTMStencil2mBlocks':nblock(X[ground]),
  'uniqueSignedDeduplicatedInteriorC6GPSPulses':int(r0.sum()),'pointSourceIDsFromStrictInterior':sorted(set(map(int,A['point_source_id'][r0]))),
  'rawPerEdge':rows,'noRoofZRead':True}
def main():
 a=argparse.ArgumentParser();a.add_argument('repo',type=Path);a.add_argument('--acquire-registered-bounded',action='store_true');arg=a.parse_args()
 g=geo(arg.repo);rr=wrap(arg.acquire_registered_bounded);q=[];n=0
 with CopcReader(rr,close_fd=False,http_num_threads=1)as ch:
  check(ch)
  for p in Q['roles']:
   d=around(g,ch,p);n+=len(d['raw']);assert n<=B['maxThreeWindowDecodedRows']
   row=report(p,d);q.append(row)
   print(p['i'],row['roofOnlyDensityPassingEdges'],row['roofAndExteriorGroundPassingEdges'],row['sideOfPriorModeledRidgeInteriorCapacities'],file=__import__('sys').stderr,flush=True)
 seal=rr.done()
 print(json.dumps({'scope':'PEI 2020 dated exact native class6/2 signed raw XY+provenance source custody. No new height retrieved from any roof.', 'prelockSHA256':PLAN,
 'copcTransportSHA256':sha(get('copc-chunks/RANGES.json')),'compiledRowCountBeforeClosedWindow':n,'boundedSourceWireBytes':seal['uniquePayloadBytesIncludingPinnedHeader'],
  'rows':q,'duplicateFirstPulsePolicy':'Both exact duplicate tuple and coincident point_source_id/gps_time two-or-more first records vetoed.',
  'notAChronologicallyIndependentSurvey':True},indent=2))
if __name__=='__main__':main()
