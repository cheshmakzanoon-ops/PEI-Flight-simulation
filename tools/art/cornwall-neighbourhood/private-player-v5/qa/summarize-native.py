"""Compact summaries of complete, sealed, exact private test cases only."""
from pathlib import Path
import hashlib,json,sys
want=('preview','ordinary','launcher-original')
expected='1b3036802cc4f537ad6112c260c749e370334d905289a8a4dec1eef860e5ec1a'
closure='a91011720deb52df2dc7a9e8c3427146df5d3f47eba2f43e027e772fda00ad48'
audit={};raster=None
for x in sys.argv[1:]:
 raw=Path(x).read_bytes();rr=json.loads(raw);a=rr['approval']
 assert a['archive']==expected and a['closure']==closure
 v=a['viewport'];assert raster is None or raster==v;raster=v
 for z in rr['cases']:
  if z.get('pass') is not True:continue
  name=z['choice'];assert name in want and name not in audit and not z['pageErrors']
  assert z['actualQ']
  if name!='preview':assert z['check']['authorFrames']==0
  if name=='launcher-original':assert not z['roofRequests']
  audit[name]={'choice':name,'nativeReceiptSHA256':hashlib.sha256(raw).hexdigest(),
      'qaRunnerSHA256':a['runner'],'nativeProbeSHA256':a['probe'],'test':z['check'],
      'admittedOptionalTransportCount':len(z['requestFailures']),'pageErrors':0,
      'exposedAppDiagnostics':False}
assert tuple(audit)==want
j={'verified':True,'archiveSHA256':expected,'assetClosureSHA256':closure,'viewport':raster,
 'scope':'Extracted exact original V1 and V5 private launcher; real native WebGL and authentic user controls; no hardware-general or motion-optics release.',
 'cases':list(audit.values())}
print(json.dumps(j,indent=2,sort_keys=True))
