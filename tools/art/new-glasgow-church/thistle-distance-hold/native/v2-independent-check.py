"""Quantized-dyadic topology and independently replayed support witnesses for detached V2."""
from itertools import combinations
from collections import Counter
from fractions import Fraction
from hashlib import sha256
from pathlib import Path
import base64, json, math, sys
import numpy as np
V,X,N=map(Path,sys.argv[1:])
sha=lambda q:sha256(q).hexdigest()
read=lambda q:json.loads(q.read_bytes())
src=V/'src/flight-silhouette.generated.json'
old,low=map(read,(N/'high.json',X/'v2-native-src.packet'))
v,meta=read(src),read(V/'GEOMETRY.json')
assert sha(src.read_bytes())=='877e54804b3d5701e1e3d81e0d12ccdb6789a459ece528c593b4fe48edbf9753'
assert sha((V/'GEOMETRY.json').read_bytes())=='8a8fdfc50a0cc5baf79cf844fa8e83e87549b7a59f97dbb70ad00c31c5ae6d2a'
assert (X/'v2-reemitted.json').read_bytes()==src.read_bytes()
assert old['rev']==low['rev']=='187' and old['views']==low['views'] and old['shading']==low['shading'] and old['markers']==low['markers']
assert old['viewPrelockSha']==low['viewPrelockSha']
assert old['packed']['floor']==low['packed']['floor'] and old['retained']==low['retained']==15072
assert old['ornamentTriangles']==12080 and low['ornamentTriangles']==716 and low['packed']['subject']['count']==17220
names={'position':3,'normal':3,'uv':2,'churchRole':1}
full={}
for k,d in names.items():
 a,b=[base64.b64decode(z['packed']['subject']['attrs'][k],validate=True) for z in (old,low)]
 assert sha(a)==old['packed']['subject']['sha256'][k]
 assert sha(b)==low['packed']['subject']['sha256'][k]==meta['outputHashes'][k]
 assert a[:15552*d*4]==b[:15552*d*4]
 p0,p1=[np.frombuffer(ar,'<f4').reshape(-1,d).astype(float)for ar in (a,b)]
 full[k]=(p0,p1)
oldP,P=full['position']
assert np.array_equal(np.array(v['exactBounds']).T,np.array([P[15072:].min(0),P[15072:].max(0)]))
assert np.array_equal(np.r_[P.min(0),P.max(0)],np.r_[oldP.min(0),oldP.max(0)])
assert np.all(P[15552:,1]>11.23)
assert np.all(full['churchRole'][1][15552:]==7)
# These are all exactly dyadic F32. Scale to integers once; products below use Python integers.
S=2**26
def dyads(a):
 assert np.array_equal(a.astype('<f4').astype(float),a)
 aa=np.round(a*S).astype(np.int64)
 assert np.array_equal(aa/S,a)
 return [tuple(map(int,x))for x in aa.reshape(-1,3)]
def sub(a,b):return tuple(v-w for v,w in zip(a,b))
def add(a,b):return tuple(v+w for v,w in zip(a,b))
def mul(a,k):return tuple(v*k for v in a)
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(v*w for v,w in zip(a,b))
def nrm(a):return cross(sub(a[1],a[0]),sub(a[2],a[0]))
def neg(a):return tuple(-v for v in a)
def eb(T):return tuple((min(z),max(z))for z in zip(*T))
def discard(x):return min(x)>0 or max(x)<0
def section(U,d,k):
 z=[u[k]for u,t in zip(U,d)if t==0]
 for i,j in ((0,1),(1,2),(2,0)):
  if d[i]*d[j]<0:z.append(Fraction(U[j][k]*d[i]-U[i][k]*d[j],d[i]-d[j]))
 return z
def cr2(a,b):return a[0]*b[1]-a[1]*b[0]
def inside_shared(coords, shared):
 if not shared:return not coords
 if len(shared)==1:return all(p==shared[0]for p in coords)
 if len(shared)>2:return False
 q,t=shared[0],sub(shared[1],shared[0])
 return all(cr2(t,sub(p,q))==0 and 0<=dot(t,sub(p,q))<=dot(t,t)for p in coords)
