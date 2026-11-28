"""Compare two real four-sample r187 studio draws. Preserve native pixels; do not use photographs."""
from pathlib import Path
from hashlib import sha256
import base64,json,sys
import numpy as np
from PIL import Image
olddir,newdir,p0,p1,dest=map(Path,sys.argv[1:6]);dest.mkdir();sets=[]
for directory,packet in [(olddir,p0),(newdir,p1)]:
 J=json.loads(packet.read_bytes());q=json.loads((directory/'receipt.json').read_bytes());assert q['poseSourceSha']==J['viewPrelockSha'] and q['coverageSamples']==4 and q['three']=='187'
 p=J['packed']['subject'];assert q['attributes']==p['sha256'];buf=base64.b64decode(p['attrs']['position'],validate=True);assert sha256(buf).hexdigest()==p['sha256']['position'];pts=np.frombuffer(buf,'<f4').reshape(-1,3)
 keep=np.zeros(len(pts),bool)
 for s,t in J['changedIntervals']:
  assert 0<=s<t<=len(pts) and s%3==t%3==0 and not keep[s:t].any();keep[s:t]=True
 sets.append((pts[keep],directory,J,q))
a,b=[k[0] for k in sets];v=np.r_[a,b];h=np.c_[v,np.ones(len(v))].T;out=[]
assert sets[0][2]['views']==sets[1][2]['views'] and sets[0][2]['recipe']==sets[1][2]['recipe']
def digest(buf):return sha256(buf).hexdigest()
for idx,view in enumerate(sets[0][2]['views']):
 W,H=sets[0][2]['recipe']['frame'];M=np.array(view['view']).reshape(4,4,order='F');P=np.array(view['pp']).reshape(4,4,order='F');clip=P@M@h;assert np.min(clip[3])>.06
 xy=clip[:2]/clip[3];xp=(xy[0]+1)*W/2;yp=(1-xy[1])*H/2
 box=[max(0,int(np.floor(xp.min()))-1),max(0,int(np.floor(yp.min()))-1),min(W,int(np.ceil(xp.max()))+1),min(H,int(np.ceil(yp.max()))+1)];x0,y0,x1,y1=box
 ims=[];sign=[]
 for _,d,J,rec in sets:
  row=rec['views'][idx];f=d/row['image'];assert row['immediateOpaqueRerenderExact'] and digest(f.read_bytes())==row['SHA256'];im=np.array(Image.open(f).convert('RGBA'));assert im.shape==(H,W,4);ims.append(im);sign.append(digest(im.tobytes()))
 changed=(ims[0]!=ims[1]).any(2);n=int(changed.sum());outside=changed.copy();outside[y0:y1,x0:x1]=False;assert not outside.any(),(view['name'],outside.sum());assert n>0
 if idx<2:assert n>4000
 save={'view':view['name'],'oldNativeRGBA':sign[0],'newNativeRGBA':sign[1],'projectedJointBoxXYXY':box,'differentNativePixels':n,'outsideBox':0,'bothImmediateRepeatedDrawsExact':True}
 if idx<2:
  l=max(0,x0-12);t=max(0,y0-10);r=min(W,x1+12);b=min(H,y1+10);crop=np.concatenate([im[t:b,l:r] for im in ims],axis=1);name='paired-iron.webp' if idx==0 else 'paired-quarter.webp';file=dest/name;Image.fromarray(crop).save(file,lossless=True,method=6);assert np.array_equal(np.asarray(Image.open(file).convert('RGBA')),crop);save.update({'losslessPair':name,'sha256':digest(file.read_bytes()),'sourceCropXYXY':[l,t,r,b],'cropSize':list(crop.shape[:2][::-1])});
 out.append(save)
result={'scope':'True detached four-sample studio old/new original front, quarter and context; 2012 reference only. No camera calibration, provider pixels, stock-flight, measured 2020 tip or placement.', 'originalTriangles':sets[0][3]['triangles'],'revisedTriangles':sets[1][3]['triangles'],'nativeCapture':{'r187':True,'oneOpaqueChurchDraw':True,'expandedThreeShaderDraw':True,'assetPhotoTextures':0,'viewPlanSHA256':sets[0][3]['poseSourceSha']},'inputGeometryHashes':{k:v[3]['attributes'] for k,v in zip(['prior','new'],sets)},'shaderSourceHashes':{k:v[3]['shader'] for k,v in zip(['prior','new'],sets)},'views':out};(dest/'receipt.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps([(q['view'],q['differentNativePixels'],q['outsideBox']) for q in out]))
