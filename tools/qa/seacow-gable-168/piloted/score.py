from pathlib import Path
from PIL import Image
import numpy as np,hashlib,json,sys
from scipy.ndimage import binary_erosion
from itertools import product
def sha(b):return hashlib.sha256(b).hexdigest()
def read(D,i,n):return np.asarray(Image.open(D/f'{i}-{n}.png').convert('RGBA'))
def closed_tri(tri,base):
 # Convex triangle vs closed unit squares: Separating axes (two screen axes + all three edge normals). No pixel dilation.
 lo=base;hi=base+1;answer=np.ones(base.shape[:2],bool)
 axes=[[1,0],[0,1]]+[[dx[1],-dx[0]] for dx in np.roll(tri,-1,axis=0)-tri]
 for v in axes:
  v=np.array(v);center=(lo+.5)@v;rad=np.sum(abs(v))*.5;poly=tri@v
  answer&=(center+rad>=poly.min()-1e-9)&(center-rad<=poly.max()+1e-9)
 return answer
def spatial(q,data,sz):
 h,w=sz;M=np.array(q['P']).reshape(4,4,order='F')@np.array(q['V']).reshape(4,4,order='F')@np.array(q['M']).reshape(4,4,order='F')
 out=np.zeros((h,w),bool)
 for name in ('oldPosition','position'):
  XYZ=np.array(data[name]).reshape(-1,3);clip=XYZ@M[:,:3].T+M[:,3];assert (clip[:,3]>0).all()
  s=clip[:,:2]/clip[:,3,None]*[w*.5,-h*.5]+[w*.5,h*.5]
  for tri in s.reshape(-1,3,2):
   left=np.floor(tri.min(0)).astype(int)-1;right=np.ceil(tri.max(0)).astype(int)+1
   assert np.all(left>0) and np.all(right<[w,h]);x0,y0=left;x1,y1=right;pix=np.stack(np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)),axis=-1);out[y0:y1,x0:x1]|=closed_tri(tri,pix)
 return out
def score(D,i,q,data):
 imgs={n:read(D,i,n) for n in q['frames']};src=imgs['real'];dst=imgs['new'];d=np.abs(dst.astype('i2')-src.astype('i2'))[:,:,:3].max(-1);role={}
 for key in ['old','new']:
  a,b=imgs[key+'A'],imgs[key+'B'];sig=np.abs(a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2'));m=sig.any(-1)
  full=(a[:,:,1]==255)&(a[:,:,2]==0)&(b[:,:,1]==0)&(b[:,:,2]==255)&(a[:,:,0]==b[:,:,0]);r=full&(a[:,:,0]==255);l=full&(a[:,:,0]>=62)&(a[:,:,0]<=65);u=full&(a[:,:,0]>=158)&(a[:,:,0]<=161);role[key]=(m,r,l,u)
 guard=role['old'][0]|role['new'][0];rop=role['old'][1]|role['new'][1];low=role['old'][2]&role['new'][2];deep=binary_erosion(low,structure=np.ones((3,3),bool));spat=spatial(q,data,d.shape)
 assert all(q['frames'][n]['programOK'] and q['frames'][n]['sameQueue'] and q['frames'][n]['n']==1 for n in imgs)
 rec={'changes':int((d>0).sum()),'strong':int((d>2).sum()),'max':int(d.max()),'signedOwnerPixels':int(guard.sum()),'signedRoofRealStrong':int(((d>2)&rop).sum()),'fullyMeasuredRoofRoles':[int(role[n][1].sum())for n in ('old','new')],'mutualLower':int(low.sum()),'mutualLowerChanges':int(((d>0)&low).sum()),'mutualLowerStrong':int(((d>2)&low).sum()),'deepLower':int(deep.sum()),'deepLowerBeyond4':int(((d>4)&deep).sum()),'maxMutualLower':int(d[low].max(initial=0)),'trueChangesOutsidePalette':int(((d>0)&~guard).sum()),'trueChangesOutsideClosedTriangles':int(((d>0)&~spat).sum()),'paletteOutsideClosedTriangles':int((guard&~spat).sum()),'alpha':sum(int(np.count_nonzero(x[:,:,3]!=src[:,:,3]))for x in imgs.values()),'trueOldOffRestore':all(np.array_equal(src,imgs[n])for n in ('old','off','restore')),'trueCandidateRepeated':np.array_equal(dst,imgs['again']),'allDrawsAndTrisEqual':len({(r['calls'],r['tri'])for r in q['frames'].values()})==1,'activeRoofSource':data['modelSHA256'],'independentBoxNotUsed':True}
 rec['pass']=bool(rec['changes']>=400 and rec['strong']>=160 and rec['signedRoofRealStrong']>=60 and min(rec['fullyMeasuredRoofRoles'])>=4 and rec['mutualLower']>=4 and rec['deepLowerBeyond4']<=.02*rec['deepLower'] and not rec['trueChangesOutsidePalette'] and not rec['trueChangesOutsideClosedTriangles'] and not rec['paletteOutsideClosedTriangles'] and not rec['alpha'] and rec['trueOldOffRestore'] and rec['trueCandidateRepeated'] and rec['allDrawsAndTrisEqual'] and q['textureVersionsEqual'] and q['glError']==0 and q['samples']==4)
 ys,xs=np.where(spat);rec['sourceWidthPx']=int(xs.max()-xs.min()+1);rec['sourceMinMarginPx']=int(min(xs.min(),ys.min(),len(xs)*0+d.shape[1]-1-xs.max(),d.shape[0]-1-ys.max()));rec['pass']=bool(rec['pass'] and rec['sourceWidthPx']>=48 and rec['sourceMinMarginPx']>=10);return rec
if __name__=='__main__':
 D,S=map(Path,sys.argv[1:]);j=json.loads((D/'receipt.json').read_text());data=json.loads(S.read_text());scores=[score(D,i,q,data)for i,q in enumerate(j['frames'])];print(json.dumps(scores,indent=2))
