"""Independent stock identity/projection; no point elevations or renderer."""
import gzip,hashlib,json,math,sys
from pathlib import Path
from collections import Counter
import numpy as np
from osgeo import ogr
from scipy.ndimage import label
from PIL import Image

ogr.UseExceptions()
W,H=1080,700
FACES=(100,93,112)
LOCKED_INDEX="fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0"
LOCKED_PACK="538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557"
LOCKED_Q="11560f74d476f94fecac4bb98299bd989ce89b0ed48d9d5f1a50a84ea4b0c571"
LOCKED_P="0174c33071d0d0199fe73faf5c79826e2586945585d0f2c57a2ea854f3b637ec"
LOCKED_MAP="b7cefb566f8b62fac55c8849d445e95ecabda221c2f7bd0d1389a98d0676d8e6"
LOCKED_CONTEXT="b2630091c3952417529f9754c61075b35076a7091958e5a3f0639429303e8871"
# Approximate centre of inked outlines of six independent nearby labeled
# chart shapes (not their pin tip), from official page 1 at 108 DPI.
# The two candidate subjects are not among the registration anchors.
MAP_CONTROLS={163:(719,305),112:(757,291),108:(791,330),
              160:(784,373),188:(798,415),80:(866,322)}
MAP_QUERIES={100:("SDU Main Building",5,[715,360],[696,327,734,387]),
              93:("Atlantic Veterinary College",27,[843,229],[751,166,943,269])}
# Deliberately loose observed aircraft envelope, common to both actual
# old unmarked images. It is not shown/used in official optical scoring.
AIR_XYXY=(340,346,748,464)

def h(x): return hashlib.sha256(x).hexdigest()
def j(p): return json.loads(p.read_bytes())
RAD=math.pi/180
a,e2=6378137,6.69437999014e-3
ph=46.5*RAD;t=1-e2*math.sin(ph)**2
MET=np.array([a*RAD*math.cos(ph)/math.sqrt(t),-a*(1-e2)*RAD/t**1.5])
LL0=np.array([-63.2,46.5])
def projection(ll):return (np.array(ll)-LL0)*MET

def polygon(xz):
 L=ogr.Geometry(ogr.wkbLinearRing)
 for x,z in xz:L.AddPoint_2D(float(x),float(z))
 L.CloseRings()
 G=ogr.Geometry(ogr.wkbPolygon);G.AddGeometry(L)
 return G

def xycent(g):return np.asarray(g.Centroid().GetPoint()[:2],float)

def stock_ink_map(ftrs,out):
 source=[polygon(projection(r["footprint"])) if len(r["footprint"])>=3 else None for r in ftrs]
 centres={i:xycent(source[i]) for i in (*MAP_CONTROLS,*MAP_QUERIES)}
 ox=centres[112]
 def solve(anchors):
  A=[];B=[]
  for i in anchors:
   x,z=centres[i]-ox
   A.extend([[x,z,1,0],[z,-x,0,1]]);B.extend(MAP_CONTROLS[i])
  a,b,c,d=np.linalg.lstsq(A,B,rcond=None)[0]
  return np.array([[a,b],[-b,a]]),np.array([c,d])
 M,t=solve(MAP_CONTROLS)
 pred=lambda x:(x-ox)@M.T+t
 qs={
  "scope":"Independent approximate map shape/label assignment, no surveyed outlines or image re-use.",
  "raster":"108 dpi, 1188x918, page 1; PDF stays excluded from delivery.",
  "anchorXYM":ox.tolist(),
  "approximatePxMatrix":M.tolist(),"chartTranslation":t.tolist(),
  "landmarkControls":{str(i):{"registered":target,"predicted":pred(centres[i]).tolist(),
      "residualPx":float(np.linalg.norm(pred(centres[i])-target))} for i,target in MAP_CONTROLS.items()},
  "namedSubjects":{}
 }
 for i,(name,no,loc,atlas_box) in MAP_QUERIES.items():
  pp=projection(ftrs[i]["footprint"]);g=source[i]
  p=pred(pp);center=pred(centres[i]);signed=centres[i]/MET+LL0;avg=pp.mean(0)/MET+LL0
  variants=[]
  # Exclude one nearby reference at a time to document label separation.
  for omitted in MAP_CONTROLS:
   mm,tt=solve([i for i in MAP_CONTROLS if i!=omitted])
   variants.append((centres[i]-ox)@mm.T+tt)
  alt=[]
  for k,g1 in enumerate(source):
   if g1 is None or g1.IsEmpty() or k in (i,):continue
   if not g1.IsValid(): continue
   o=0. if not g.Intersects(g1) else g.Intersection(g1).GetArea()
   if o>1e-5:alt.append([k,o])
  assert not alt
  qs["namedSubjects"][str(i)]={"mapBuildingNumber":no,"name":name,"sourceFootprintVertices":len(pp),
    "latticeSceneFootprintM2":g.GetArea(),"signedCentroidLonLat":signed.tolist(),
    "signedVertexAverageLonLat":avg.tolist(),"sourceFootprintWGS84":ftrs[i]["footprint"],
    "approximateChartBounds":[*p.min(0).tolist(),*p.max(0).tolist()],
    "approximateNamedChartBounds":atlas_box,"approximateChartTargetCenter":loc,
    "predictedChartCenter":center.tolist(),"leaveOneReferenceOutChartCentreRange":
    [np.min(variants,0).tolist(),np.max(variants,0).tolist()],"positiveSameTileFootprintOverlap":alt}
 out["mapRegistration"]=qs

