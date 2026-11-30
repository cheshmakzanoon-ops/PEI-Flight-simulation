"""Freeze exact old atlas, geometry/hold cells, native datum, COPC and DTM budgets before any point ranges."""
from pathlib import Path
from hashlib import sha256
import importlib.util,io,gzip,re,json,sys
import numpy as np
from laspy import LasHeader
H=lambda b:sha256(b).hexdigest()
def get(p,h=None):
 b=Path(p).read_bytes()
 if h:assert H(b)==h,(p,H(b),h)
 return b
def J(p,h=None):return json.loads(get(p,h))
def module(p,n):
 s=importlib.util.spec_from_file_location(n,p);x=importlib.util.module_from_spec(s);s.loader.exec_module(x);return x
C=Path(sys.argv[1]);W=Path(sys.argv[2]);A=Path(sys.argv[3]);p=C/'tools/qa/roof-copc-coherence.py'
get(p,'0134bd8f24532a0f3197fe0de0450f4e9cee094e8aa5ce3bd66a3cac737ce40d');qa=module(p,'qa')
get(C/'tools/art/province-ground-relief/read-paired.py','61590a46258ee7add6bc62071445996bce3693c50ff50bf7a7d1d27104024ab7')
get(A/'SOURCE.sha256','b257a3605bc1e7564b2b2abd4161349d6daa9aa95ec3acad851adb7d719c1ac1')
arch=J(A/'EMITTED-BROWSER.json')
assert H(get(A/'EMITTED-BROWSER.json'))==next(r.split()[0]for r in (A/'SOURCE.sha256').read_text().splitlines()if r.endswith('  EMITTED-BROWSER.json'))
for k,v in arch['lanes'].items():
 for lane in v.values():get(A/'payload-browser'/lane['file'],lane['packedSHA256'])
pr=C/'public/world/buildings';index=J(pr/'index.json',arch['atlas']['index'])
assert index['sha256']==arch['atlas']['all']=='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'
t=next(x for x in index['tiles']if x['id']=='q031111');assert t==arch['atlas']['wire']
with (pr/index['file']).open('rb')as f:
 f.seek(t['offset']);wire=f.read(t['bytes'])
assert H(wire)==t['sha256']=='d715f8aada1b4d59e2ae90f36dd32ee0fc7c5ba13771f02f93d9b7933d9ecfa2'
F=json.loads(gzip.decompress(wire))['features'];assert len(F)==t['count']==577
old=J(W/'stock-foot-rays.json.faces.json','7b890503bf5bbfca86741f5eaefbb87bcd6ebf39072a62fac57fe7e0a0f8e0c4')
h=get('official-head.bin','ea7ac3c954036e7ee5b32892ecfb257fad174d6da491c54429c0f98e586a5595')
raw=LasHeader.read_from(io.BytesIO(h),read_evlrs=False)
http=get('official-head.txt','a50378cca64feb83bf9b24f1a2c1b5eda3513d0795b7efa17853405f3c387ef9').decode('ascii')
assert re.search(r'^HTTP/2 206\s*$',http,re.M) and re.search(r'^content-length: 16384\s*$',http,re.M|re.I)
e,n=re.search(r'^etag: ("a45dd08d6d53440e8f6ed84b3d8b038c-6")\s*$',http,re.M|re.I).group(1),int(re.search(r'^content-range: bytes 0-16383/(47870188)\s*$',http,re.M|re.I).group(1))
wkt=raw.vlrs.get_by_id('LASF_Projection',(2112,))[0].string.strip(chr(0))
assert H(wkt.encode())=='6f15a566bdf98f65f06c99fc8877fe2a4b7fe4a2ebeb17238b8923a8ca673a40'
assert wkt.endswith('AUTHORITY["EPSG","2961"]]') and 'VERT' not in wkt and str(raw.version)=='1.4' and raw.point_format.id==6
assert list(raw.scales)==[.001,.001,.001]
dtmHead=get('dtm.bin','cc460f169f0da291f44141df45e2ddda8098bdfa66db86f95895ef992f28fdd5')
dtmHttp=get('dtm.hdr','7fc489e27ca86289fb508a00b6ae78b699978bea77230cb0a0dd9305ee1bc985')
assert len(dtmHead)==8192 and b'content-range: bytes 0-8191/34973844421' in dtmHttp.lower()
rules={
 'excludeNearestOtherSignedFootprintM':1.0,'endpointTrimM':.35,'minimumEdgeLengthM':7.0,'uniqueClosestEdgeGapM':.055,
 'roofInwardBandM':[.12,.88],'groundOutwardBandM':[.12,1.18],'outwardClass6ScreenM':[.12,.65],
 'edgeFullStationBinMetreRange':[1,1.16],'minimumEdgeRoofPulsesPerBin':3,'minimumEdgeGroundPulsesPerBin':2,
 'minimumFractionOfEdgeBinsQualified':.75,'minimumFractionOfCompletePerimeterPaired':.72,
 'minPerEdgeNonAdjacentAuthorHeldPairedBins':[3,2],
 'holdStationModuloThree':1,'authorMinStationGapToHeldM':.35,
 'interiorRidgeGapM':.55,'interiorBoundaryReserveM':1.25,
 'minimumInteriorDistinctPulsesEachTwoModelSides':25,'minEach2mSpatialBlocks':4,
 'wholeRimRequiresAllFourEdgesNotJustThree':True,'threeEdgeProspectDoesNotQualifyMount':True,
 'datum':{'outwardM':[1.4,4.1],'maxDtmStencilRangeM':.24,'minIndependentPulses':80,'minNative2mBlocks':12,
   'maxAbsMedianM':.05,'maxAbsP90M':.15,'maxBlockMedianAbsP90M':.10},
 'geometryNextStudy':'If all four independent edge controls and datum pass: a separate datum-qualified raw roof hold should require both geometry sides present, model would preserve exact old toes and verify raw near-edge shape residual, cross-edge position bounds, no confident unmodeled outward roof beyond .35 m, no borrowed height from stock wall or assumed eaves. No roof height or mount authorized here. Three edges are only a follow-up data lead.'}
