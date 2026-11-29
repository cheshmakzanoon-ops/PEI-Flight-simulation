"""Bundle the approved original F32 surface, with no raw point or dated imagery data."""
from pathlib import Path
import sys,hashlib,json,struct,gzip
import numpy as np
D=Path(sys.argv[1]);m=json.loads((D/'mesh.json').read_text());P=np.fromfile(D/'position.bin','<f4');n=len(P)//3;faces=np.fromfile(D/'faces.bin','<u2').reshape(-1,3);rc=np.fromfile(D/'rim-addresses.bin','<i4');weight=np.fromfile(D/'weight.bin','<f4');r=np.fromfile(D/'parents.bin','u1').reshape(-1,3);Q=m['triangleDelta'];cells=json.loads((D/'stock.json').read_text())['rows'];assert len(cells)==9 and len(faces)-18==Q
ix=[];beg=0
for g in cells:
 key=tuple(g['cell']);li=np.where((r[:,:2]==key).all(axis=1))[0];assert len(li)>0 and np.array_equal(li,np.arange(beg,beg+len(li)));ix.append([*key,beg,len(li)]);beg+=len(li)
assert beg==len(faces)
blocks=[];parts=[]
def part(name,data):
 p=len(b''.join(blocks));data=bytes(data);parts.append({'name':name,'offset':p,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()});blocks.append(data)
header=b'KFS2'+struct.pack('<8I',1,n,len(faces),9,16,32,0,0)
part('header',header);part('rows',np.array(ix,dtype='<u4'));part('position',P);part('uv',(D/'uv.bin').read_bytes());part('normal',(D/'normal.bin').read_bytes());part('weight',weight);part('rimOriginalI32',rc);part('faces',faces)
buf=b''.join(blocks);z=gzip.compress(buf,compresslevel=9,mtime=0);(D/'farm-v2.bin.gz').write_bytes(z);rec={'sourceMeshSHA256':hashlib.sha256((D/'mesh.json').read_bytes()).hexdigest(),'runtimeWireSHA256':hashlib.sha256(buf).hexdigest(),'compressedSHA256':hashlib.sha256(z).hexdigest(),'compressedBytes':len(z),'bytes':len(buf),'sections':parts,'singleton':True};(D/'wire.json').write_text(json.dumps(rec,indent=2)+'\n');print(len(buf),'->',len(z),rec['runtimeWireSHA256'])
