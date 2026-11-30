"""Emit just the fixed illustrated lacquer-free masks, never an app or imagery."""
import sys, json, math
from pathlib import Path
from hashlib import sha256
import numpy as np
from osgeo import ogr

old, lanes, receipt, network, world = map(Path,sys.argv[1:6])
H=lambda b:sha256(b).hexdigest()
def issue(p,h):
    b=p.read_bytes()
    assert H(b)==h,(p,H(b),h)
    return b
def load(p,h):
    return json.loads(issue(p,h))
def poly(a, strict=True):
    r=ogr.Geometry(ogr.wkbLinearRing)
    for x,z in [*a,a[0]]:r.AddPoint_2D(float(x),float(z))
    g=ogr.Geometry(ogr.wkbPolygon);g.AddGeometry(r)
    if strict:assert g.IsValid()
    return g
def line(a):
    g=ogr.Geometry(ogr.wkbLineString)
    for x,z in a:g.AddPoint_2D(float(x),float(z))
    return g
def interval(lo,hi,v):
    f=max(0.,min(1.,(v-lo)/(hi-lo)));return f*f*(3-2*f)
def isle(x,z,seed):
    def knot(a,b):
        # Non-cryptographic deterministic original artist noise, not pixels.
        u=((a*0x85ebca6b)^(b*0x9e3779b1)^seed)&0xffffffff
        u=((u^(u>>16))*0x7feb352d)&0xffffffff
        u=((u^(u>>15))*0x846ca68b)&0xffffffff
        return (u^(u>>16))/4294967295.
    i,j=math.floor(x),math.floor(z);a,b=interval(0,1,x-i),interval(0,1,z-j)
    return (1-b)*((1-a)*knot(i,j)+a*knot(i+1,j))+b*((1-a)*knot(i,j+1)+a*knot(i+1,j+1))
def fbuf(p,h,k,c):
    return np.frombuffer(issue(p,h),k).reshape(-1,c)
p=json.loads(Path('PRELOCK.json').read_bytes())
aeb=load(old/'ROWS.json','3f7caeb166ef84fbc8ab6006c852b00af7db6250f4a9d571e3f5190cdb29b083')
aP=fbuf(old/'old.position','c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf','<f4',3)
v3=load(receipt,'584d5711e992ab324271f04ab102b1b7e4a2fae47cb2396aa078773b61bf3cca')
assert v3['raster']=='1200x760' and v3['complete'] and v3['realClicks']==[{'id':'kensington-preview-begin','trust':True}]
aer=v3['actualPair']; assert aer['view']==3 and aer['ground']=='ready'
n=load(network,'71fbeddc6ada3a2d0cc0ca3627081b14a8c48f1069393b9218dd1cd98f4af485')
assert any(x['tile']==p['atlas'] and x['sha256']==aeb['wire'] for x in n['used'])
cover_meta=load(world/'cover.json','4834b7598fe4c34fc9a1ac1f3a13229d4fe483a19361b2e90250adbf874c68ab')
import gzip
cover=np.frombuffer(gzip.decompress(issue(world/'cover.bin.gz',cover_meta['compressedSha256'])),np.uint8).reshape(cover_meta['height'],cover_meta['width'],2)
gPins={
'P':'bad335ec0dbf24b60b78439d60bf3ee278ffbc46946012942436699009e0c98b',
'UV':'ad45a06b38450170b20b3d76b1b5e60ed3c162a579f0b3361fe6013e3b66185a',
'E':'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa'}
ground0=fbuf(lanes/'ground-position.bin',gPins['P'],'<f4',3)
gUV=fbuf(lanes/'ground-uv.bin',gPins['UV'],'<f4',2)
E=fbuf(lanes/'ground-index.bin',gPins['E'],'<u2',3)
t=np.array([-33511.66958390932,0,6568.609494547921])
ta=np.array(aeb['aebCPUAnchor'])
P=ground0+t
P32=np.float32(ground0+np.float32(t)).astype('d')
assert len(E)==25088 and gUV.shape==(12769,2) and aP.shape==(28686,3)
slot=p['clampedSupport'];w,h=slot['size'];mn=np.array(slot['originXZ']);extent=np.array(slot['extent'])
delta=extent/[w,h];pad=slot['wholeFootprintReserveM'];bound=poly([mn,mn+[extent[0],0],mn+extent,mn+[0,extent[1]]])
kset=sorted({z for x in slot['allowedReceiverFaces'].values()for z in x})
tri={};fpoly={};cgeo={}
for j in kset:
    tri[j]=P[E[j]]
    fpoly[j]=poly(tri[j][:,[0,2]].tolist())
    r=tri[j]
    A=np.column_stack([r[:,0],r[:,2],np.ones(3)])
    cgeo[j]=np.linalg.solve(A,np.column_stack([r[:,1],gUV[E[j]]]))
