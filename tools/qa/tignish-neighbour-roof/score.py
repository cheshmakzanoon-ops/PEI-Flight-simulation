from pathlib import Path
from PIL import Image,ImageDraw
import argparse,math,sys,hashlib,json
import numpy as np
p=argparse.ArgumentParser();p.add_argument('directory',type=Path);p.add_argument('--expected-views',type=int,default=2);p.add_argument('--negative-first',action='store_true');p.add_argument('--sheet',type=Path);p.add_argument('--out',type=Path);p.add_argument('--case',choices=('tignish','charlottetown'),default='tignish');a=p.parse_args();f=a.directory;inp=json.loads((f/'receipt.json').read_text());assert not inp['errors'] and len(inp['cameras'])==a.expected_views
sha=lambda b:hashlib.sha256(b).hexdigest();records=[];samples=[];positions=[]
capital=a.case=='charlottetown'
if capital:
 from scipy.ndimage import binary_erosion
site,oldSpan,newSpan,extra=('charlottetown-north-roofs',[25032,25170],[25032,25230],20) if capital else ('tignish-rooftops',[10605,10698],[10605,10746],16)
for i,r in enumerate(inp['cameras']):
 arr={k:np.asarray(Image.open(f/x['png']).convert('RGBA'))for k,x in r['frames'].items()};assert all(sha(t.tobytes())==r['frames'][k]['RGBA']for k,t in arr.items());A,B=arr['stock'],arr['ordinary'];assert np.array_equal(B,arr['restore']);assert not (A[:,:,3]!=B[:,:,3]).any()
 oldGuard=(A!=arr['stockMask']).any(2);newGuard=(B!=arr['newMask']).any(2);diff=(A!=B).any(2);maxd=np.abs(B.astype(int)-A.astype(int)).max(2);yy,xx=np.indices(diff.shape);bb=np.array(r['plannedBounds']);inside=(xx>=np.floor(bb[0,0])-2)&(xx<=np.ceil(bb[1,0])+1)&(yy>=np.floor(bb[0,1])-2)&(yy<=np.ceil(bb[1,1])+1);guard=oldGuard|newGuard
 assert not (diff&~guard).any();assert not (guard&~inside).any();assert not (diff&~inside).any();assert r['oldRange']==oldSpan and r['newRange']==newSpan;assert len({x['calls'] for x in r['frames'].values()})==len({x['orderedQueueSHA']for x in r['frames'].values()})==1;assert r['frames']['ordinary']['triangles']==r['frames']['stock']['triangles']+extra
 pose=r['pose'];assert pose['site']==site and pose['view']=='Chase';positions.append([pose['x'],pose['z']]);rec=dict(time=pose['t'],eye=pose['eye'],rgba=sha(B.tobytes()),previousRGBA=sha(A.tobytes()),projection=bb.tolist(),significant=int((maxd>2).sum()),pixelDifference=int(diff.sum()),oldMask=int(oldGuard.sum()),newMask=int(newGuard.sum()),ownerUnion=int(guard.sum()),changedOutsideOwner=int((diff&~guard).sum()),guardOutsideIndependentPrism=int((guard&~inside).sum()),alphaChange=int(np.sum(A[:,:,3]!=B[:,:,3])),restored=True,calls=r['frames']['ordinary']['calls'],stockTriangles=r['frames']['stock']['triangles'],candidateTriangles=r['frames']['ordinary']['triangles'])
 if capital:
  assert all(np.array_equal(arr[k][:,:,3],B[:,:,3]) for k in arr)
  lowOld=(A!=arr['stockFirstCourse']).any(2);lowNew=(B!=arr['newFirstCourse']).any(2)
  assert not (lowOld&~oldGuard).any() and not (lowNew&~newGuard).any();assert not ((lowOld|lowNew)&~inside).any()
  common=lowOld&lowNew
  e=binary_erosion(common,structure=np.ones((3,3),dtype=bool));e2=binary_erosion(common,structure=np.ones((5,5),dtype=bool))
  rec['lowerCourse']={'stock':int(lowOld.sum()),'candidate':int(lowNew.sum()),'common':int(common.sum()),'fullMin1px':int(e.sum()),'over2':int(((maxd>2)&e).sum()),'fullMin2px':int(e2.sum()),'over12':int(((maxd>12)&e2).sum()),'maxAt2px':int(maxd[e2].max(initial=0))}
 if a.negative_first and i==0:assert not diff.any() and not guard.any();rec['negativeOcclusion']=True
 else:
  assert (maxd>2).sum()>=250 and 400<=guard.sum()<diff.size*.2,rec
  y,x=np.where(guard);box=[max(0,int(x.min())-12),max(0,int(y.min())-12),min(int(x.max())+13,diff.shape[1]),min(int(y.max())+13,diff.shape[0])]
  samples.append((Image.fromarray(A).crop(box).convert('RGB'),Image.fromarray(B).crop(box).convert('RGB')))
 records.append(rec)
if capital:
 core=sum(q['lowerCourse']['fullMin1px'] for q in records);coarse=sum(q['lowerCourse']['over2'] for q in records);large=sum(q['lowerCourse']['over12'] for q in records)
 assert core>=30 and coarse<=.03*core and not large,(core,coarse,large)
travel=np.linalg.norm(np.array(positions)-positions[0],axis=1);assert travel[-1]>60
if a.sheet and samples:
 w=max(im.width for row in samples for im in row);h=max(im.height for row in samples for im in row);scale=min(3,max(1,500//w));w*=scale;h*=scale;img=Image.new('RGB',(w*2+15,(h+24)*len(samples)+21),(18,25,32));d=ImageDraw.Draw(img);d.text((4,4),'Previous flat cap',fill='white');d.text((w+12,4),'2020 LiDAR envelope',fill='white')
 for j,pair in enumerate(samples):
  for ii,im in enumerate(pair):
   im=im.resize((im.width*scale,im.height*scale),Image.Resampling.NEAREST);img.paste(im,(ii*(w+10)+4+(w-im.width)//2,22+j*(h+24)+(h-im.height)//2))
 img.save(a.sheet,format='WEBP',lossless=True,method=6)
out=dict(renderer='Three r187 / WebGL2 / ordinary Begin flight / Chase / original shader',site=site,travel=travel.tolist(),frames=records)
if a.out:a.out.write_text(json.dumps(out,indent=1)+'\n')
print([(x['pixelDifference'],x['ownerUnion'],x['guardOutsideIndependentPrism'])for x in records])
