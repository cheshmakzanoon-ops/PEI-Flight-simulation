"""Disjoint read-out after prospectively fixed source partition (no refit here)."""
from pathlib import Path
import hashlib,json,sys
import numpy as np
from laspy import CopcReader,DecompressionSelection as Sel
from laspy.copc import Bounds
P,part,out=map(Path,sys.argv[1:4])
S=sys.argv[4];side=sys.argv[5]
assert S in ('100','93') and side in ('train','held')
assert not out.exists()
SHA=lambda b:hashlib.sha256(b).hexdigest()
r=json.loads((part/'receipt.json').read_bytes())
assert r['sourceSha256']==SHA(P.read_bytes())=='4a61f1b087fbd04b6601fb3d27396fc37137b14c8e3296342996add3f43edd44'
a=np.load(part/(S+'-partition.npz'))
roll=r['sites'][S]
Q=np.array(roll['outlineXY'])
select=Sel.XY_RETURNS_CHANNEL|Sel.Z|Sel.CLASSIFICATION|Sel.FLAGS|Sel.POINT_SOURCE_ID|Sel.GPS_TIME
with CopcReader.open(P,decompression_selection=select)as reader:
    q=reader.query(Bounds(Q.min(0)-2.0,Q.max(0)+2.0))
idx=a['keep'];xy=np.column_stack((np.asarray(q.x)[idx],np.asarray(q.y)[idx]))
assert np.array_equal(xy,a['xy']) and np.array_equal(np.asarray(q.point_source_id)[idx],a['sourceID'])
take=a[side]
assert not (a['train']&a['held']).any()
col=['easting','northing','observed_z','outline_abs_distance','inside_01']
payload=np.column_stack([xy,np.asarray(q.z)[idx],a['distance'],a['inside']])[take]
assert np.all(np.isfinite(payload))
np.savez(out,data=payload,columns=np.array(col),scope=np.array([S,side,'UTM20N 2961; native LAS Z; vertical attribution not established here']),ring=Q)
o={'scope':'One frozen spatial fold data release only; physical shape and vertical datum acceptance separately required.',
 'row':S,'role':side,'pointCount':len(payload),'valueBytes':SHA(payload.astype('<f8').tobytes()),'npz':SHA(out.read_bytes()),
 'partitionReceipt':SHA((part/'receipt.json').read_bytes())}
out.with_suffix('.json').write_text(json.dumps(o,indent=2)+'\n')
print(json.dumps(o,indent=2))
