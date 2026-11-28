"""Verify immutable acquired stock body, retained leaf/support and triangle fit from the packets."""
import argparse,base64,hashlib,json,math
from pathlib import Path
import numpy as np
parser=argparse.ArgumentParser()
parser.add_argument('review',type=Path)
a=parser.parse_args();q=a.review
sha=lambda s:hashlib.sha256(s).hexdigest()
old,new=(json.loads((q/(f+'.packet')).read_bytes())for f in ('old','new'))
assert old['rev']==new['rev']=='187'and old['views']==new['views']
assert old['packed']['floor']==new['packed']['floor']
register={k:f for k,f in zip(['position','normal','uv','churchRole'],[3,3,2,1])}
def subject(p):
 k=p['packed']['subject'];d={}
 for field,c in register.items():
  wire=base64.b64decode(k['attrs'][field],validate=True);assert sha(wire)==k['sha256'][field]
  d[field]=np.frombuffer(wire,'<f4').reshape(-1,c)
 assert all(len(v)==k['count'] for v in d.values())
 return d,k['count']
s,n=subject(old);t,m=subject(new);valid=np.ones(n,bool)
for d,e in old['changedIntervals']:
 assert d%3==e%3==0 and valid[d:e].all()
 valid[d:e]=False
start,end=new['changedIntervals'][0];assert (start,end)==(15072,m)and start==sum(valid)
for k in s:assert s[k][valid].tobytes()==t[k][:start].tobytes()
wc=(start,(m-start),n,m)
P=t['position'].astype(float).reshape(-1,3,3);N=t['normal'].astype(float).reshape(-1,3,3)
role=t['churchRole'].reshape(-1,3);cap_y=np.float32(11.23)
cap=((P[:,:,1]==cap_y).all(1)&(N[:,:,1]>.99999).all(1)&(role==7).all(1))
cap_ids=np.where(cap)[0];assert len(cap_ids)==8 and max(cap_ids)<start/3
cap_center=np.unique(P[cap][:,[0],:].reshape(-1,3),axis=0)
cap_xy=np.unique(P[cap][:,:,[0,2]].reshape(-1,2),axis=0)
def order(a):
 c=a.mean(0);return a[np.argsort(np.arctan2(a[:,1]-c[1],a[:,0]-c[0]))]
ctr=np.median(cap_xy,axis=0);rad=np.linalg.norm(cap_xy-ctr,axis=1)
G=order(cap_xy[rad>.01]);assert len(G)==8
# First locally appended solid is the closed 8-sided forged socket. Decode the
# actual ring cross-section through the retained cap plane from triangle edges.
S=P[start//3:start//3+new['sections']['forged socket']];assert len(S)==80
def sec(mesh,y):
 out=[]
 for tri in mesh:
  for A,B in zip(tri,np.roll(tri,-1,axis=0)):
   if A[1]==y:out.append(A[[0,2]])
   if (A[1]<y<B[1])or (B[1]<y<A[1]):
    C=A+(B-A)*(y-A[1])/(B[1]-A[1]);out.append(C[[0,2]])
 return np.unique(np.round(out,10),axis=0)
def turn(a,b,p):return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
def area(poly):return abs(sum(turn(poly[0],poly[i],poly[i+1])for i in range(1,len(poly)-1)))*.5
def clip(poly,against):
 for u,v in zip(against,np.roll(against,-1,axis=0)):
  p=poly[-1];a=turn(u,v,p);o=[]
  for x in poly:
   b=turn(u,v,x)
   if (a<0)!=(b<0):o.append(p+(x-p)*a/(a-b))
   if b>=0:o.append(x)
   p,a=x,b
  poly=o
  if not poly:break
 return poly
H=order(sec(S,cap_y));assert len(H)==16
# Source cap is convex; the fine socket level has side-triangle breakpoints.
# Preserve all sections rather than rounding them to a hull.
inter=clip(list(H),G);Ag=area(G);Ah=area(H);Ai=area(inter)
assert Ai>.8*Ag and Ai>.8*Ah
idepth=float(cap_y-S[:,:,1].min());assert .02<idepth<.03
# The broad retained footprint, mast tip and roof do not move. Do not confuse
# removed former closure named "thistle socket closure" with the retained cap.
orig_removed=s['position'][~valid]
q0=(float(orig_removed[:,1].min()),float(orig_removed[:,1].max()))
script=Path(__file__).read_bytes()
print(json.dumps({'classification':'Geometry custody and ordinary cap intersection only; no stress model or surveyed support.',
 'checkSHA256':sha(script),'geometryHashes':{k:f['packed']['subject']['sha256']for k,f in [('old',old),('new',new)]},
 'immutableBodyVertices':int(start),'immutableFloor':True,'oldOnlyVertices':int(n-start),'newOnlyVertices':int(m-start),'dirtyBodyAttributes':0,
 'capSourceTriangles':cap_ids.tolist(),'retainedCapY':float(cap_y),'oldFinialPoolHeights':q0,'newSocketEmbedDepthM':idepth,
 'capPlaneOverlapAreaM2':Ai,'capPlaneOriginalAreaM2':Ag,'newSocketPlaneCrossSectionM2':Ah,
 'belongsToStudioOnly':True,'drawGeometryBytesBoth':[(n,sum(v.nbytes for v in s.values())),(m,sum(v.nbytes for v in t.values()))],
 'scope':'New appended local metal is nearly all studio-only budgets. Cap triangulation is retained; the separately replaced old flower underside has an unfortunate internal name that does not mean the cap was modified.'},indent=2))
