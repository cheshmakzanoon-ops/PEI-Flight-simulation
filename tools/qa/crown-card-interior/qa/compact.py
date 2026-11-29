"""Condense true original/default native states, pixels and causality into portable JSON."""
import hashlib,json,sys
from pathlib import Path
d,sr,out=map(Path,sys.argv[1:4]);data=json.loads((d/'receipt.json').read_bytes());assert data['complete'] and len(data['poses'])==22
scores={r['name']:r for r in (json.loads(s) for s in sr.read_text().splitlines())};rows=[];jbytes=lambda z:json.dumps(z,sort_keys=True,separators=(',',':')).encode();H=lambda b:hashlib.sha256(b).hexdigest()
for w in data['poses']:
 p=json.loads((d/w['name']/'pose.json').read_bytes());r=scores[w['name']].copy();r['draws']=p['records']['old']['calls'];r['submittedTriangles']=p['records']['old']['triangles'];r['oldQueue']=p['records']['old']['queue'];r['dims']=p['nativeSize'];r['epoch']=p['ep'];r['eye']=p['eye'];r['nativeFileLedger']=H(jbytes(p['files']));r['signedAuxLedger']=H(jbytes(p['raw']));r['nativeCount']=len(p['files']);r['auxCount']=len(p['raw']);r['originalSHA']=p['files']['old'];r['candidateSHA']=p['files']['next'];r['separateActualPrograms']={y:next(a[1]for a in p['records'][y]['actual']if a[0]=='unchanged-two-card-carrier')for y in('old','next')};r['actualVAO']={y:next(a[2]for a in p['records'][y]['actual']if a[0]=='unchanged-two-card-carrier')for y in ('old','next')};r['rawReceiptSHA']=w['sha']
 if rows and 'anchors'in r and w['name']not in ['lateral-left','lateral-right','calibration-advance','foreground15','behind16','oblique']:del r['anchors']
 rows.append(r)
first=json.loads((d/rows[0]['name']/'pose.json').read_bytes());v={'schema':'isolated-crown-front-chart/1','decision':'Detached synthetic technique, not released scenery. Full original transparent per-sample custody not demonstrated; see narrative.','sourceSeal':data['preset'],'syntheticGeometryAndShaderPreset':data['scene'],'rawNativeReceipt':H((d/'receipt.json').read_bytes()),'naiveStateAndExactRestoration':first['auxRestore']['first'],'poses':rows}
out.write_text(json.dumps(v,indent=2,allow_nan=False)+'\n')
