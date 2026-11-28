"""Check that the revised silhouette iteration retains accepted scroll/support and body bytes."""
from pathlib import Path
from hashlib import sha256
import argparse,json,base64
p=argparse.ArgumentParser()
p.add_argument('previous',type=Path)
p.add_argument('candidate',type=Path)
args=p.parse_args()
v2,v3=(json.loads(q.read_bytes())for q in (args.previous,args.candidate));h=lambda b:sha256(b).hexdigest()
assert h(args.previous.read_bytes())=='d56aedc15cf43627f9ddc8296a3ab8b40a00863a7daa873b4b317f8ac685a268'
assert v2['rev']==v3['rev']=='187'and v2['views']==v3['views']and v2['viewPrelockSha']==v3['viewPrelockSha']
assert v2['packed']['floor']==v3['packed']['floor']
a,b=[q['packed']['subject']for q in [v2,v3]]
assert v2['changedIntervals'][0][0]==v3['changedIntervals'][0][0]==15072
core_count=15072+5088*3
parts={}
for key,n in [('position',12),('normal',12),('uv',8),('churchRole',4)]:
 z0,z1=(base64.b64decode(q['attrs'][key],validate=True) for q in (a,b))
 for raw,subject in ((z0,a),(z1,b)):
  assert h(raw)==subject['sha256'][key] and len(raw)==subject['count']*n
 keep0,keep1=z0[:n*core_count],z1[:n*core_count]
 assert len(keep0)==len(keep1)==n*core_count and keep0==keep1,key
 parts[key]=h(keep0)
 if key=='position':assert z0[n*core_count:]!=z1[n*core_count:],('vacuous changed silhouette',key)
print(json.dumps({'scope':'V2 to V3: exact held body and already accepted scroll/other supports, not a shape-grade assertion.',
                 'priorWholePacket':h(args.previous.read_bytes()),'candidateWholePacket':h(args.candidate.read_bytes()),
                 'bodyRetainedVertices':15072,'coreForgingRetainedTriangles':5088,
                 'heldSourceAttrSha':parts,'physicalViewSame':True,'floorSame':True,
                 'priorCandidateWholeTriangles':[a['count']//3,b['count']//3]},indent=2))
