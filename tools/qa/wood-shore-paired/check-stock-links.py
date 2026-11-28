"""Extra independent prelocked check on previous true Standard shaders. This does not edit result."""
from pathlib import Path
from hashlib import sha256
import json,sys
p=Path(sys.argv[1]);q=Path(sys.argv[2]);raw=json.loads(p.read_bytes());k=json.loads(q.read_bytes())
assert raw['status'].startswith('CAPTURED') and len(raw['windows'])==3
def stage(program):return {kind:rec['sha256']for kind,rec in program['shaders'].items()}
for w in raw['windows']:
 for label in ['original','seat','seatRepeat','restore']:
  for role,fields in w['record'][label].items():
   if role=='seal':continue
   actual=stage(fields);expect=k['expectedNativePrograms'][role];assert actual==expect,(role,label,actual,expect)
   for _,entry in fields['shaders'].items():
    assert sha256((p.parent/entry['file']).read_bytes()).hexdigest()==entry['sha256']
print('PASS exact native stage text (both stages) of all unchanged old sky/curtain/ground/ocean programs, independently pinned to Q2.')
