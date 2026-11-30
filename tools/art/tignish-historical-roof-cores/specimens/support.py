"""Closed horizontal support only. No absolute source Z or published georeference."""
import argparse,ctypes as cs,gzip,hashlib,itertools,json,math,subprocess
from ctypes.util import find_library
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree

ROOT=Path(__file__).resolve().parent
HASH=lambda x:hashlib.sha256(x).hexdigest()
BASE='2ef28aa4e450b1779d948ebd3b3e3ce3a088bd36'
PRELOCK='820cb9319dbb30a50eb0d6ce33109506b6ac2232603611499e840f48290b7763'
PINS={
 'HISTORIC-RESULT.json':'09756900792b25f4f053b3227db67f27d2c44bafa1a854c032dd069146c290c9',
 'HISTORIC-RELATIVE-SURFACE.json':'a92cf32bcb03c72a903d71b29cfbc35d7571ff181baf3dde7bcd1d5da5928c49',
 'LIDAR-PLAN-IDS.json':'6a7b84b33c2ff69e341f7c80b011d4fdade2baaae6b43465cfdde769a0070505',
 'LIDAR-SOURCE.sha256':'fc51cedbb6c2c189fe879faa6c0af2c2079a4d5549402264ed84cb30cddafbc1',
 'HISTORICAL-PRELOCK.md':'99933aab48a07338075e042645911851b5248dabae8e7c02d2f03315e81e0b6c',
}
INDEX='fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0'
ATLAS='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'
TILE='8e9d176981e278c8e9faba0aada6287d5330a073419a9fb1c3af2befa7c9bce4'
ORDER=(48,90,237,262,354,371,573)
ACCEPT=(48,262,354,371)
GRID=.5
OWN=.675
OTHER=.18
WITNESS=.40
CONTINUOUS=(math.sqrt(2)*GRID/4)
# Deliberately draw no new coordinates from raw point locations.
WITNESS_OFF=np.array(tuple(itertools.product((0.,.25,.50),repeat=2)))
ROUND=1e-8

def need(x,msg):
 if not x:raise RuntimeError(msg)
def contents(path,pin):
 body=path.read_bytes()
 need(HASH(body)==pin,'wrong exact input '+str(path.name))
 return body

class Topology:
 """GEOS filled polygon containment and distance, avoiding corner-only tests."""
 def __init__(self):
  self.l=cs.CDLL(find_library('geos_c')or'libgeos_c.so.1')
  vv,ii,dd,cc=cs.c_void_p,cs.c_int,cs.c_double,cs.c_char
  args={
   'GEOS_init_r':(vv,[]),'GEOS_finish_r':(None,[vv]),
   'GEOSWKTReader_create_r':(vv,[vv]),'GEOSWKTReader_read_r':(vv,[vv,vv,cs.c_char_p]),'GEOSWKTReader_destroy_r':(None,[vv,vv]),
   'GEOSGeom_destroy_r':(None,[vv,vv]),'GEOSisValid_r':(cc,[vv,vv]),'GEOSBoundary_r':(vv,[vv,vv]),
   'GEOSCovers_r':(cc,[vv,vv,vv]),'GEOSDistance_r':(ii,[vv,vv,vv,cs.POINTER(dd)]),
  }
  for name,(typ,lanes) in args.items():
   f=getattr(self.l,name);f.restype=typ;f.argtypes=lanes
  self.h=self.l.GEOS_init_r();need(self.h,'no exact geometry context')
  self.r=self.l.GEOSWKTReader_create_r(self.h);need(self.r,'no geometry reader')
  self.kept=set()
 def close(self):
  for p in list(self.kept):self.destroy(p)
  self.l.GEOSWKTReader_destroy_r(self.h,self.r);self.l.GEOS_finish_r(self.h)
 def destroy(self,p):
  need(p in self.kept,'foreign geometry pointer')
  self.kept.remove(p);self.l.GEOSGeom_destroy_r(self.h,p)
 def add(self,p):
  need(p is not None,'empty geometry');self.kept.add(p);return p
 def wkt(self,s):
  return self.add(self.l.GEOSWKTReader_read_r(self.h,self.r,s.encode('ascii')))
 def area(self,r):
  p=np.asarray(r,float)
  need(p.ndim==2 and p.shape[1]==2 and len(p)>=3 and np.isfinite(p).all(),'invalid signed plan')
  if np.array_equal(p[0],p[-1]):p=p[:-1]
  need(len(p)>=3,'invalid original polygon closure')
  return self.wkt('POLYGON (('+','.join('%.17g %.17g'%(x,y)for x,y in [*p,p[0]])+'))')
 def box(self,i,j):
  x,z=i*GRID,j*GRID
  return self.area([(x,z),(x+GRID,z),(x+GRID,z+GRID),(x,z+GRID)])
 def points(self,p):
  return self.wkt('MULTIPOINT ('+','.join('(%.17g %.17g)'%(x,y)for x,y in p)+')') if len(p) else None
 def valid(self,g):
  return self.l.GEOSisValid_r(self.h,g)==b'\x01'
 def boundary(self,g):
  return self.add(self.l.GEOSBoundary_r(self.h,g))
 def covers(self,a,b):
  v=self.l.GEOSCovers_r(self.h,a,b);need(v in (b'\x00',b'\x01'),'closed coverage could not be evaluated')
  return v==b'\x01'
 def distance(self,a,b):
  d=cs.c_double()
  need(self.l.GEOSDistance_r(self.h,a,b,cs.byref(d))==1 and math.isfinite(d.value)and d.value>=0,'unknown true distance')
  return d.value

