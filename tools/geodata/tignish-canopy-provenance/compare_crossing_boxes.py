"""Compare closed modeled crossing bounds to qualified historic relative heights."""
import gzip,hashlib,json
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda x:hashlib.sha256(x).hexdigest()
c=(p/'CROWN-262.json').read_bytes()
g=gzip.decompress((p/'QUALIFIED-1M-GRID.json.gz').read_bytes())
assert sha(c)=='edda74799b87a2ef25cf6130f5838e0bac2d2588f03e3a7fc32bf97a234d55ab'
assert sha(g)=='c279fff9a0f20d233ad1e85ca1ca15337ade76f0d0ac986719a1a0ea3b699c12'
grid=json.loads(g)['cells'];r=[]
for a in json.loads(c)['areas']:
    (e0,n0),(e1,n1)=a['actualBlockedRayCrossing']['EPSG2961']['boundsEN']
    lo,hi=a['aboveVirtualGroundAtRayCrossing']['relativeToVirtualGroundY']
    cases=[]
    for e in (-1,0,1):
        for n in (-1,0,1):
            cells=[q for q in grid if e0+e<=q['e']+.5 and q['e']-.5<=e1+e and n0+n<=q['n']+.5 and q['n']-.5<=n1+n]
            qualified=[q for q in cells if q['heightAboveSupportedPlane'] is not None and not q['class6Excluded']]
            h=[q['heightAboveSupportedPlane']for q in qualified]
            cases.append(dict(shiftEN=[e,n],intersected1mBoxes=len(cells),qualified=len(h),
              reachesVirtualMin=int(sum(v>=lo for v in h)),reachesVirtualMax=int(sum(v>=hi for v in h)),
              relativeUnclassifiedFirstReturnP95Maximum=max(h,default=None),
              inputCellCenters=[[q['e'],q['n']]for q in cells]))
    r.append(dict(role=a['id'],nominalCrossingBoundsEPSG2961=[[e0,n0],[e1,n1]],virtualRayAGLRangeM=[lo,hi],
                  comparisons=cases))
print(json.dumps(dict(scope='2020 unclassified first-return P95 relative to historical locally supported ground, compared to virtual ray range relative to its own simulated ground. Comparative box support only, not proof of a specific tree, branch opacity or clearance.',
                      unknownDoesNotMeanClear=True,numberOfFixedRegistrationOffsets=9,
                      noVegetationMoveOrOldFlightPromotion=True,crossings=r),indent=2,allow_nan=False))