# Only geometry read from signed facades. Art has no current-site role.
rings={};aOwned={};aOwnedF32={};maxFromMappedRing=0.
for id in (85,132):
    row=aeb['rows'][id];s,e=row['range'];cnt=len(row['rawPlan']);local=aP[np.arange(s,s+6*cnt,6)].astype('d')
    assert row['id']==id and row['flags']['facade']==0 and 6*cnt<e-s
    assert not (row['home'] or row['farm'] or row['observed'] or row['namedStation'])
    g=local+ta;rings[id]=g
    maxFromMappedRing=max(maxFromMappedRing,float(np.linalg.norm(g[:,[0,2]]-np.array(row['rawPlan']),axis=1).max()))
    aOwned[id]=poly(g[:,[0,2]].tolist())
    aOwnedF32[id]=poly(np.float32(np.float32(local)+np.float32(ta))[:,[0,2]].tolist())
assert maxFromMappedRing<.001

stockOther=[];roadOther=[]
for item in n['buildingPolygons']:
    id=int(item['row'])
    if item['tile']==p['atlas'] and id in rings:continue
    for exterior in item['p']:
        g=poly(exterior,False)
        if not g.IsValid():g=g.ConvexHull() # conservative protected source plan
        assert g.IsValid()
        if bound.Distance(g)<60.:stockOther.append((item['tile']+'/'+str(id),g))
for item in n['roadTriangles']:
    g=poly(item['p'],False)
    if g.GetArea()>1.e-10 and bound.Distance(g)<60.:roadOther.append((item['tile']+'/'+str(item['tri']),g))
# This is a separate published ODbL pedestrian line, not a lot driveway,
# proxy paving width, legal access or surveyed edge.
walk=line(n['positions'])
guardwalk=walk.Buffer(1.05,24)
selection=[]
for face in p['fixedContacts']:
    id=face['lot'];i=face['edge'];ring=rings[id];nxt=(i+1)%len(ring)
    a,b=ring[i],ring[nxt];ab=b-a;L=float(np.hypot(ab[0],ab[2]))
    U=ab[[0,2]]/L;N=U[[1,0]]*[1,-1]
    center=np.mean(ring[:,[0,2]],axis=0)
    assert np.dot(center-a[[0,2]],N)<0 # these three exact outward walls
    j=aeb['rows'][id]['range'][0]+i*6
    wall=(aP[j:j+6].astype('d')+ta)
    eave=float(wall[:,1].max())
    assert 5<eave-max(a[1],b[1])<12
    selection.append((face,a,b,U,N,L,eave))
def xyzinfo(xz, id):
    for j in slot['allowedReceiverFaces'][str(id)]:
        if fpoly[j].Contains(line([xz,xz+np.array([1e-10,0.])])):
            return np.array([*xz,1.])@cgeo[j]
    return None