def xy_project(rings):
 n=np.asarray([len(x) for x in rings],dtype=np.int32)
 need(n.sum()>0 and n.min()>=3,'unexpected signed ring size')
 words=''.join('%.14f %.14f\n'%(x,y)for r in rings for x,y in r)
 r=subprocess.run(['gdaltransform','-s_srs','EPSG:4326','-t_srs','EPSG:2961'],
                  input=words,text=True,capture_output=True,check=True)
 xy=np.loadtxt(r.stdout.splitlines(),ndmin=2)[:,:2]
 need(len(xy)==n.sum()and np.isfinite(xy).all(),'incomplete historic projection')
 return np.split(xy,np.cumsum(n)[:-1])

def atlas_read(repo):
 q=repo/'public/world/buildings'
 manifest=json.loads(contents(q/'index.json',INDEX))
 stock=contents(q/manifest['file'],ATLAS)
 need(manifest['sha256']==ATLAS and manifest['bytes']==len(stock)and len(manifest['tiles'])==295 and manifest['holes']==0,'different signed atlas')
 ids=[]; rings=[]
 for t in manifest['tiles']:
  name,length,offset=t['id'],t['bytes'],t['offset'];part=stock[offset:offset+length]
  need(len(part)==length and HASH(part)==t['sha256'],'different signed range '+name)
  if name=='q22301':need(t['sha256']==TILE and (offset,length,t['count'])==(3805352,25355,593),'unknown main source owner')
  rows=json.loads(gzip.decompress(part))['features']
  need(len(rows)==t['count'],'wrong signed row count '+name)
  for j,row in enumerate(rows):
   need(not row.get('holes'),'unsupported nested signed polygon')
   ids.append((name,j));rings.append(row['footprint'])
 need(len(ids)==len(set(ids))==manifest['count']==85866 and sum(map(len,rings))==manifest['vertices']==538919,'missing signed footprint')
 P=xy_project(rings)
 bounds=np.asarray([np.r_[p.min(0),p.max(0)] for p in P])
 return ids,P,bounds

def eligible_old(raw,p):
 """Original admitted boundary math; only XY and original source ID lanes."""
 x,y=raw[:,:2].T;m=np.zeros(len(raw),bool);dist=np.full(len(raw),np.inf)
 for a,b in zip(p,np.roll(p,-1,axis=0)):
  e=b-a
  need(e@e>0,'zero-length focus edge')
  t=np.clip(((raw[:,:2]-a)@e)/(e@e),0,1)
  dist=np.minimum(dist,np.linalg.norm(raw[:,:2]-a-t[:,None]*e,axis=1))
  if e[1]:m^=((a[1]>y)!=(b[1]>y))&(x<(y-a[1])*e[0]/e[1]+a[0])
 return raw[m&(dist>=.60)]

def split_xy(xy):
 r=xy/.85; f=np.floor(r); u=r-f
 def hold(x):return np.isin((x[:,0]*3+x[:,1]*5)%7,(1,3))
 test=hold(f); train=~test
 for off in itertools.product((-1,0,1),repeat=2):
  t=u-np.asarray(off)
  d=np.linalg.norm(np.maximum(0,np.maximum(-t,t-1)),axis=1)
  train&=~((d<=.152/.85)&hold(f+np.asarray(off)))
 keys=np.floor(xy/.36).astype(np.int64)
 groups={tuple(j)for j in keys[test]}
 train&=np.array([tuple(j) not in groups for j in keys],dtype=bool)
 need(not np.any(train&test) and not groups.intersection(tuple(j)for j in keys[train]),'mixed train/held XY partition')
 def med(sel):
  a=xy[sel];_,imap=np.unique(keys[sel],axis=0,return_inverse=True)
  return np.asarray([np.median(a[imap==i],axis=0)for i in range(int(imap.max())+1)]).reshape((-1,2)) if len(a) else np.empty((0,2))
 return med(train),med(test)

