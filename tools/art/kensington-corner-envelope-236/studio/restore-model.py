from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

root=Path(__file__).resolve().parent
parser=ArgumentParser(description='Restore the exact portable Kensington corner envelope from repository chunks.')
parser.add_argument('--out',type=Path,default=root/'public/models/broadway-236-corner.glb')
out=parser.parse_args().out
chunks=[root/'model-parts'/f'broadway-236-corner.glb.part{i:02d}' for i in range(4)]
data=b''.join(p.read_bytes() for p in chunks)
want='464af9f68b2cdce5e14c3839acd0a287954d1281446f1767f3f3c9e3bc44eca3'
if len(data)!=3145964 or sha256(data).hexdigest()!=want:
 raise SystemExit('Incomplete or changed model download.')
if out.exists():
 if out.read_bytes()!=data:raise SystemExit('Refusing to overwrite an existing different GLB.')
else:
 with out.open('xb') as f:f.write(data)
print(out.name,len(data),want)