def mat(a):return np.asarray(a,dtype=np.float64).reshape(4,4,order="F")
def clipped(x):
 # W>near plane. Remaining 2D viewport clipping is handled by pixel bboxes.
 v=[]
 for a,b in zip(x,np.roll(x,-1,axis=0)):
  av,bv=a[3]-.08,b[3]-.08
  if av>=0:v.append(a)
  if (av>=0)!=(bv>=0):v.append((b*av-a*bv)/(av-bv))
 return (np.asarray([v[0],v[i],v[i+1]]) for i in range(1,len(v)-1))

def recast(rows,context,res):
 for key,frame in context.items():
  P,V=mat(frame["P"]),mat(frame["V"])
  depth=np.zeros((H,W)); face=np.full((H,W),-9,np.int32); ids=np.full((H,W),-1,np.int32)
  def submit(p,oid,index):
   s=(p[:,:2]/p[:,3,None]+1)*[W*.5,H*.5]
   s[:,1]=H-s[:,1];w=1/p[:,3]
   L,T=np.maximum(np.ceil(s.min(0)-.5),0).astype(int)
   R,B=np.minimum(np.floor(s.max(0)-.5)+1,[W,H]).astype(int)
   if R<=L or B<=T:return
   x,y=np.meshgrid(np.arange(L,R,dtype=float)+.5,np.arange(T,B,dtype=float)+.5)
   a,b,c=s
   r=(x-a[0])*(b[1]-a[1])-(y-a[1])*(b[0]-a[0])
   # Explicit edge coefficients, reciprocal camera-plane depth affine.
   d=np.linalg.det(np.stack((b-a,c-a),axis=0))
   if abs(d)<1e-12:return
   C=-r/d
   B1=((c[1]-a[1])*(x-a[0])-(c[0]-a[0])*(y-a[1]))/d
   A=1-C-B1
   z=A*w[0]+B1*w[1]+C*w[2]
   reg=depth[T:B,L:R]; a1=ids[T:B,L:R];a2=face[T:B,L:R]
   u=(A>=0)&(B1>=0)&(C>=0)&(z>reg)
   reg[u]=z[u];a1[u]=oid;a2[u]=index
  for r,(oid,ps,rs) in enumerate(rows):
   v=np.empty((*ps.shape[:2],4),dtype=np.float64)
   v[:,:,:3]=ps
   v[:,:,3]=1
   clip0=(v@V.T)@P.T
   keep=np.any(clip0[:,:,3]>=.08,axis=1)
   for i in np.flatnonzero(keep):
    c=clip0[i]
    if np.all(c[:,3]>=.08):submit(c,r,rs[i])
    else:
     for x in clipped(c):submit(x,r,rs[i])
  if res is None:continue
  rc={}
  ey=np.linalg.inv(V)[:3,3]
  clipNeg=np.zeros((H,W),np.bool_)
  x0,y0,x1,y1=AIR_XYXY;clipNeg[y0:y1,x0:x1]=1
  for rect in frame["hud"]:
   x0,y0,x1,y1=rect["rect"]
   X0,Y0=np.floor([x0,y0]).astype(int);X1,Y1=np.ceil([x1,y1]).astype(int)
   clipNeg[max(0,Y0):min(H,Y1),max(0,X0):min(W,X1)]=1
  def stats(h):
   Y,X=np.nonzero(h);labs,n=label(h,np.ones((3,3),bool))
   return {"count":int(h.sum()),"largest8":int(np.bincount(labs.ravel())[1:].max()) if n else 0,
            "boxXYXY":[int(X.min()),int(Y.min()),int(X.max()+1),int(Y.max()+1)] if n else None}
  for i,(oid,ps,rs) in enumerate(rows):
   if oid not in ("q1200031/100","q1200031/93","q1200031/112"):continue
   take=ids==i
   roof=take&(face==1);wall=take&(face==0)
   rc[oid]={"cpuFrontmostBuildingCenters":{"wall":stats(wall),"roof":stats(roof)},
            "outsideLooseAirAndNamedHudButUnboundOtherPeers":{"wall":stats(wall&~clipNeg),"roof":stats(roof&~clipNeg)}}
  res[key]={"travelM":frame["d"],"clock":frame["time"],"eyeWorld":ey.tolist(),
             "oldPNG":frame["sha256"],"roles":rc}