def extra_overlap(a,b,n,m):
    common=set(a)&set(b)
    u=[dot(m,sub(p,b[0]))for p in a];q=[dot(n,sub(p,a[0]))for p in b]
    if discard(u)or discard(q):return None
    line=cross(n,m)
    if line!=(0,0,0):
        axis=max(range(3),key=lambda k:abs(line[k]))
        x,y=section(a,u,axis),section(b,q,axis)
        if not x or not y:return None
        l,h=max(min(x),min(y)),min(max(x),max(y))
        if h<l:return None
        j=[p[axis]for p in common]
        return 'noncoplanar' if not j or l<min(j) or h>max(j) else None
    if any(u):return None
    drop=max(range(3),key=lambda k:abs(n[k]))
    pj=lambda p:tuple(v for k,v in enumerate(p)if k!=drop)
    a,b,B=list(map(pj,a)),list(map(pj,b)),list(map(pj,common))
    if cr2(sub(b[1],b[0]),sub(b[2],b[0]))<0:b.reverse()
    for i,j in zip(b,b[1:]+b[:1]):
        if not a:return None
        x=a[-1]; aa=cr2(sub(j,i),sub(x,i));z=[]
        for y in a:
            bb=cr2(sub(j,i),sub(y,i))
            if (aa<0)!=(bb<0):
                z.append(add(x,mul(sub(y,x),Fraction(aa,aa-bb))))
            if bb>=0:z.append(y)
            x,aa=y,bb
        a=z
    return 'coplanar' if a and not inside_shared(a,B)else None

def ray_parity(point,faces):
    o=tuple(Fraction.from_float(float(v))*S for v in point)
    for d in ((1,3,7),(7,5,2),(5,13,11),(13,2,17)):
        count=0
        for a,b,c in faces:
            n=nrm((a,b,c)); den=dot(n,d)
            if not den:continue
            tau=dot(n,sub(a,o))/den
            if tau<=0:continue
            q=add(o,mul(d,tau))
            vals=[dot(n,cross(sub(v,k),sub(q,k)))for k,v in ((a,b),(b,c),(c,a))]
            if min(vals)<0:continue
            if 0 in vals:break
            count+=1
        else:return count%2==1
    raise ValueError('independent test rays all met exact edge; do not infer')

def nearest_dist(point,T):
    a,b,c=np.moveaxis(T,1,0)
    u,v=b-a,c-a
    w=point-a
    d=np.einsum('ij,ij->i',u,v); f=np.einsum('ij,ij->i',u,u);g=np.einsum('ij,ij->i',v,v)
    j=np.einsum('ij,ij->i',u,w); k=np.einsum('ij,ij->i',v,w)
    den=f*g-d*d
    x,y=(g*j-d*k)/den,(f*k-d*j)/den
    ok=(x>=0)&(y>=0)&(x+y<=1)
    arr=[float(np.linalg.norm((point-(a+u*x[:,None]+v*y[:,None]))[ok],axis=1).min())] if ok.any()else []
    for r,z in ((a,b),(b,c),(c,a)):
        q=z-r
        u=lambda t:np.einsum('ij,ij->i',t,q)
        at=np.clip(u(point-r)/u(q),0,1)
        arr.append(float(np.linalg.norm(point-(r+q*at[:,None]),axis=1).min()))
    return min(arr)

