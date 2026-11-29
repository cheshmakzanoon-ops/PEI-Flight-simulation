from pathlib import Path
import sys,json,math,hashlib
p,s,o=map(Path,sys.argv[1:])
stamp=lambda b:hashlib.sha256(b).hexdigest()
db=json.loads(p.read_text()); old=json.loads(s.read_text())
L=6378137*math.pi/180*math.cos(math.radians(46.5))/math.sqrt(1-.00669437999014*math.sin(math.radians(46.5))**2)
M=6378137*math.pi/180*(1-.00669437999014)/(1-.00669437999014*math.sin(math.radians(46.5))**2)**1.5
w=lambda a:((a[0]+63.2)*L,(46.5-a[1])*M)
geo=lambda a:(a[0]/L-63.2,46.5-a[1]/M)
def edges(r):return zip(r,r[1:])
def inside(x,z,r):
 return sum(1 for a,b in edges(r) if (a[1]>z)!=(b[1]>z) and x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])%2==1
def dist(x,z,r):
 def nn(a,b):
  dx,dz=b[0]-a[0],b[1]-a[1]; sc=dx*dx+dz*dz
  t=0 if not sc else max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/sc))
  return math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)
 return min(nn(a,b)for a,b in edges(r))
F=[f for f in db['features'] if f['properties'].get('fieldid')=='1780396']
assert len(F)==1 and F[0]['geometry']['type']=='Polygon'
j=F[0]['properties']; assert (j['landuse'],j['subuse'],j['cover1'],j['height'],j['crown'])==('TRN','LH','GRS',0,0)
r=[list(map(w,ring))for ring in F[0]['geometry']['coordinates']]
assert len(r)==1
xo,_,zo=old['towerSeat']['xyz']; draft=[]; blocked={}
for row in old['owners']:
 x,z,y,h,b,*_=row
 if not inside(x,z,r[0]):continue
 D=dist(x,z,r[0]); radius=.55*b+.75
 result={'x':x,'z':z,'stockRootY':y,'stockPredictedHeightM':h,'stockPredictedWidthM':b,
         'lonLat':geo((x,z)),'surveySearchRadiusM':radius,'insideMappedYardM':D,
         'originalWholeOwnerWordsSHA256':stamp(json.dumps(row,separators=(',',':')).encode())}
 if D-radius<3:blocked[(x,z)]='source boundary and foliage edge clearance';continue
 if math.hypot(x-xo,z-zo)<radius+5:blocked[(x,z)]='historic structure clearance';continue
 if h<5:blocked[(x,z)]='not a presumed tall root';continue
 draft.append(result)
doc={'scope':'Private canopy-source challenge only. No forest is removed, model or datum updated yet.',
 'provinceSource':'https://gis.princeedwardisland.ca/server/rest/services/Hosted/CLUI2020_OpenData/FeatureServer/0',
 'sourceDataLicence':'Open Government Licence - Prince Edward Island, source inventory park/transport footprint only. No imagery export.',
 'provinceFileBytesSHA256':stamp(p.read_bytes()),'sourceField':j,'baseNativeProofSHA256':stamp(s.read_bytes()),
 'metric':'Read the matching 2020 PEI NRCan DTM and DSM signed 1m pixel centres in EPSG3979; euclidean match within each projected model footprint. Classify per root only if valid coverage >=98%, DTM minimum above 1.0m, 90th percentile DSM-DTM <=.40m and maximum <=1.25m. Verify exact source geotransforms and CRS and no retained land-cover/road/building conflicts before exploring visuals. Date is 2020, not a comprehensive 2025 inventory. No retuning these thresholds after measuring.',
 'deniedByPrelock':[[list(k),v]for k,v in blocked.items()],'registeredCandidates':draft}
o.write_text(json.dumps(doc,indent=2)+'\n')
print(len(draft),len(blocked),stamp(o.read_bytes()))
for q in draft:print(q['x'],q['z'],q['surveySearchRadiusM'],q['insideMappedYardM'])