proj=lambda v:qa.transform(v,'EPSG:4326','EPSG:3979')
roles=[]
for i in [404,537,554]:
 f=F[i];ll=np.asarray(f['footprint'],float);assert ll.shape==(4,2) and not f.get('holes')
 expected=next(j for j in old if [j['tile'],j['i']]==['q031111',i])
 oldxyz=np.asarray(expected['old']['P']).reshape(-1,3)
 nextxyz=np.asarray(expected['next']['P']).reshape(-1,3)
 meta=next(j for j in arch['affectedRoles']if j['i']==i)
 assert H(oldxyz.astype('<f4').tobytes())==meta['old']['allSixOwnSHA256']['position']
 assert H(nextxyz.astype('<f4').tobytes())==meta['candidate']['allSixOwnSHA256']['position']
 X=proj(ll);o=X-np.mean(X,axis=0)
 E=np.roll(o,-1,axis=0)-o
 assert len(X)==4 and np.abs(E[:,0]*np.roll(E[:,1],-1)-E[:,1]*np.roll(E[:,0],-1)).min()>30
 semiperim=np.linalg.norm(E,axis=1)
 assert np.all(semiperim>=rules['minimumEdgeLengthM'])
 bounds=4.25;longLatMargin=np.array([bounds/76762.59317717304,bounds/111161.08375388647])
 N=[]
 for j,g in enumerate(F):
  if j==i:continue
  poly=np.array(g['footprint'],dtype=float);assert poly.shape[1]==2
  if (poly.max(0)<ll.min(0)-2.5*longLatMargin).any()or(poly.min(0)>ll.max(0)+2.5*longLatMargin).any():continue
  N.append([j,proj(poly).tolist()])
 # Reference fitted two-slope domain only (these are not sampled new heights).
 cap=nextxyz[-18:].reshape(6,3,3);ia,ib=[0,3,4],[1,2,5];a,b=cap[ia].reshape(-1,3),cap[ib].reshape(-1,3)
 normals=np.cross(cap[:,1]-cap[:,0],cap[:,2]-cap[:,0]);normals/=np.linalg.norm(normals,axis=1)[:,None]
 assert np.max(np.linalg.norm(normals[ia]-normals[0],axis=1))<.00002 and np.max(np.linalg.norm(normals[ib]-normals[1],axis=1))<.00002
 ma={tuple(x) for x in a};mb={tuple(x) for x in b};L=np.array(sorted(ma&mb))
 assert L.shape==(3,3) and np.ptp(L[:,1])<=.000015
 m=arch['CPUAndNativeAnchors']['cpuM']
 def unproject(v):return np.c_[(v[:,0]+m[12])/76762.59317717304-63.2,46.5-(v[:,2]+m[14])/111161.08375388647]
 R=proj(unproject(L));axis=R[-1]-R[0];axis/=np.linalg.norm(axis)
 normal=np.array([-axis[1],axis[0]])
 v0=proj(unproject(a));v1=proj(unproject(b))
 sideA=np.median((np.unique(v0,axis=0)-R[0])@normal)
 sideB=np.median((np.unique(v1,axis=0)-R[0])@normal)
 # The median has three ridge points of five; orient using extremes.
 if not sideA*sideB<0.:
  sideA=((v0-R[0])@normal)[np.argmax(abs((v0-R[0])@normal))]
  sideB=((v1-R[0])@normal)[np.argmax(abs((v1-R[0])@normal))]
 assert sideA*sideB<0
 if sideB<0:normal=-normal
 assert abs((R[1]-R[0])@normal)<.00004
 g=np.r_[np.floor(X.min(0)-bounds),np.ceil(X.max(0)+bounds)]
 u=qa.transform(qa.indexes(g),'EPSG:3979',wkt)
 u=np.r_[u.min(0)-.12,u.max(0)+.12]
 assert np.all(raw.mins[:2]<u[:2]) and np.all(raw.maxs[:2]>u[2:]) and max(u[2:]-u[:2])<38.
 x=int(g[0]-2261621)-1;y=int(371370-g[3])-1
 w=max(32,int(g[2]-g[0])+2);h0=max(32,int(g[3]-g[1])+2)
 roles.append({'i':i,'oldWireOrdinal':['q031111',i],'stockWholeRowP':meta['old']['allSixOwnSHA256']['position'],
  'modelHoldWholeRowP':meta['candidate']['allSixOwnSHA256']['position'],'orderedOldOutline3979':X.tolist(),
  'closed3979':g.tolist(),'closedLAS2961':u.tolist(),'nearGuardPolys3979':N,'edgesM':semiperim.tolist(),
  'datedDtmCrop':[x,y,w,h0],'priorModeledRidge3979':R.tolist(),'normalToModelSecondSide':normal.tolist()})
