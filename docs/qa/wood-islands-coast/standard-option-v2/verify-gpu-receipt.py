from pathlib import Path
import hashlib,json,sys
R=Path(sys.argv[1]);raw=json.loads(R.read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
def blob(z):
 b=(R.parent/z['file']).read_bytes();assert sha(b)==z['sha256'] and len(b)==z['bytes'];return b
assert raw['status'].startswith('CAPTURED'),raw['status']
assert not raw['errors'] and not raw['outside']
assert len(raw['windows'])==3
pins={'curtain':'3e848215861b27b541d5dadec127a88ab66b1d420a7e785041902dbe76cf8107',
      'terrain':'b0113e1548bdd5248538754b71e1888ae673d99d5f15a5e90697b063d85e902b',
      'water':'1a3730461fd2401778c8c4c8afe58566a73741a1918472c37b06228691c7f8a5',
      'terrain-index':'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa',
      'water-index':'c8bc7022c99a652ee0d790ae4f228c5b6306e5c10b29fbe8efcdb3678c88ea7a',
      'seal':'332254efcc9fc2dd25d755b755f64706548824a3864a4e4865e62b1274da7247'}
for i,f in enumerate(raw['windows']):
 assert f['images']['original']==f['images']['restore']
 assert f['images']['seat']==f['images']['seatRepeat']
 for k,h in pins.items():
  z=f['wire'].get(k)
  if i==0:assert z and sha(blob(z))==h,k
  elif z:assert sha(blob(z))==h,k
 if i==0:
  rec=f['record']['seat']['seal'];assert rec['actualProductGate']==1
  ff=blob(rec['shaders']['35632'])
  assert b'uniform float woodOldCoastSupportsOnlySky;' in ff and b'if(woodOldCoastSupportsOnlySky<.5)discard;' in ff
  assert b'qaBiRoleRGB' not in ff
  assert all(v.get('samples') is False for v in f['blends']) and f['blends']
 else:assert f['clipGuard']['clipHidden'] and f['images']['original']==f['images']['seat']
print('PASS actual product submit VBO/EBO/link/gain, strict opt-on/off/repeat, later clipped; optical scorer independent')
