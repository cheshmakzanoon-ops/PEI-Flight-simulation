"""Pack or verify a legacy stock-only role witness. The original-size clean left patches in the lossless
plate form the background; all nonzero diagnostic differences from the FULL viewport fit those patches."""
from pathlib import Path
import os,sys,json,hashlib
import numpy as np
from PIL import Image
from replay import inside_pixel,polys
H=lambda b:hashlib.sha256(b).hexdigest()
w,h=420,170
def cliprect(r):
 q=np.array([v['projectedBounds']for v in r['roles']]);x=int(np.floor((q[:,0].min()+q[:,2].max()-w)/2));y=int(np.floor((q[:,1].min()+q[:,3].max()-h)/2));return max(0,min(1200-w,x)),max(0,min(760-h,y))
def pack(raw,doc):
 r=json.loads((doc/'hunter-stock-review.json').read_bytes());rr=json.loads((raw/'receipt.json').read_bytes());assert H((raw/'receipt.json').read_bytes())==r['rawReceiptSHA256'];fields={};c=[]
 for i,(row,f)in enumerate(zip(r['frames'],rr['frames'])):
  x,y=cliprect(row);png=(raw/f'{i}-old.png').read_bytes();assert H(png)==f['originalAperture']and png==(raw/f'{i}-restore.png').read_bytes();src=np.array(Image.open(raw/f'{i}-old.png').convert('RGBA'))
  assert H(src.tobytes())==f['originalRGBASHA']==f['restoreRGBASHA']
  c.append({'viewportRect':[x,y,w,h],'cleanCropRGBASHA':H(src[y:y+h,x:x+w].tobytes()),'fullRestoredPNGSHA256':H(png)})
  for j in range(2):
   for k in ['A','B']:
    with np.load(raw/f'{i}-{j}-{k}.npz',allow_pickle=False)as a:index,z=a['index'],a['replace']
    new=src.copy();new.reshape(-1,4)[index]=z;assert H(new.tobytes())==f['roleRows'][j][k]['rgbaSHA256']
    xor=src.reshape(-1,4)[index]^z;assert not xor[:,3].any()and np.all(np.any(xor[:,:3],axis=1));fields[f'{i}{j}{k}i']=index;fields[f'{i}{j}{k}x']=xor
 file=doc/'hunter-stock-sparse.npz';np.savez_compressed(file,**fields)
 caps={'scope':'Original contextual regions and every changed diagnostic sample; no unchanged full-screen backdrop is packaged. Old and restored complete PNGs were equal at capture. No historic source elevations included.','regions':c,'pngPlateSHA256':H((doc/'hunter-stock.webp').read_bytes()),'sparseSHA256':H(file.read_bytes()),'fullRawReceiptSHA256':H((raw/'receipt.json').read_bytes())}
 (doc/'hunter-stock-capsule.json').write_text(json.dumps(caps,indent=2)+'\n')
def audit(doc,cfg_path):
 caps=json.loads((doc/'hunter-stock-capsule.json').read_bytes());r=json.loads((doc/'hunter-stock-review.json').read_bytes());rr=json.loads((doc/'hunter-stock-native.json').read_bytes());cfg=json.loads(cfg_path.read_bytes());assert r['bothRowsVisibleInBothFrames']is True and rr['pass']is True and rr['errors']==[] and rr['beginEvent']=={'id':'start','trusted':True} and len(rr['frames'])==2
 assert H((doc/'hunter-stock-native.json').read_bytes())==r['rawReceiptSHA256']==caps['fullRawReceiptSHA256'];assert H((doc/'hunter-stock-sparse.npz').read_bytes())==caps['sparseSHA256'];assert H((doc/'hunter-stock.webp').read_bytes())==caps['pngPlateSHA256']
 plate=np.array(Image.open(doc/'hunter-stock.webp').convert('RGBA'))
 with np.load(doc/'hunter-stock-sparse.npz',allow_pickle=False)as n:
  assert len(n.files)==16
  for i,(row,f,c)in enumerate(zip(r['frames'],rr['frames'],caps['regions'])):
   x,y=cliprect(row);assert c['viewportRect']==[x,y,w,h];top=119+i*246+29;src=plate[top:top+h,24:24+w];assert H(src.tobytes())==c['cleanCropRGBASHA'];assert f['originalAperture']==c['fullRestoredPNGSHA256'];assert f['originalRGBASHA']==f['restoreRGBASHA'];assert f['seal']['match']and f['currentCoowners']['wholeOriginalUnindexed']and f['indexCount']==0;sets=[]
   for j,p in enumerate(cfg['rows']):
    arrays=[]
    for tag in ['A','B']:
     ii=n[f'{i}{j}{tag}i'];vv=n[f'{i}{j}{tag}x'];assert ii.dtype.str=='<u4' and np.all(np.diff(ii.astype('i8'))>0) and vv.shape==(len(ii),4) and vv.dtype==np.uint8 and not vv[:,3].any()
     sy,sx=np.divmod(ii.astype('i8'),1200);assert np.all((sx>=x)&(sy>=y)&(sx<x+w)&(sy<y+h));rebuilt=src.copy();rebuilt[sy-y,sx-x]^=vv;arrays.append(rebuilt)
    m=np.any(arrays[0]!=arrays[1],axis=2);ys,xs=np.where(m);faces=polys(f,p)
    assert ((np.any(arrays[0]!=src,axis=2)|np.any(arrays[1]!=src,axis=2))==m).all();assert all(inside_pixel(int(xx+x),int(yy+y),faces)for xx,yy in zip(xs,ys))
    assert int(m.sum())==f['roleRows'][j]['roofPixels']==row['roles'][j]['pixels'];assert int(m.sum())==[[18,43],[256,199]][i][j];sets.append(m)
    print(f"{f['exactPose']['time']:.5f}s, q03132/{p['id']}: {int(m.sum())} original visible roof pixels")
   assert not np.any(sets[0]&sets[1])
 print('Replayed both original Hunter River stock scopes. A positive roof pixel is not a measured building. No geometry changed.')
if __name__=='__main__':
 if sys.argv[1]=='pack':pack(Path(sys.argv[2]),Path(sys.argv[3]))
 elif sys.argv[1]=='check':audit(Path(sys.argv[2]),Path(sys.argv[3]))
 else:raise SystemExit('pack RAW DOC | check DOC GEOMETRY')
