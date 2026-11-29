"""Summarize only the frozen numeric and dated visual decisions, never embed the reference imagery."""
from pathlib import Path
import hashlib,json,sys
d=Path(sys.argv[1]);get=lambda f:json.loads((d/f).read_text());sha=lambda f:hashlib.sha256((d/f).read_bytes()).hexdigest();fit=get('FIT.json');held=get('blind.json');photo=get('ortho.json');split=get('split-log.json');quarters=get('quarters.json');rows=[]
assert held['fitSha256']==sha('FIT.json')
for name,z in fit['ends'].items():
 cand=z['pairs'];results=held['ends'][name];images=iter(photo['ends'][name]);ii=[]
 for k,(h,c) in enumerate(zip(results,cand)):
  v=next(images) if h['pass']else None
  ii.append({'candidate':c,'heldPavementPass':quarters[name][k]['spatialAcceptance'],'heldWorstQuarterFraction':quarters[name][k]['minBrightQuarterCellFraction'],'heldInteriorCells':[b['coreCells']for b in h['boxes']],'heldMedianIQR':[round(b['medianIQR'],2)for b in h['boxes']],'heldFractionBeatingAsphaltP80':[round(b['brightFraction'],3)for b in h['boxes']],'sameScanSourceIDs':[sorted({e['id']for e in b['sources']})for b in h['boxes']],'heldRejection':[b['hold'] for b in h['boxes']],'independent2020Ortho':None if v is None else {'matched':v['corroborates'],'medianGrayDeltaAboveAdjacentPavement':[round(b['medianDelta'],1) for b in v['measure']],'fractionAboveAdjacentP90':[round(b['fractionAboveControlP90'],3)for b in v['measure']]}})
 assert next(images,None) is None
 take=[j for j,p in enumerate(ii) if p['heldPavementPass'] and p['independent2020Ortho'] and p['independent2020Ortho']['matched']]
 rows.append({'end':name,'rawSplit':split[name],'trainComponents':len(z['components']),'qualifiedSingleBoxes':len(z['boxes']),'paired':ii,'acceptedHistoricPairIndices':take})
files=['LOCK.md','ERRATA.md','tiles.py','read.py','split.py','fit.py','held.py','ortho.py','runtime.json','tiles.json','FIT.json','blind.json','ortho.json','quarters.json','quarter-lock.py','runtime-geometry.py','runtime-geometry.json','split-log.json'];n=sum(r['rawSplit']['totalUnique']for r in rows);raw=[]
for f in sorted(d.glob('pei_*.json')):
 j=get(f.name);raw.append({'tile':j['tile'],'size':j['size'],'etag':j['etag'],'rangeBytes':sum(x[1]-x[0]+1 for x in j['rangeSha256']),'rangeCount':len(j['rangeSha256']),'rangesReceiptSha256':sha(f.name)})
out={'ordinaryStock':'Generic paired blocks on all six current ends: 225–261m / 8 of 128 transverse texels. Neither old generic nor dated correction marks a present operational runway.','source':'NRCan CanElevation 2020 Prince Edward Island; separate 2020 UPEI GeoPEI visual corroboration (reference-only)','pointCount':n,'sourceFiles':raw,'replays':{x:sha(x)for x in files},'rows':rows}
(d/'feasibility.json').write_text(json.dumps(out,indent=1)+'\n');print('ACCEPTED',[(r['end'],r['acceptedHistoricPairIndices'])for r in rows],'raw',n,'receipt',sha('feasibility.json'))
