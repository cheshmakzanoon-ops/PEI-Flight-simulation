"""Re-attest frozen no-Z row hashes, then examine only isolated eligible class2 Z."""
from pathlib import Path
import argparse,json
import numpy as np
from laspy import CopcReader
import census as c
from ranges import get,sha,J
def main():
 p=argparse.ArgumentParser()
 p.add_argument('repo',type=Path);p.add_argument('expectedNoZSHA256');p.add_argument('expectedDtmSHA256')
 a=p.parse_args()
 nz=J('NO-Z-CENSUS.json',a.expectedNoZSHA256);z=J('DTM-RECEIPT.json',a.expectedDtmSHA256)
 assert nz['prelockSHA256']==z['prelockSHA256']==c.PLAN and z['actualBareEarthNoSurface'] and z['source']==c.Q['dtm']
 k=c.G['datum'];t=c.wrap(False);qa=c.geo(a.repo);out=[]
 with CopcReader(t,close_fd=False,http_num_threads=1)as ch:
  c.check(ch)
  for r,N,Z in zip(c.Q['roles'],nz['rows'],z['rows'],strict=True):
   assert r['i']==N['i']==Z['i'] and r['datedDtmCrop']==Z['cropXYWH']
   d=c.around(qa,ch,r)
   assert c.report(r,d)==N
   x,y,W,H=Z['cropXYWH'];G=z['source']['native3979Grid'];bbox=np.asarray(r['closed3979'])
   raw=get(Z['name'],Z['sha256']);clip=np.frombuffer(raw,'<f4').reshape(H,W)
   b=np.flatnonzero(d['ground']);Q=d['X'][b]
   assert len(b)==N['fixedExteriorClass2BeforeDTMStencilCount']
   ij=np.c_[Q[:,0]-G[0]-x-.5,G[3]-Q[:,1]-y-.5]
   p=np.floor(ij).astype(int);frac=ij-p;c0,c1=p.T
   assert (p>=0).all() and (c0<W-1).all() and (c1<H-1).all()
   V=np.c_[clip[c1,c0],clip[c1+1,c0],clip[c1,c0+1],clip[c1+1,c0+1]].astype('d')
   keep=np.isfinite(V).all(axis=1)&(V!=-32767).all(axis=1)&(np.ptp(V,axis=1)<=k['maxDtmStencilRangeM'])
   u,v=frac.T
   f=(V*np.c_[(1-u)*(1-v),(1-u)*v,u*(1-v),u*v]).sum(axis=1)
   B=b[keep];rawIndices=d['I'][B]
   assert (d['A']['classification'][B]==2).all() and (~d['inside'][B]).all() and (~d['roof'][B]).all()
   # This is the only access to the LAS elevation lane, using known class2
   # advanced indices before scale, offsets, computation, hashes or export.
   iz=d['raw']['Z'][rawIndices]
   ground=iz.astype('d')*float(d['raw'].scales[2])+float(d['raw'].offsets[2])
   e=ground-f[keep]
   K=np.floor(Q[keep]/2).astype(int);blocks,inv=np.unique(K,axis=0,return_inverse=True)
   med=np.asarray([np.median(e[inv==j]) for j in range(len(blocks))])
   if len(e):
    h=[float(np.median(e)),float(np.quantile(abs(e),.90)),float(np.quantile(abs(med),.90))]
   else:h=[None,None,None]
   good=len(e)>=k['minIndependentPulses'] and len(blocks)>=k['minNative2mBlocks'] and abs(h[0])<=k['maxAbsMedianM'] and h[1]<=k['maxAbsP90M'] and h[2]<=k['maxBlockMedianAbsP90M']
   out.append({'i':r['i'],'selectedClass2BeforeStability':len(b),'validStableClass2NumericalMatches':len(e),'blockCount':len(blocks),
    'medianSignedRawMinusDtmM':h[0],'P90AbsRawMinusDtmM':h[1],'P90AbsOfBlockMedianM':h[2],'class2NativeSampleZTypedSHA256':sha(iz.astype('<i4').tobytes()),
    'localDatumTiePass':bool(good),'perimeterProspectAfterGroundTie':bool(good and N['preZEavePlanAuthorityAllFourEdgesProspect'])})
  t.done()
 print(json.dumps({'scope':'Same-vintage 2020 CGVD2013 numeric tie, exact unchanged classified open ground returns vs dated DTM. No point elevations from class6 or other classes opened, fitting shift, simulator ground comparison, roof validation or mount.',
 'prelockSHA256':c.PLAN,'noZCensusSHA256':a.expectedNoZSHA256,'dtmReceiptSHA256':a.expectedDtmSHA256,'rows':out,'fittedYOffsetM':0,
 'absoluteRawRoofYAuthorityFromThisFile':False,'openedAnyRoofHeight':False},indent=2))
if __name__=='__main__':main()