def raw_xy(hist,which,p):
 # One pinned file for all admitted geometry opportunities in this specific study.
 from laspy import CopcReader,DecompressionSelection as D
 from laspy.copc import Bounds,load_octree_for_query
 selection=D.XY_RETURNS_CHANNEL | D.CLASSIFICATION | D.FLAGS | D.POINT_SOURCE_ID
 need(not selection.is_set(D.Z),'unexpected elevation decompression')
 with CopcReader.open(hist/(which+'.copc.laz'),decompression_selection=selection)as c:
  wkt=[x.string for x in c.header.vlrs if x.__class__.__name__=='WktCoordinateSystemVlr']
  need(len(wkt)==1 and 'EPSG","2961' in wkt[0]and c.header.version.major==1 and c.header.version.minor>=4 and
   c.header.point_format.id>=6,'original horizontal WKT or physical selective decode not qualified')
  a,b=p.min(0)-1.2,p.max(0)+1.2
  # laspy 2.6.1 query() checks record Z even with two-dimensional Bounds.
  # Use its same original octree selection and exact integer XY window,
  # but do not request, read or filter any record elevation.
  full=Bounds(a,b).ensure_3d(c.header.mins,c.header.maxs)
  nodes=load_octree_for_query(c.source,c.copc_info,c.root_page,query_bounds=full,level_range=None)
  h=c._fetch_and_decompress_points_of_nodes(nodes)
  aa=np.round((a-c.header.offsets[:2])/c.header.scales[:2]).astype(np.int32)
  bb=np.round((b-c.header.offsets[:2])/c.header.scales[:2]).astype(np.int32)
  position=(aa[0]<=h.X)&(h.X<=bb[0])&(aa[1]<=h.Y)&(h.Y<=bb[1])
  ok=position&(np.asarray(h.classification)==6)&(np.asarray(h.return_number)==1)&~np.asarray(h.withheld,dtype=bool)&~np.asarray(h.overlap,dtype=bool)&~np.asarray(h.synthetic,dtype=bool)
  words=np.column_stack([np.asarray(getattr(h,s))[ok]for s in ('x','y','point_source_id')])
  return words

def cell_check(g,own,bound,others,kd,i,j):
 q=g.box(i,j)
 try:
  if not g.covers(own,q):return 'own',None
  d=g.distance(bound,q)-ROUND
  if d<OWN:return 'own',None
  other=min((g.distance(q,a)for a in others),default=1e6)-ROUND
  if other<OTHER:return 'neighbor',None
  hits=kd.query(WITNESS_OFF+GRID*np.array([i,j]))[0]
  w=float(hits.max()+ROUND)
  if w>WITNESS:return 'density',None
  return 'valid',(d,other,w)
 finally:g.destroy(q)

def choose(flags,ox,oz,author,held):
 """Uniform prospective order; no residual/amplitude metadata consulted."""
 # flags indexed integer left lower tile corner numerically offset here.
 flags=flags.astype(np.int32)
 I=np.pad(flags,((1,0),(1,0))).cumsum(0).cumsum(1)
 minz,maxz=oz,oz+flags.shape[1]
 minx,maxx=ox,ox+flags.shape[0]
 assert ox<=0 and oz<=0 and maxx>=0 and maxz>=0
 best=None;stats={'fullyClosedRectangles':0,'qualifiedRectangles':0}
 def parts(U,x0,x1,z0,z1):
  x,z=U.T
  ind=(x>x0*GRID)&(x<x1*GRID)&(z>z0*GRID)&(z<z1*GRID)
  return [int((ind&(sx*x>0)&(sz*z>0)).sum())for sz in (-1,1)for sx in (-1,1)]
 for x0 in range(minx,0):
  for x1 in range(max(1,x0+10),maxx+1):
   h=x1-x0; a,b=x0-ox,x1-ox
   for z0 in range(minz,-2):
    for z1 in range(3,maxz+1):
     c,d=z0-oz,z1-oz;n=h*(z1-z0)
     if I[b,d]-I[a,d]-I[b,c]+I[a,c]!=n:continue
     stats['fullyClosedRectangles']+=1
     k=(x0,x1,z0,z1)
     focus=parts(held,*k);independent=parts(author,*k)
     if min(focus)<1 or min(sum(focus[:2]),sum(focus[2:]),sum(independent[:2]),sum(independent[2:]))<6:continue
     stats['qualifiedRectangles']+=1
     order=(-n,-min(-z0,z1),abs(x1+x0),abs(z1+z0),k)
     if best is None or order<best[0]:
      best=(order,k,independent,focus)
 return best,stats

