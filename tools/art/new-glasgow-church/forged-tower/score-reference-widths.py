import sys,json,hashlib
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import label
p=Path(sys.argv[1]);raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()=='87ded8492f37a869dba12194da0c7ac3e27338cd376dbcbd38df7a91b8cf687b';a=np.array(Image.open(p).convert('L'));assert a.shape==(800,629)
bands={'lowerScroll':[440,580,120,520],'leaves':[132,217,206,430],'bud':[80,115,283,370],'cup':[120,171,283,370]}
scores={}
for t in [65,85,105,125]:
 ext={}
 for k,(y0,y1,x0,x1) in bands.items():
  part=a[y0:y1,x0:x1]<t
  if k in ('cup','bud'):
   labels,n=label(part,np.ones((3,3)));groups=np.bincount(labels[:,315-x0:331-x0].ravel(),minlength=n+1);groups[0]=0;chosen=int(np.argmax(groups));assert chosen and groups[chosen]>80;part=labels==chosen
  cnt=np.count_nonzero(part,axis=0);v=np.flatnonzero(cnt>=2)+x0;ext[k]=[int(v.min()),int(v.max()+1)]
 den=ext['lowerScroll'][1]-ext['lowerScroll'][0];axis=(ext['bud'][0]+ext['bud'][1])/2;cnt={'budToScroll':(ext['bud'][1]-ext['bud'][0])/den,'cupToScroll':(ext['cup'][1]-ext['cup'][0])/den,'leavesToScroll':(ext['leaves'][1]-ext['leaves'][0])/den,'leftLeafToRightReach':(axis-ext['leaves'][0])/(ext['leaves'][1]-axis)};
 scores[t]={'normalized':cnt,'widths':{n:b-a for n,(a,b) in ext.items()}}
print(json.dumps({'scope':'Only aggregate contrast robustness and broad relative dimensions; no source pixels or coordinates. Original 2012 author photo, not present-day geometry or calibration.','thresholds':scores},indent=2))
