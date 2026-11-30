from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

root=Path(__file__).resolve().parent
parser=ArgumentParser(description='Restore the exact portable brick envelope from repository chunks.')
parser.add_argument('--out',type=Path,default=root/'public/models/brick-17-envelope.glb')
out=parser.parse_args().out
chunks=[root/'model-parts'/f'brick-17-envelope.glb.part{i:02d}' for i in range(5)]
data=b''.join(p.read_bytes() for p in chunks)
want='a5850dc3182d630df5795a0f7413a1a1c578f7f5ab675a115e18d342fcec8351'
if len(data)!=4743064 or sha256(data).hexdigest()!=want:
 raise SystemExit('Incomplete or changed model download.')
if out.exists():
 if out.read_bytes()!=data:raise SystemExit('Refusing to overwrite an existing different GLB.')
else:
 with out.open('xb') as f:f.write(data)
print(out.name,len(data),want)