def main():
 repo,group,parity,pdf,ctx,out=map(Path,sys.argv[1:7])
 source=repo/"public/world/buildings"
 idx=source/"index.json";pack=source/"tiles.pack"
 assert h(idx.read_bytes())==LOCKED_INDEX and h(pack.read_bytes())==LOCKED_PACK
 atlas=j(idx);r=next(x for x in atlas["tiles"] if x["id"]=="q1200031")
 raw=pack.read_bytes()[r["offset"]:r["offset"]+r["bytes"]]
 assert h(raw)==r["sha256"]==LOCKED_Q
 ftrs=json.loads(gzip.decompress(raw))["features"]
 E=j(group);S=j(parity)
 P=np.asarray(S["fullTilePositions"],dtype="<f4").reshape(-1,3)
 assert h(P.tobytes())==LOCKED_P and P.shape==(24762,3)
 assert E["stock"]["q1200031"]["attrs"]==S["actualStockHashes"]
 C=j(ctx/"receipt.json"); assert h((ctx/"receipt.json").read_bytes())==LOCKED_CONTEXT and not C["errors"] and list(C["cuts"])==["334","382"]
 assert h(pdf.read_bytes())==LOCKED_MAP
 for f in C["cuts"].values():
  img=ctx/f["asset"]
  assert h(img.read_bytes())==f["sha256"] and Image.open(img).size==(W,H)
 Q={"scope":"Private/read-only identity check; source and CPU centre projection, not hardware visibility, field survey, candidate, route or fine point elevations.",
    "pins":{"index":LOCKED_INDEX,"atlas":LOCKED_PACK,"qWire":LOCKED_Q,"qPosition":LOCKED_P,
            "october2026Map":LOCKED_MAP,"context":LOCKED_CONTEXT,
            "stockGeometryGrouping":h(group.read_bytes()),"independentFullTilePositions":h(parity.read_bytes())},
    "subjectStockRows":{},"projectionIntoActualUnmarkedViews":{}}
 rows=[]
 for o in E["rows"]:
  k=o["tile"];r=o["row"]
  ps=np.asarray([t["p"] for t in o["triangles"]])
  rr=np.asarray([t["role"] for t in o["triangles"]],np.int16)
  oid=k+"/"+str(r)
  if k=="q1200031":
   assert ftrs[r]["footprint"]==o["footprint"]
   M=np.array(S["meshWorldOrigin"])
   if r in FACES:
    assert np.all(np.isin(rr,[0,1]))
    i,jj=o["first"],o["stop"]
    should=P[i:jj].reshape(ps.shape)
    assert np.array_equal(np.float32(ps-M),should)
    assert np.all(np.ptp(ps[rr==1,:,1],axis=1)==0)
    Q["subjectStockRows"][oid]={"exactVertexSpan":[i,jj],"oldTriangles":{"all":int(len(rr)),
     "walls":int(np.count_nonzero(rr==0)),"cap":int(np.count_nonzero(rr==1))},
     "oldGeneratedWorldYMinMax":[float(ps[:,:,1].min()),float(ps[:,:,1].max())],
     "oldFlatCapWorldY":float(np.max(ps[rr==1,:,1])),"rawStockFieldsMinMax":
     [ftrs[r].get("minHeight"),ftrs[r]["height"]],"storedRoofToneOverride":o["roofTone"]}
  rows.append((oid,ps,rr))
 stock_ink_map(ftrs,Q)
 recast(rows,C["cuts"],Q["projectionIntoActualUnmarkedViews"])
 with out.open("x") as fp:json.dump(Q,fp,indent=2);fp.write("\n")
 print(json.dumps({k:v for k,v in Q.items() if k!="mapRegistration"},indent=2))

if __name__=="__main__":main()
