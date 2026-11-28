"""Draw an unscaled stock crop next to a labelled-by-source diagnostic, not game art."""
from pathlib import Path
from hashlib import sha256
import json,sys
import numpy as np
from PIL import Image
src,out=map(Path,sys.argv[1:]);q=json.loads(src.read_bytes());assert q['status'].startswith('CAPTURED')
w=q['windows'][0];roi=(0,532,272,760)
def img(k):
 f=w['images'][k];path=src.parent/f['file'];data=path.read_bytes()
 assert sha256(data).hexdigest()==f['sha256']and len(data)==f['bytes']
 return np.asarray(Image.open(path).convert('RGB').crop(roi),np.int16)
D=np.array([204,-143,-130])
def votes(k):
 delta=(img(k+'A')-img(k+'B'))*4;s=np.stack([(abs(delta-n*D)<=4).all(2)for n in range(5)])
 assert (s.sum(0)==1).all();return s.argmax(0)
total=votes('curtain');parts=[votes(k)for k in ['quad200','quad201','quad202','quadother']];assert np.array_equal(total,sum(parts))
base=img('original');bg=np.array([28,36,44]);colors=[[76,172,211],[241,188,65],[198,108,137],[210,210,210]]
right=(4-total)[:,:,None]*bg
for count,col in zip(parts,colors):right+=count[:,:,None]*np.array(col)
right=((right+2)//4).astype(np.uint8)
paired=Image.new('RGB',(550,228),(56,65,70));paired.paste(Image.fromarray(base.astype(np.uint8)),(0,0));paired.paste(Image.fromarray(right),(278,0))
if out.exists():raise FileExistsError(out)
paired.save(out,optimize=True)
