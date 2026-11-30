from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

root=Path(__file__).resolve().parent
parser=ArgumentParser(description='Restore the exact portable cedar envelope from repository chunks.')
parser.add_argument('--out',type=Path,default=root/'public/models/cedar-177-envelope.glb')
out=parser.parse_args().out
chunks=[root/'model-parts'/f'cedar-177-envelope.glb.part{i:02d}' for i in range(2)]
data=b''.join(p.read_bytes() for p in chunks)
want='a5df6b685434cec23e30100f6ecb00d79a9a3bda320c4da7d502e3e29abfa633'
if len(data)!=1716548 or sha256(data).hexdigest()!=want:
 raise SystemExit('Incomplete or changed model download.')
if out.exists():
 if out.read_bytes()!=data:raise SystemExit('Refusing to overwrite an existing different GLB.')
else:
 with out.open('xb') as f:f.write(data)
print(out.name,len(data),want)