def owner(hist,i,ids,shapes,bounds,fit,plan):
 ix=ids.index(('q22301',i));p=shapes[ix];o=fit['pitch']
 tail=np.roll(p,-1,axis=0)-p;k=np.linalg.norm(tail,axis=1)
 need(o['axisLabel']=='long' and np.all(k>0) and .2<=o['ridgeFraction']<=.801,'incorrect published historical fit')
 u=tail[np.argmax(k)]/k.max();v=np.array([-u[1],u[0]])
 C=p.mean(0);score=(p-C)@v
 cut=score.min()+o['ridgeFraction']*(score.max()-score.min())
 def local(points):
  a=points-C
  return np.column_stack([a@u,a@v-cut])
 old=eligible_old(raw_xy(hist,plan['boundingKilometreTiles'][0],p),p)
 if len(np.unique(old[:,:2],axis=0))!=len(old):return {'status':'HOLD ambiguous repeated XY; exact prior cohort cannot be reconstructed without height'}
 actual={str(int(n)):int(k)for n,k in zip(*np.unique(old[:,2],return_counts=True))}
 need(len(old)==fit['eligibleRaw'] and actual==fit['groundSeparatedSourceIds'] and actual=={'30711':len(old)},'old raw cohort mismatch for '+str(i))
 a,b=split_xy(old[:,:2]);A,B=local(a),local(b);raw=local(old[:,:2]);sides=[int((B[:,1]<0).sum()),int((B[:,1]>=0).sum())]
 need([len(a),len(b)]==[fit['trainMedians'],fit['heldMedians']]and sides==o['heldSideCounts'],'old outside/held split mismatched')
 W=local(p)
 low,high=np.floor(W.min(0)/GRID).astype(int),np.ceil(W.max(0)/GRID).astype(int)
 need(np.all(low<0)&np.all(high>0)and np.all(high-low<=200),'changed original cut geometry')
 # Because support lies inside the complete old domain, any rival closer
 # than .18m has an overlapping enclosing rectangle in the projected plane.
 peers=np.flatnonzero((bounds[:,0]<=bounds[ix,2]+OTHER+ROUND)&(bounds[:,2]>=bounds[ix,0]-OTHER-ROUND)&
  (bounds[:,1]<=bounds[ix,3]+OTHER+ROUND)&(bounds[:,3]>=bounds[ix,1]-OTHER-ROUND))
 G=Topology()
 status={'qualifiedHistoricalRawXY':len(old),'authorGroupCountXY':len(a),'heldGroupCountXY':len(b),
  'heldSidesXY':sides,'sourceIDs':actual,'nearSignedNeighbors':len(peers)-1}
 try:
  g=G.area(W);near=[G.area(local(shapes[j]))for j in peers if j!=ix]
  need(G.valid(g),'invalid old signed outer shell')
  # An invalid nearby original plan does not disappear just because it can't
  # be interpreted as a clean polygon.
  if not all(G.valid(q) for q in near):return status|{'status':'HOLD malformed nearby signed plan'}
  if near:
   points=G.points(raw)
   dirty=min(G.distance(points,q)for q in near)
   if dirty<=ROUND:return status|{'status':'HOLD eligible raw XY is ambiguous between whole atlas plans'}
  d=G.boundary(g); kd=cKDTree(raw)
  flags=np.zeros(high-low,dtype=bool);limits=np.zeros((*flags.shape,3),dtype=float)
  totals={'own':0,'neighbor':0,'density':0,'valid':0}
  for x,z in itertools.product(range(low[0],high[0]),range(low[1],high[1])):
   name,check=cell_check(G,g,d,near,kd,x,z);totals[name]+=1
   if check is not None:
    flags[x-low[0],z-low[1]]=True; limits[x-low[0],z-low[1]]=check
  selected,stats=choose(flags,*low,A,B)
  status.update({'latticeCells':totals,**stats})
  if selected is None:return status|{'status':'HOLD no fixed closed two-side slab with old split support'}
  _,(x0,x1,z0,z1),author,held=selected
  used=limits[x0-low[0]:x1-low[0],z0-low[1]:z1-low[1]]
  u,v,w=float(used[:,:,0].min()),float(used[:,:,1].min()),float(used[:,:,2].max())
  number=(x1-x0)*(z1-z0)
  oldArea=abs(float(np.sum(W[:,0]*np.roll(W[:,1],-1)-W[:,1]*np.roll(W[:,0],-1))))/2
  A=number*GRID*GRID
  need(u>=OWN and v>=OTHER and w<=WITNESS and A>=15 and A<oldArea and x0<0<x1 and z0<0<z1,'chosen exact local extent not allowed')
  vertical={'along':o['detachedAlongGradient'],'negativeDrop':o['fallSlopes'][0],'positiveDrop':o['fallSlopes'][1]}
  need(math.isfinite(vertical['along'])and abs(vertical['along'])<.2 and all(.14<vertical[k]<1.4 for k in ('negativeDrop','positiveDrop'))and
   o['trainingRelativeRidgeOnly']==0,'original detached slopes not physically qualified')
  return status|{'status':'qualified independent historical relative core','localCellBounds':[int(j)for j in [x0,x1,z0,z1]],
   'closedCells':int(number),'chartAreaM2':float(A),'oldPlanAreaM2':oldArea,'oldPlanAreaCoveredFraction':float(A)/oldArea,
   'minOwnReserveM':u,'otherSignedPlansProvedReserveM':OTHER,'minDistanceToNearbyBoxQualifiedPlansM':None if not near else v,'maxWitnessDistanceM':w,'continuousNearestReturnCeilingM':w+CONTINUOUS,
   'authorXYGroupsByNegativeZNegXPosXThenPositiveZNegXPosX':author,'heldXYGroupsByNegativeZNegXPosXThenPositiveZNegXPosX':held,
   'relativeCoefficients':vertical}
 finally:G.close()

