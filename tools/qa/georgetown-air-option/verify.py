"""Review the published full-resolution sparse differences, registered projective bounds, native programs, control receipts and independent verdict. No browser or network."""
from pathlib import Path
import hashlib,json,statistics,subprocess,sys,tempfile
d=Path(__file__).resolve().parent;repo=d.parents[2];F=repo/'docs/qa/georgetown-woodland-air/flight';q=lambda p:json.loads((F/p).read_bytes());H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
with tempfile.TemporaryDirectory()as t:
 t=Path(t)
 for x in ['native.json','world-envelope.json','signed-optics.npz']:(t/x).symlink_to(F/x)
 (t/'stock-domain.json').symlink_to(F.parent/'stock-domain.json')
 subprocess.run([sys.executable,str(d.parent/'georgetown-woodland-air/optical.py'),'check',str(t)],check=True)
r=q('native.json');j=q('independent-native.json');assert j['rawReceiptSHA256']==H(F/'native.json')and r['dispatch']['controller']['phase']=='ready'and not r['dispatch']['controller']['admitted']and r['dispatch']['controller']['draws']==0
for f,e in zip(r['frames'],j['rows']):
 a=f['programs'];s=f['scored'];before=f['productBefore'];after=f['productAfter'];assert before['admitted']and after['admitted']and before['activeRoots']==s['rows']and after['draws']==before['draws']+2 and after['scans']==before['scans']
 assert a['old']['seen'][0]==a['old']['stock']!=a['next']['seen'][0]==a['next']['live']==a['again']['seen'][0]
 assert a['off']['seen'][0]==a['off']['marker']and len({a[x]['seen'][0]for x in ['old','next','off']})==3
 assert all(v['seen'][1]==a['old']['shadow']and v['vaos'][1]==a['old']['vaos'][1]for v in a.values())
 assert e['closedPixelSpillAnyRgb']==e['closedPixelSpillEitherPaletteOrRgb']==0 and e['fullyCoveredStrong']==s['fullyCoveredStrong']
assert r['frames'][1]['snap']['revision']>r['frames'][0]['snap']['revision']and r['frames'][1]['productBefore']['scans']>r['frames'][0]['productBefore']['scans']
c=q('flight-controls.json');assert c['pass']and not c['errors'];C=c['cases'];assert len(C)==12 and C['cardClosedRestoredPlainURL']['state']is None and C['cardOpenedRealOption']['state']['phase']=='ready'
for x in ['syntheticBeginUsesStock','closingAtlasCannotLateArm','helpCloseNoLateArm','resizeRetiresRealFlight','restoreViewportCannotArmCurrentFlight','lateProperResponseAfterTrustedColdBegin']:assert not C[x]['state']['admitted']and C[x]['state']['draws']==0
assert C['unsupportedDispatchExplicitStock']['readyShown']and 'original appearance'in C['unsupportedDispatchExplicitStock']['note']
f=q('first-flight.json');assert f['pass']and not f['errors']and f['cases']['plain']['controller']is None and f['cases']['conflict']['controller']is None and f['cases']['trueBegin']['admitted']
s=q('stress.json');assert s['pass']and not s['errors'];cases=s['cases']
for x in ('controlled2049mWholeViewportStock','unchangedBytesStaleUploadEpochStaysStock'):assert cases[x]['stock']==cases[x]['selected']
t=cases['samePoseAsyncCrownDrawSamples'];assert t['timingStart']==t['end']and len({x['scans']for x in t['cases']})==1 and len(t['cases'])==16
g=t['gpu']
if g.get('timings'):
 assert not g['gpuDisjoint'];assert g['medianMillis']=={k:statistics.median(v['ns']for v in g['timings']if v['k']==k)/1e6 for k in ['actual','original']}
z=cases['actualWebGLContextLossAndRestoreNoRearm']['events'];assert len(z)==2 and z[0]['isLost']and not z[1]['isLost']and all(not w['state']['admitted']and w['state']['draws']==0 for w in z)
a=cases['unboundedLengthOversizeActualResponseRefuses'];assert a['state']['draws']==0 and not a['state']['admitted']and 'original appearance'in a['note']
print('PASS: two genuine opt-in flight views, stock shadow/other owners, consent, streamed cohorts, full stock outside the controlled extent and on rejected sources.')
