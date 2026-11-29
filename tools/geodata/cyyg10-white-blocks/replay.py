#!/usr/bin/env python3
"""Re-run the complete locked census in a new directory. Source pictures never enter the simulator."""
import argparse,hashlib,json,shutil,subprocess,sys
from pathlib import Path
R=Path(__file__).resolve().parent;F=R/'fixtures';A=argparse.ArgumentParser();A.add_argument('work',type=Path);A.add_argument('--survey',action='store_true',help='allow signed source-range downloads');A.add_argument('--reference',action='store_true',help='also consult private local copies of public dated visual references');args=A.parse_args();d=args.work.resolve()
def js(p):return json.loads(p.read_text())
def hash(p):return hashlib.sha256(p.read_bytes()).hexdigest()
expected=js(F/'feasibility.json')
if not args.survey:
 assert sum(x['rangeBytes']for x in expected['sourceFiles'])==53128869 and expected['pointCount']==1157174
 assert [(r['end'],r['acceptedHistoricPairIndices'])for r in expected['rows'] if r['acceptedHistoricPairIndices']]==[('CYYG10',[0])]
 for f in ['runtime.json','tiles.json']:assert hash(F/f)==expected['replays'][f]
 assert [(x['tile'],x['etag'],x['size'],len(x['ranges']),sum(b-a+1 for a,b,_ in x['ranges']))for x in js(F/'study-ranges.json')]==[(x['tile'],x['etag'],x['size'],x['rangeCount'],x['rangeBytes'])for x in expected['sourceFiles']]
 print('Verified frozen 6-end census, 8 source objects, 1 admitted paired historic pavement observation. Use --survey in an empty directory for full source replay.');sys.exit()
d.mkdir(exist_ok=True,parents=True)
if any(d.iterdir()):raise SystemExit('Use an empty scratch directory for source replay.')
for f in ['tiles.py','read.py','split.py','fit.py','held.py','quarter-lock.py','ortho.py','runtime-geometry.py','summary.py','LOCK.md','ERRATA.md']:shutil.copyfile(R/f,d/f)
for f in ['runtime.json','tiles.json','study-ranges.json']:shutil.copyfile(F/f,d/f)
def run(f):subprocess.run([sys.executable,str(d/f),str(d)],check=True)
for f in ['read.py','split.py','fit.py','held.py','quarter-lock.py']:run(f)
for v in expected['sourceFiles']:assert hash(d/(v['tile']+'.json'))==v['rangesReceiptSha256'],'changed raw range or extracted count'
got=js(d/'quarters.json')
assert [(k,i) for k,v in got.items() for i,p in enumerate(v)if p['spatialAcceptance']]==[('CYYG10',0)]
assert sum(s['totalUnique']for s in js(d/'split-log.json').values())==expected['pointCount']
if args.reference:
 for f in ['ortho.py','runtime-geometry.py','summary.py']:run(f)
 actual=js(d/'feasibility.json')
 assert [(x['end'],x['acceptedHistoricPairIndices']) for x in actual['rows']]==[(x['end'],x['acceptedHistoricPairIndices'])for x in expected['rows']]
 print('Both 2020 sensing sources passed; computed receipt:',hash(d/'feasibility.json'))
else:print('Signed LiDAR ranges reproduced. No independent photograph downloaded on this run.')