def evaluate(hist,repo):
 contents(ROOT/'CORE-PRELOCK.md',PRELOCK)
 ev={k:contents(ROOT/'evidence'/k,v)for k,v in PINS.items()}
 source=json.loads(ev['HISTORIC-RESULT.json']);phy=json.loads(ev['HISTORIC-RELATIVE-SURFACE.json'])
 plan=json.loads(ev['LIDAR-PLAN-IDS.json'])
 need([x['ordinal']for x in plan['rows']]==list(ORDER) and plan['sourceAtlas']==ATLAS and plan['sourceTile']==TILE,'owner planning receipt changed')
 for prior in (source,phy):
  need(prior['sourcePlan']==PINS['LIDAR-PLAN-IDS.json'] and prior['prelock']==PINS['HISTORICAL-PRELOCK.md'] and
   prior['sourceLidarManifest']==PINS['LIDAR-SOURCE.sha256'] and tuple(int(k)for k,v in prior['historical'].items()if v['passed'])==ACCEPT,'historic guard changed')
 for line in ev['LIDAR-SOURCE.sha256'].decode().splitlines():
  pin,key=line.split('  ',1);contents(hist/key,pin)
 ids,P,bounds=atlas_read(repo); result={}
 for row in plan['rows']:
  i=row['ordinal'];histId=str(i);h=source['historical'][histId];ref=phy['historical'][histId]
  if i not in ACCEPT:
   result[histId]={'status':'HOLD previous fixed historical height screen; not re-opened'};continue
  need(len(row['boundingKilometreTiles'])==1,'unexpected two-tile original source at geometry opportunity')
  full=ref.copy()
  full['pitch']=dict(full['pitch'])
  for extra in ('detachedAlongGradient','trainingRelativeRidgeOnly'):del full['pitch'][extra]
  need(h==full and min(h['pitch']['heldSideCounts'])>=6 and h['pitch']['heldMedianP90M'][1]<=.32,
       'relative receipt changed earlier coefficients or outcomes')
  result[histId]=owner(hist,i,ids,P,bounds,ref,row)
  print('old-only no-Z',i,result[histId]['status'],result[histId].get('localCellBounds'))
 return {'scope':'separate local historical Tignish roof interiors only, no absolute coordinates, stock or model change',
  'Q718':BASE,'supportLock':PRELOCK,'evidenceDigests':PINS,'stockIndex':INDEX,'stockAtlas':ATLAS,'stockTile':TILE,
  'historicalEffectiveXYCRS':'EPSG:2961','allSignedOuterRingsExamined':len(ids),'rawHeightRead':False,'historicallyAcceptedRows':list(ACCEPT),
  'localCellSideM':GRID,'rows':result}

def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('historical',type=Path);p.add_argument('repository',type=Path);p.add_argument('out',type=Path)
 a=p.parse_args();data=evaluate(a.historical,a.repository)
 with a.out.open('x')as f:f.write(json.dumps(data,indent=2,allow_nan=False)+'\n')

if __name__=='__main__':main()