# Dry exact checks for both proper overlap and valid adjacency, including shared vertex.
A=((0,0,0),(3,0,0),(0,3,0))
def tri(b):return extra_overlap(A,b,nrm(A),nrm(b))
assert tri(((0,0,0),(0,3,0),(-2,-1,0))) is None
assert tri(((0,0,0),(2,1,0),(2,-3,0)))=='coplanar'
assert tri(((0,0,0),(1,1,2),(1,1,-3)))=='noncoplanar'
assert tri(((0,0,0),(0,0,2),(-2,-3,0))) is None
parts=[]
offset=15072
rows=[('forged socket (literal original)',80),('chamfered shaft (literal original)',80)]+[(q['name'],len(q['indices'])//3) for q in v['parts']]
assert [z for _,z in rows]==[80,80,68,68,68,68,80,80,124]
fcts={}
for ind,(name,num) in enumerate(rows):
    K=P[offset:offset+3*num].reshape(-1,3,3)
    if ind>=2:
        q=v['parts'][ind-2]
        model=np.asarray(q['positions']).reshape(-1,3);elems=np.asarray(q['indices']).reshape(-1,3)
        assert np.array_equal(model[elems],K)
        lo,hi=q['sourceRelativeTriangles']
        allowed=set(map(tuple,oldP[15072+lo*3:15072+hi*3]))
        assert set(map(tuple,model))<=allowed
    F=dyads(K.reshape(-1,3));T=[tuple(F[i:i+3])for i in range(0,len(F),3)]
    assert len(set(frozenset(t)for t in T))==len(T)
    norm=[nrm(t)for t in T]; boxes=list(map(eb,T))
    assert all(x!=(0,0,0)for x in norm)
    e=Counter((z[j],z[(j+1)%3])for z in T for j in range(3))
    assert all(c==e[s,t]==e[t,s]==1 for (s,t),c in e.items())
    O=T[0][0];six=sum(dot(sub(p,O),cross(sub(q,O),sub(r,O)))for p,q,r in T)
    assert six>0
    errors=[]
    ct=0
    for i,j in combinations(range(len(T)),2):
        if any(r<s or u<v for (v,r),(s,u) in zip(boxes[i],boxes[j])):continue
        ct+=1
        kind=extra_overlap(T[i],T[j],norm[i],norm[j])
        if kind:errors.append((i,j,kind))
    normal=full['normal'][1][offset:offset+3*num].reshape(-1,3,3)
    out=np.asarray(norm,float);out/=np.linalg.norm(out,axis=1)[:,None]
    assert np.min(np.einsum('ij,ikj->ik',out,normal))>.999997
    parts.append({'name':name,'nativeTriangles':num,'typedExactSourcePositions':True,'strictlyPositiveDyadicVolume':six/(6*S**3),
                  'oneForwardOneReverseEdgePairs':len(e)//2,'exactPairsExaminedAfterBounds':ct,
                  'exactUnallowedFacetPairs':errors})
    fcts[name]=(T,K);offset+=3*num
assert offset==len(P)
if any(row['exactUnallowedFacetPairs'] for row in parts):
    print(json.dumps({'candidateSHA256':sha(src.read_bytes()),'parts':parts,'pass':False},indent=2))
    sys.exit(0)
joint=[]
for i,row in enumerate(meta['seatOverlapProof']):
    child=rows[i+1][0]
    parent=rows[0 if i==0 else 1][0]
    b=np.array(row['witness'],float)
    aA,aB=fcts[child],fcts[parent]
    assert ray_parity(b,aA[0]) and ray_parity(b,aB[0])
    r=min(nearest_dist(b,aA[1]),nearest_dist(b,aB[1]))
    assert r>1e-5 and abs(r-row['mutualSupportedBallRadiusLocalM'])<5e-12
    joint.append({'child':child,'supportedBy':parent,'interiorBallRadiusM':r})
assert len(joint)==8
print(json.dumps({'candidateSHA256':sha(src.read_bytes()),'compiledPacketSHA256':sha((X/'v2-native-src.packet').read_bytes()),
 'scope':'Independently re-emitted exact uploaded Float32. Same-shell unordered triangle intersection as exact dyadic plane sections or coplanar polygon half-plane clipping, forbids all except shared vertices/edges. Independent exact ray parity and plane/edge distance for published support witnesses. No native or sightline claim.',
 'wholeOldPrefixPNUVRoleExact':15552,'literalEightCapFaces':True,'exactWholeAndOrnamentBoundingBox':True,'typedWholeGeomHashes':meta['outputHashes'],
 'parts':parts,'interiorBalls':joint,'minimumInteriorBallRadiusM':min(r['interiorBallRadiusM'] for r in joint),'pass':True},indent=2))
