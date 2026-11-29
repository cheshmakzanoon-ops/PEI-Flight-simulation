"""Independent full data-only raw oracle; does not read shaders, route, GL or any candidate imagery."""
from pathlib import Path
import sys,json,hashlib,numpy as np
D=Path(__file__).resolve().parent;b=(D/'public/directions.bin').read_bytes();H=lambda x:hashlib.sha256(x).hexdigest();assert H(b)=='054df23fe6ec7cc058a9166ffa4201c436807f60186dbf60da5c287741074f00'
source=np.frombuffer(b,dtype='<u4').reshape(-1,4);n=len(source);assert n==69376;V=69148;r=np.arange(n,dtype='<u4');words=np.zeros(n,dtype='<u4');offset=0
for f,length in enumerate([8190,8190,26384,26384]):
 end=offset+length;i=np.arange(offset,end,dtype='<u4');words[offset:end]=np.uint32(0x80000000)|(i%6<<np.uint32(27))|(np.uint32(f)<<np.uint32(25))|(((1+i%511).astype('<u4'))<<np.uint32(16))|(i-offset+1);offset=end
assert offset==V and np.all(source[V:]==0)
cases=['exact','wood','other-slot','stale-generation','wrong-family','zero-leaf','invalid-bit','oversize-leaf'];out=[]
def expected(mode):
 q=np.zeros((n,12),dtype='<u4');q[:,:4]=source;q[:,8]=words;q[:,10]=0xffffffff;q[:,11]=r
 if mode==0:q[:V,4:8]=source[:V];q[:V,9]=1;q[:V,10]=r[:V]
 return q
for mode,name in enumerate(cases):
 q=expected(mode);out.append(dict(case=name,sizeBytes=q.nbytes,accepted=V if mode==0 else 0,rawSHA256=H(q.tobytes())))
if len(sys.argv)>1:
 import gzip
 R=Path(sys.argv[1]);receipt=json.loads((R/'receipt.json').read_bytes());assert receipt['complete'] and not receipt['errors'];z=receipt['native']
 assert z['before']==z['after']==H(b) and z['forbidden']==[] and len(z['draws'])==8
 for i,(e,o)in enumerate(zip(out,z['snapshots'],strict=True)):
  raw=gzip.decompress((R/(str(i)+'.u32.gz')).read_bytes());assert H(raw)==e['rawSHA256']==o['sha'] and np.array_equal(np.frombuffer(raw,'<u4').reshape(n,12),expected(i));draw=z['draws'][i];assert draw['rasterDiscard'] and draw['color']==[False]*4 and draw['depth']==False and draw['target']==0 and draw['feedbackActive'] and draw['args']==[0,0,69376]
 assert z['uploads'][-2]['sha']==H(b) and z['uploads'][-1]['sha']==H(words.tobytes());print('independent complete native no-raster replay:',8*n*12,'exact original/address+rejection words')
else:print(json.dumps(dict(scope='pre-native independently assembled expected integer words, not actual GPU',addresses=n,valid=V,padded=n-V,wordAndRoleBytesSHA=H(words.tobytes()),cases=out),indent=2))
