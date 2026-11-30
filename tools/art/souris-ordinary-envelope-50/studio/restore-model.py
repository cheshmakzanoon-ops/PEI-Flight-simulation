from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

root=Path(__file__).resolve().parent
parser=ArgumentParser(description='Restore the exact portable Souris low-rise envelope from repository chunks.')
parser.add_argument('--out',type=Path,default=root/'public/models/souris-50-envelope.glb')
out=parser.parse_args().out
chunks=[root/'model-parts'/f'souris-50-envelope.glb.part{i:02d}' for i in range(3)]
data=b''.join(p.read_bytes() for p in chunks)
want='28f9cdbadfefd37fab436a011aeafc874416a9e6fc4d96fe7a1e14778ee95e10'
if len(data)!=2169504 or sha256(data).hexdigest()!=want:
 raise SystemExit('Incomplete or changed model download.')
if out.exists():
 if out.read_bytes()!=data:raise SystemExit('Refusing to overwrite an existing different GLB.')
else:
 with out.open('xb') as f:f.write(data)
print(out.name,len(data),want)
