from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

root=Path(__file__).resolve().parent
parser=ArgumentParser(description='Restore the exact portable Kensington flight LOD envelope from repository chunks.')
parser.add_argument('--out',type=Path,default=root/'models/broadway-236-corner-flight-lod1.glb')
out=parser.parse_args().out
chunks=[root/'model-parts'/f'broadway-236-corner-flight-lod1.glb.part{i:02d}' for i in range(2)]
data=b''.join(p.read_bytes() for p in chunks)
want='d9fbb529b4504568c30731c5217a96204fbfc661d351a9e129fc5affd54ded8f'
if len(data)!=1329188 or sha256(data).hexdigest()!=want:
 raise SystemExit('Incomplete or changed model download.')
if out.exists():
 if out.read_bytes()!=data:raise SystemExit('Refusing to overwrite an existing different GLB.')
else:
 with out.open('xb') as f:f.write(data)
print(out.name,len(data),want)
