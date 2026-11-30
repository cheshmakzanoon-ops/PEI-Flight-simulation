"""Portable no-data generation: the exact sealed coverage receipt is the only input."""
import argparse, hashlib, json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
PIN='8c33d9198e73ff5c640b5226373913ddd97f0f8ce2a3fde600f75ace48476bbe'
EXPECTED=(48,354,371)
ORDER=(48,90,237,262,354,371,573)
def generation():
 raw=(ROOT/'CORE-SUPPORT.json').read_bytes()
 if hashlib.sha256(raw).hexdigest()!=PIN:raise RuntimeError('Not the first immutable support result')
 a=json.loads(raw)
 if a['rawHeightRead'] or a['localCellSideM']!=.5 or a['allSignedOuterRingsExamined']!=85866:raise RuntimeError('Invalid local support recipe')
 if tuple(map(int,a['rows']))!=ORDER:raise RuntimeError('Invalid protected source roles')
 rows={}
 for n,b in a['rows'].items():
  if b['status']!='qualified independent historical relative core':continue
  x0,x1,z0,z1=b['localCellBounds']
  if not (x0<0<x1 and x1-x0>=10 and z0<=-3 and z1>=3 and b['chartAreaM2']==.25*(x1-x0)*(z1-z0)):raise RuntimeError('Unregistered core extent')
  h=b['relativeCoefficients']
  rows[n]=[int(n), [x0,x1,z0,z1], [h['along'],h['negativeDrop'],h['positiveDrop']]]
 if tuple(map(int,rows))!=EXPECTED:raise RuntimeError('Refuses a different support outcome')
 lines=['/** Generated deterministic source from the exact no-height support receipt. */',
        'export const COVERAGE_RECEIPT='+json.dumps(PIN)+';',
        'export const TIGNISH_HISTORICAL_CORE_ORDINALS=Object.freeze([48,354,371] as const);',
        'export const TIGNISH_HISTORICAL_UNMODELED=Object.freeze([90,237,262,573] as const);',
        'const P=Object.freeze({']
 for n,(i,e,d) in rows.items():
  lines.append(f' {n}:Object.freeze({{ordinal:{i},cells:Object.freeze({e} as const),coefficients:Object.freeze({d} as const)}}),')
 lines+=['} as const);','export function profileFor(ordinal:number){',
  ' return Number.isSafeInteger(ordinal)&&Object.hasOwn(P, ordinal)?P[ordinal as keyof typeof P]:undefined;','}','']
 return '\n'.join(lines)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('out',type=Path)
 with p.parse_args().out.open('x')as w:w.write(generation())
