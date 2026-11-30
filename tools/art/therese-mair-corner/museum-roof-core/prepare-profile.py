"""Emit only the exact independently passing museum-core row from the frozen paired HOLD."""
from pathlib import Path
import argparse,hashlib,json
D=Path(__file__).resolve().parent
H=lambda b:hashlib.sha256(b).hexdigest()
PINS={
'PAIR-SOURCE.sha256':'cbaa824118e22514d242b9f89d3023d802c194560c67cbac255dee471e1d3957',
'CORE-PRELOCK.md':'58a6f62b616bfc4e8a40b742478afbb0e34fc68a2dcd5f0d1095c12a6a1b3427',
'CORE-SUPPORT.json':'a7e147bf230dc314014461549931f611d47633ce2728fbc1e28b21d8e1c42334',
'EXTENT-NEGATIVE.json':'7a8e00615969a1a8c998618b01ddb37aaf669a3bcd0b57b7770832584f82e7fe',
'MAIR-HISTORICAL-ROOF-FIRST.json':'c80667f80169e081511b856ea9ab9a7d2148d0bc3cb21c6c4a14d22825aa25d8',
'INDEPENDENT.json':'386fc7311ebbb3317e1f47242f3c0be3eb7feb96ac276b3ee123f2121abfecf2',
}
def need(x,m):
 if not x:raise RuntimeError(m)
def fmt(x):
 return ((json.dumps(x,indent=2,allow_nan=False))+'\n').encode()
def profile():
 inps={f:(D/'evidence'/f).read_bytes() for f in PINS}
 for f,h in PINS.items():need(H(inps[f])==h,'exact evidence drift '+f)
 data=json.loads(inps['CORE-SUPPORT.json']);a,b=data['cases']
 neg=json.loads(inps['EXTENT-NEGATIVE.json']);fit=json.loads(inps['MAIR-HISTORICAL-ROOF-FIRST.json'])
 fa,fb=[fit['results'][str(p)]['pitch'] for p in (109783,109784)]
 need(data['qualified'] is False and data['detached'] and data['units']=='metres' and
  data['fixedCellM']==.5 and not data['axisOrGeometryPlacement'] and not data['usesRawHeights'] and
  not data['sourcePointOrPolygonExport'] and not data['worldAnchors'],'scope broadened')
 need(a['planLabel']==109783 and b['planLabel']==109784 and 'cellSpan' not in b and
  neg['cases'][1]['actualContinuousCenterWidthAtFixedMinimumDepthM']==0,'the unqualified independent neighbor stays absent')
 need(a['cellSpan']==[-12,4,-8,9] and a['horizontalCells']==272 and a['chartedAreaM2']==68 and
  a['ridgeSpanM']==8 and a['twoCrossSpansM']==[4,4.5] and a['crossPlanPoints']==0 and a['sourcePoints']==773 and
  data['sourceAuthority']['pitchReceipt']==PINS['MAIR-HISTORICAL-ROOF-FIRST.json'],
  'not the original approved museum result')
 need(a['riseAlongLocalX']==fa['alongSlope'] and a['downslopeByCrossSign']==fa['twoDownslopes'] and
  a['relativeRidgeYAtLocalCenterM']==fa['modeledRidgeElevationAtCenter']-fb['modeledRidgeElevationAtCenter'],
  'a fixed coefficient moved')
 return {
  'schema':'detached-mair-109783-roof-core-museum-only-v1','planLabel':109783,'acquisitionYear':2020,
  'epochScope':'one historical 2020 acquisition', 'independentNeighborAbsent':True,'pairedStudyHold':True,
  'surfaceCoverage':'sample-supported inner analytical roof only; no exterior edges, mounting or survey',
  'localAxes':'X fitted hinge; Y relative up; Z signed across hinge, no geographic bearings',
  'yZeroMeaning':'109784 recorded modeled ridge center only as relative numeric gauge, not a neighbor mesh or site datum',
  'studyUnits':'metre','sourcePins':{**PINS,'COPC-2020':data['sourceAuthority']['copc2020'],'2026-plan-cage':data['sourceAuthority']['modernPlan2026']},
  'fixedGridM':data['fixedCellM'],'selectedCellSpan':a['cellSpan'],'enclosedPlanAreaM2':a['chartedAreaM2'],
  'signedAlongRise':a['riseAlongLocalX'],'signedCoreRidgeCenterY':a['relativeRidgeYAtLocalCenterM'],
  'fallSlopesMagnitude':a['downslopeByCrossSign'],'supportCounts':{'admittedOwnFirstReturns':a['sourcePoints'],'contiguousChosenCells':a['horizontalCells']},
  'positiveReservesM':{'ownClosedPlan':a['minOwnFullSquareReserveM'],'otherClosedPlan':a['minNeighborFullSquareSupportLineReserveM'],
   'worstSupportUpper':a['maxContinuousNearestAdmittedXYM']},
  'mountAuthority':False,'georeference':False,'wallOrEaveExtent':False,'rawGeometryExport':False,
 }
def emit():
 p=profile()
 jsonBytes=fmt(p)
 docTS=('// Generated from exact Q715+frozen museum-only support. No source coordinates.\n'
       'export const MUSEUM_PROFILE='+jsonBytes.decode().strip()+' as const;\n').encode()
 return jsonBytes,docTS
if __name__=='__main__':
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('--check',action='store_true');o=a.parse_args()
 for file,expected in zip(['PROFILE.json','museum-profile.generated.ts'],emit()):
  path=D/file
  if o.check:need(path.read_bytes()==expected,'artifact differs '+file)
  else:
   with path.open('xb') as f:f.write(expected)
