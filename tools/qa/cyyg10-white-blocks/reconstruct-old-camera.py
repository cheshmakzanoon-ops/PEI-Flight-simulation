"""Recover the failed prototype's real native camera from four receiver-box control sets."""
from pathlib import Path
import json,math,numpy as np
d=Path(__file__).resolve().parent;z=json.loads((d/'rejected-atlas.json').read_text());raw=json.loads((d/'../../geodata/cyyg10-white-blocks/fixtures/runtime.json').resolve().read_text())['runways'][1];fixed=json.loads((d/'old-camera.json').read_text());a=np.array([raw['dx'],raw['dz']]);cross=np.array([-a[1],a[0]]);pt=np.array([raw['p']['x'],raw['p']['z']]);eye=np.array(z['eye']);c=z['perspective'];w,h=c['width'],c['height'];n,f=c['near'],c['far'];slope=math.tan(math.radians(c['fov']/2));world=[];local=[]
boxes=[((x/128-.5)*raw['width'],((x+8)/128-.5)*raw['width'],225,261)for x in[27,94]]+[(-18.75,-9.75,299,344),(8,17,299,344)]
for j,(w0,w1,s0,s1) in enumerate(boxes):
 projected=iter(z['projectedOriginalControls'][j])
 for u in [w0-6,w1+6]:
  for s in[s0-8,(s0+s1)/2,s1+8]:
   for _ in range(2):
    x,y,k=next(projected);depth=(2*n*f)/(f+n-(f-n)*k);local.append([(2*x/w-1)*depth*slope*w/h,(1-2*y/h)*depth*slope,-depth]);world.append(pt+a*s+cross*u-eye[[0,2]])
local=np.array(local);world=np.array(world);C=np.linalg.lstsq(local,world,rcond=None)[0];X,Z=C.T;R=np.stack([X,np.cross(Z,X),Z]);assert np.max(abs(R-np.array(fixed['R'])))<2e-10 and np.max(abs(local@C-world))<1e-7 and np.linalg.norm(R@R.T-np.eye(3))<1e-8
print('Original 48 native projection controls recover the stored camera and all X/Z positions.')
