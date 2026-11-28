"""Uncalibrated gross front proportions of original art. Never reconstruct a dated photograph."""
from pathlib import Path
import sys,json,base64,hashlib
import numpy as np
p=Path(sys.argv[1]);raw=p.read_bytes();j=json.loads(raw)
f=j['packed']['subject'];positions=base64.b64decode(f['attrs']['position'],validate=True);roles=base64.b64decode(f['attrs']['churchRole'],validate=True)
assert hashlib.sha256(positions).hexdigest()==f['sha256']['position'] and hashlib.sha256(roles).hexdigest()==f['sha256']['churchRole']
start,end=j['changedIntervals'][0];pts=np.frombuffer(positions,'<f4').reshape(-1,3)[start:end].astype(float);r=np.frombuffer(roles,'<f4')[start:end]
scrolls=pts[(r==np.float32(7.25))&(pts[:,1]>=11.365)&(pts[:,1]<11.68)];leaves=pts[r==np.float32(7.28)];head=pts[r==np.float32(7.31)]
bud=head[head[:,1]>12.155];cup=head[head[:,1]<=12.155];den=float(np.ptp(scrolls[:,0]));axis=(bud[:,0].max()+bud[:,0].min())/2.
out={'budToScroll':float(np.ptp(bud[:,0])/den),'cupToScroll':float(np.ptp(cup[:,0])/den),'leavesToScroll':float(np.ptp(leaves[:,0])/den),'leftLeafToRightReach':float((axis-leaves[:,0].min())/(leaves[:,0].max()-axis))}
print(json.dumps({'scope':'Extent ratio of authored parts on their local front plane; not a camera fit, photogrammetry, surveyed dimensions or a present-day reconstruction. Source luminance ratios have threshold and perspective uncertainty.', 'renderedPacketSHA256':hashlib.sha256(raw).hexdigest(),'artAbsoluteLocalWidths':{k:float(np.ptp(x[:,0])) for k,x in [('lowerScroll',scrolls),('leaves',leaves),('bud',bud),('cup',cup)]},'authoredFrontRatios':out},indent=2))