def shape(xz,id):
    mat,oc=0.,0.
    for row,a,b,U,N,L,head in selection:
        if row['lot']!=id:continue
        rel=xz-a[[0,2]];s=float(rel@U);d=float(rel@N)
        if s<0 or s>L or d<=0 or d>2.5:continue
        widths=row['widthM'];stops=row['stops'];t=s/L
        k=max(0,min(len(stops)-2,int(np.searchsorted(stops,t,'right')-1)))
        width=widths[k]*(1-interval(stops[k],stops[k+1],t))+widths[k+1]*interval(stops[k],stops[k+1],t)
        tail=row['closedEndFadeM']
        end=interval(0.,tail,s)*(1.-interval(L-tail,L,s))
        if id==85 and row['edge']==2:end=interval(0.,tail,s)
        if id==85 and row['edge']==3:end=1.-interval(L-tail,L,s)
        if d>=width:continue
        fog=interval(.18,.44,d)*(1-interval(width-.49,width,d))*end
        q=(xz-mn)
        broad=isle(q[0]*.71,q[1]*.71,id*21701)
        # Completely nonsemantic mottling at 0.9–2m scale, no tiled stripes.
        mat=max(mat,fog*((.72+.28*broad) if id==85 else (.61+.39*broad)))
        if d<1.18 and end>0.:
            info=xyzinfo(xz,id);assert info is not None
            height=max(.0,head-info[0])
            # A bounded small ambient recess: height modulates a long-wall
            # hemi-factor; station/end falloff prevents an infinite wall.
            # Not a cast sun shadow, no other simulated light removed.
            view=1.-(d/math.hypot(d,height) if height else 1.)
            oc=max(oc,fog*view*(1.-interval(.40,1.18,d)))
    if id==85:
        corner=rings[85][3][[0,2]]
        vec=xz-corner;r=float(np.linalg.norm(vec))
        if r<p['corner85RoundedMetres'] and all(vec@wall[4]>0. for wall in selection[:2]):
            f=interval(.18,.43,r)*(1.-interval(.64,p['corner85RoundedMetres'],r))
            mat=max(mat,.75*f);oc=max(oc,.63*f)
    return mat,oc

chart=np.zeros((h,w,4),dtype=np.uint8)
cells={85:[],132:[]};matCells={85:[],132:[]};coatSeen={85:0,132:0}
for j in range(h):
    for i in range(w):
        xz=mn+delta*[i+.5,j+.5]
        candidates=[id for id in rings if aOwned[id].Distance(line([xz,xz+np.array([1e-10,0.])]))<2.45]
        if not candidates:continue
        for id in candidates:
            r,o=shape(xz,id)
            K=int(math.floor(255*r+.5));B=int(math.floor(255*o+.5))
            if max(K,B)==0:continue
            lo=xz-delta;hi=xz+delta
            ex=poly([lo,lo+[2*delta[0],0],hi,lo+[0,2*delta[1]]])
            assert ex.Within(bound)
            # Complete bilinear footprint, not just texel center. No blur,
            # derivative trick or mip can write beyond this closed union.
            if any(ex.Distance(g)<pad for g in aOwned.values()):
                coatSeen[id]+=1;continue
            assert min([ex.Distance(g)for _,g in stockOther]+[1e8])>.5
            assert min([ex.Distance(g)for _,g in roadOther]+[1e8])>.5
            assert ex.Distance(guardwalk)>1.
            u=(xz-mn)
            grain=.63*isle(u[0]*2.36,u[1]*2.36,id*44623)+.37*isle(u[0]*.581,u[1]*.581,id*90731)
            assert not chart[j,i,:3].any()
            chart[j,i]=[K if id==85 else 0,K if id==132 else 0,B,int(math.floor(grain*255+.5))]
            cells[id].append(ex)
            if K:matCells[id].append(ex)

def unite(rows):
    out=ogr.Geometry(ogr.wkbMultiPolygon)
    for g in rows:out.AddGeometry(g)
    d=out.UnionCascaded();assert d.IsValid()
    return d