print(json.dumps({'scope':'Cornwall 2020 native COPC point availability and class2 numerical datum gate only; four original ordered edges on each unchanged signed roof plan. No raw roof Z, no eave authority, no new geometry/placement.',
 'inputs':{'sixLaneHoldSeal':H(get(A/'SOURCE.sha256')),'nativeEmittedPriorArchive':H(get(A/'EMITTED-BROWSER.json')),
   'stockIndex':arch['atlas']['index'],'stockWire':t,'planOnlyCopcQa':'0134bd8f24532a0f3197fe0de0450f4e9cee094e8aa5ce3bd66a3cac737ce40d','datedReader':'61590a46258ee7add6bc62071445996bce3693c50ff50bf7a7d1d27104024ab7',
   'schemaEndpoint':'https://datacube.services.geo.ca/pgstac/api/collections/hrdem-lidar/items/PEI-Prince_Edward_Island_2020-1m','officialOpenLicenceProduct':'https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947'},
 'source':{'url':'https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_383000_687000.copc.laz',
   'horizontalEPSG':2961,'literalWKT':wkt,'vertical':'CGVD2013 advertised product, not in this literal 2-D VLR. Check numerical datum only via signed nearby class2 vs dated DTM.', 'sourceObjectBytes':n,'etag':e,'wholeCount':raw.point_count,
   'headSHA256':'ea7ac3c954036e7ee5b32892ecfb257fad174d6da491c54429c0f98e586a5595'},
 'dtm':{'url':'https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/PEI-Prince_Edward_Island_2020-1m-dtm.tif',
  'sourceObjectBytes':34973844421,'etag':'"9e5249deef1137ddcce504d6f4bca1a9-131"',
  'headSHA256':H(dtmHead),'headerReceiptSHA256':H(dtmHttp),'native3979Grid':[2261621,1,0,371370,0,-1]},
 'bounded':{'maxCopcBytesInclHeader':9*1024*1024,'maxCopcRequestsInclHeader':85,'maxOneOwnerDecodedRows':30000,'maxThreeWindowDecodedRows':70000,
   'maxDtmBytesInclHeader':3*1024*1024,'maxDtmRequestsInclHeader':10},
 'pointPolicy':'XY first unique point identity (integer X and Y, unsigned point-source, literal finite GPS time; veto every duplicate instead of picking a row); no withheld/synthetic/overlap; exact class6 or class2. Independence of data/date is NOT asserted.',
 'gates':rules,'roles':roles},indent=2))
