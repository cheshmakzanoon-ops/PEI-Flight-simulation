import json
from pathlib import Path
P=Path(__file__).resolve().parent
def lin(q):
 q=int(q,16)/255
 return q/12.92 if q<=.04045 else ((q+.055)/1.055)**2.4
pal=[tuple(lin(c[k:k+2]) for k in (1,3,5)) for c in json.loads((P/'swatches.json').read_text())]
assert len(pal)==8
s=(P/'provincial-wall.glsl').read_text()
assert s.count('@SWATCHES@')==1
glsl=s.replace('@SWATCHES@',','.join('vec3('+','.join(format(x,'.9f') for x in a)+')' for a in pal))
(P/'generated.ts').write_text('// Generated from provincial-wall.glsl and swatches.json by generate.py.\nexport const SWATCH='+json.dumps(pal,separators=(',',':'))+' as const;\nexport const PROVINCIAL_WALL='+json.dumps(glsl,ensure_ascii=True)+';\n')
