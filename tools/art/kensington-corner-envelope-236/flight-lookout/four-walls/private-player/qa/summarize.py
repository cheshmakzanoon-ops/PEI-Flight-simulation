"""Summarize only fully finished previously authenticated local launch suites."""
from pathlib import Path
import hashlib, json, sys
p=Path(sys.argv[1]);raw=p.read_bytes();r=json.loads(raw)
archive='40849aa5cd17e7b5cc87d4895982fc3360016b9120a985ca37fa8f7bdb297c34'
assert r['pass'] and r['approval']['archive']==archive and len(r['cases'])==3
assert [a['choice'] for a in r['cases']]==['preview','ordinary','launcher-original']
check=[]
for a in r['cases']:
 assert a['pass'] and not a['native']['leaks'] and not a['pageErrors']
 if a['choice']!='preview':
  assert a['check']['authorFrames']==0
 if a['choice']=='launcher-original':
  assert not a['wallRequests']
 check.append({'choice':a['choice'],'pass':a['pass'],'check':a['check'],
   'initialOptionalAborts':len(a['requestFailures']),'nativeDiagnosticsExposed':False})
save={'archiveSHA256':archive,'nativeReceiptSHA256':hashlib.sha256(raw).hexdigest(),
 'scope':'Exact private extracted update and original V1 ZIP; genuine local launch.',
 'viewport':r['approval']['viewport'],'runnerSHA256':r['approval']['runner'],
 'probeSHA256':r['approval']['probe'],'assetClosureSHA256':r['approval']['closure'],
 'pairedPrograms':'Original stock 28686, retained 28626, 2796 authored positions/normals/two chart lanes; actual native draws and matrices',
 'cases':check}
print(json.dumps(save,indent=2,sort_keys=True))
