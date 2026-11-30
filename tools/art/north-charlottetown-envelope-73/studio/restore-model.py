from pathlib import Path
from hashlib import sha256
root=Path(__file__).resolve().parent
chunks=[root/'model-parts'/f'sage-73-envelope.glb.part{i}' for i in (0,1)]
data=b''.join(p.read_bytes() for p in chunks)
want='d8b4bb882f41d237c87ec1aa1fb72bcfdf8d1b899740f57a6c08148d184dc22b'
if len(data)!=2332300 or sha256(data).hexdigest()!=want:
 raise SystemExit('Incomplete or changed model download.')
out=root/'public/models/sage-73-envelope.glb'
if out.exists():
 if out.read_bytes()!=data:raise SystemExit('Refusing to overwrite an existing different GLB.')
else:
 with out.open('xb') as f:f.write(data)
print(out.name, len(data), want)