summary=[]
for id,ls in cells.items():
    support=unite(ls);art=unite(matCells[id]);outside=[]
    fac=[j for j in kset if fpoly[j].Intersection(support).GetArea()>1.e-8]
    assert set(fac)<=set(slot['allowedReceiverFaces'][str(id)])
    # Deliberately verify plane coverage under both legacy CPU and centered
    # Float32 native model conversion, not just the broad tile AABB.
    for pos in (P,P32):
        g=[poly(pos[E[j]][:,[0,2]].tolist()) for j in fac]
        assert abs(sum(k.Intersection(support).GetArea() for k in g)-support.GetArea())<1.e-6
    touched=[]
    for j in fac:
        px=[];q=fpoly[j].Intersection(support)
        for ij in range(q.GetGeometryCount()):
            g=q.GetGeometryRef(ij)
            if g is None:continue
            if g.GetGeometryName()=='LINEARRING':
                xy=np.array([g.GetPoint(k)[:2] for k in range(g.GetPointCount())]);px.extend(xy)
            else:
                for jj in range(g.GetGeometryCount()):
                    gg=g.GetGeometryRef(jj)
                    if gg and gg.GetGeometryName()=='LINEARRING':
                        xy=np.array([gg.GetPoint(k)[:2] for k in range(gg.GetPointCount())]);px.extend(xy)
        points=np.array(px)
        # Extrema bound with the original mesh vuv, then include every
        # (two-by-two) GL LINEAR sample's integer contributor indices.
        xyz=np.column_stack([points,np.ones(len(points))])@cgeo[j]
        uv=xyz[:,1:]*[cover_meta['width'],cover_meta['height']]-.5
        lo=np.floor(uv.min(0)).astype(int);hi=np.floor(uv.max(0)).astype(int)+1
        src=cover[lo[1]:hi[1]+1,lo[0]:hi[0]+1]
        assert src.size and np.all(src[:,:,1]==p['paint']['sourceCoastCode'])
        touched.append(dict(facet=j,totalAreaM2=q.GetArea(),sourceIndices=[lo.tolist(),hi.tolist()],coverR=sorted(map(int,np.unique(src[:,:,0]))),coverGSigned=255))
    ex=support.GetEnvelope()
    fp=min(support.Distance(g) for g in aOwnedF32.values());assert fp>.020
    tr=[]
    for row,a,b,U,N,L,head in selection:
        if row['lot']!=id:continue
        # Exact continuous toe delta along each actual floor-plane interval.
        wline=line([a[[0,2]],b[[0,2]]])
        for j in slot['allowedReceiverFaces'][str(id)]:
            l=wline.Intersection(fpoly[j])
            if l.Length()<=1e-9:continue
            assert l.GetGeometryName()=='LINESTRING'
            coords=np.array([l.GetPoint(k)[:2]for k in [0,l.GetPointCount()-1]])
            f=(coords-a[[0,2]])@U/L
            yy=np.column_stack([coords,np.ones(len(coords))])@cgeo[j][:,0]
            tr.append(dict(edge=row['edge'],groundFacet=j,fraction=f.tolist(),floorAboveOldToeM=(yy-((1-f)*a[1]+f*b[1])).tolist()))
        assert abs(sum(abs(t['fraction'][1]-t['fraction'][0]) for t in tr if t['edge']==row['edge'])-1.)<1e-9
    summary.append(dict(lot=id,materialSupportM2=art.GetArea(),closedSupportM2=support.GetArea(),centres=len(ls),forbiddenNearBodyCellsRejected=coatSeen[id],
      supportBoundsXZ=[ex[0],ex[2],ex[1],ex[3]],footprintDistanceM=support.Distance(aOwned[id]),
      alternativeSeparateFloat32BodyClearanceM=fp,
      otherBuildingDistanceM=min((support.Distance(g),i)for i,g in stockOther),
      stockRoadDistanceM=min((support.Distance(g),i)for i,g in roadOther),mappedBroadwayCentrelineDistanceM=support.Distance(walk),shippedFloorChecks=touched,continuousToe=tr))

image=chart.tobytes()
out={
 'scope':p['scope'],'prelockSHA256':H(Path('PRELOCK.json').read_bytes()),'inputSHA256':{'V3':H(receipt.read_bytes()),'mapped':H(network.read_bytes()),
   'AEBwire':aeb['wire'],'AEBP':H((old/'old.position').read_bytes()),'coverPacked':cover_meta['compressedSha256']},
 'ground':{'id':'10-12','seams':112,'positionWords':len(P)*3,'indexWords':len(E)*3,'matrixTranslation':t.tolist(),'hashes':gPins},
 'chart':{'bytes':len(image),'shape':list(chart.shape),'type':'RGBA8/RGBAFormat + linear; no mip; texture Y increases with world Z','sha256':H(image),
          'maximumWords':chart.max((0,1)).tolist(),'maskOrder':['85 aggregate','132 planting color','wall ambient recess','variation']},
 'roles':summary,'v3Camera':{k:aer[k]for k in ('d','time','view','position','projection','inverse')},
 'native':False,'materialLive':False,'realPrivateAccess':False}
if len(sys.argv)>6 and sys.argv[6]=='--emit':
    Path('LOT-GROUND.rgba').write_bytes(image)
print(json.dumps(out,indent=2))
