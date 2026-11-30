from pathlib import Path
from hashlib import sha256
import json,sys,runpy
d=Path(sys.argv[1]);H=lambda b:sha256(b).hexdigest()
driver=d/'v6-package-native.py';base=runpy.run_path(str(driver));fast=runpy.run_path(str(d/'v6-package-exit-fast-native.py'))
p=json.loads((d/'FINAL-PACKAGE.json').read_bytes())
assert p=={'files':369,'changed':54,'closure':'6e2f4d67f2b799a8779ab2775eb52b6fc503cd63666694070b491da191880d0b','archiveSHA256':'9ee5c4bb56463ef2dae929d5d9e5f9c875a85b2431c995b90f792d72852e1968'}
tracked={
'NATIVE-1200-FLOW':'9606f9a3ac745a465ae2f86674c20fd93165d764d0f52d1afaf2bbd9308ab611',
'NATIVE-1280x720-flow':'21ec0a703b8cdecca025a374fe63bfd646468f3e15b47d0c63f8fbae318e87aa',
'NATIVE-1200x760-exit-burst':'1a2b22fdbf7ac406da7fe028013e519b27d753d37308ac04987982c89b1d7719',
'NATIVE-1280x720-exit-burst':'47b33d8038662b8c5688484e1c430056de47c66b30aaecbbad159f2587595e52',
'NATIVE-1200x760-ordinary':'3097694bc112b5e3c4185af007b319d5ee9b187c0493926ffc51f25b9b9f1479',
'NATIVE-1200x760-launcher-original':'39b4257fbd1a1488773e209f14558f452e6e341f6994c8aa389e4363b8d6ce8a',
'NATIVE-1280x720-ordinary':'eb558a64087371ac19b1bcd4be6d1b071c39d0895e6ff347d8f705b0d1bf50ec',
'NATIVE-1280x720-launcher-original':'e20a43f0156346a052cddf4c979bf4099eec1282f0307b4f9ab4ade1b0201897'
}
lab={}
for name,t in tracked.items():
 raw=(d/name/'receipt.json').read_bytes()
 assert H(raw)==t
 o=json.loads(raw);c=o['case'];a=o['approval']; q=c['query'];k=a['case']
 b=fast if k=='exit'else base
 assert o['pass'] and c['pass'] and c['choice']==k and not c['pageErrors']
 assert a['archive']==p['archiveSHA256'] and a['closure']==p['closure'] and q==base['QUERY'].format(0 if k=='launcher-original'else 1)
 assert b['summarize'](c['native'],k)==c['check']
 assert c['actualQ']=={'status':206,'range':f"bytes 544167-567821/{a['qFullLength']}",'sha':a['qSHA']}
 assert c['roofRequests']==int(k!='launcher-original')
 assert len(c['requestFailures'])==len(c['knownRecoveryBeforeBegin'])
 lab[name]=dict(passNative=True,receipt=t,raster=a['viewport'],runner=a['runner'],query=q,controls=c['check'],
  trusted=[(x['id'],x['view'],x['seq'])for x in c['native']['events']],qRange=c['actualQ'],candidateRequests=c['roofRequests'],
  admittedSourceTimeouts=[dict(path=x['path'],range=x['range'],mode=x['mode'])for x in c['knownRecoveryBeforeBegin']],pageErrors=0)
held=(d/'NATIVE-1200x760-exit'/'receipt.json').read_bytes()
assert H(held)=='0f081b2129addcc4ef912081ea275b70be9de9396938b31ee4747aa6dfce15a5'and not json.loads(held)['pass']
print(json.dumps({'package':p,'cases':lab,'unchangedPriorExitHold':{'sha':H(held),'cause':'Real V stopped both treatments; the first returned Scenery sample came after the prelocked within-aperture interval. Not a qualifying case.'}},indent=2))
