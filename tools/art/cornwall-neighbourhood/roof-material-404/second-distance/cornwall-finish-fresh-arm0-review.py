"""First exact original scope, and predict attached ES300 variant by literal component insertions. Never activates."""
from pathlib import Path
import hashlib,json,sys,re,gzip,base64
import numpy as np
D,R,O,C,F=map(Path,sys.argv[1:]); H=lambda b:hashlib.sha256(b).hexdigest()
p=D/'CORNWALL-ROOF-NATIVE-0'/'CORNWALL-STOCK-SEALED.json'
raw=p.read_bytes(); assert H(raw)=='c5a9409d54894b924197bea0312a12df7b55b8d5d711057c140604dab6a7ee2f'
d=json.loads(raw); assert d['arm']==0 and not d['complete'] and d['awaitingIndependentCornwall'] and not d['stages'] and d['errors']==d['failedRequests']==[]
for k,fn in [('source','SOURCE.sha256'),('build','BUILD.sha256'),('observer','cornwall-roof-native.py')]:
 f=D/fn; assert H(f.read_bytes())==d[k]
 if k=='observer':continue
 for line in f.read_text().splitlines():
  h,n=line.split('  ',1)
  assert (D/n).resolve().is_relative_to(D) and H((D/n).read_bytes())==h
assert d['trustedInput']==[[k,True,False]for k in ['start','KeyV','KeyV','KeyV','KeyP']]
assert d['dispatch']['mode']=='dispatch' and d['dispatch']['ready'] and d['dispatch']['route']=='cornwall-roof-low'
s=d['neutral'];pose=s['pose']; sz=d['paused']
assert s['arm']==0 and s['exact'] and sz['ready'] and sz['cameraSettled'] and sz['error'] is None
assert pose==json.loads(d['seal']['pose'])=={k:sz[k]for k in pose} and s['finger']==d['seal']['pose']
assert pose['route']=='cornwall-roof-low' and pose['mode']=='paused' and pose['view']==3 and pose['status']=='flying'
assert 220<=pose['d']<228 and pose['y']-pose['ground']>60 and pose['t']>0 and pose['groundEpoch']==1
views=[]
for k in ('original','restore'):
 q=s[k]; b=gzip.decompress((p.parent/q['raw']).read_bytes())
 assert len(b)==3648000 and H(b)==q['sha256'] and b[3::4]==b'\xff'*912000
 assert q['raster']==[1200,760,1200,760,1] and q['format']==[8,8,8,8,24,4]
 views.append(b)
assert views[0]==views[1] and s['original']['trace']==s['restore']['trace']
x=d['seal'];assert x['seal']==H(json.dumps([x['context'],0,x['pose'],H(base64.b64encode(views[0]))],separators=(',',':')).encode())
assert x['context']=='1a15d65e-0f17-4789-b176-233fee95e299' and x['seal']=='6cd586b01009ae19c6a58a18eb162440545bc3b00626bbdb264774da2ea30fff'
F0,F1=d['stockPeers']['frames']; assert not d['stockPeers']['error'] and F0==F1 and F0['readFbo']==0
assert F0['actualPixels']==[1200,760,1200,760,1] and F0['format']==[8,8,8,8,24,4]
queue=F0['queue']; ar=[z['tuple']for z in queue]
assert len(queue)==s['original']['nativeCalls'] and ar==s['original']['trace']
assert all(z['vao']>0 and z['program']>0 and len(z['shader'])==2 and all(y['sha256'] for y in z['shader'])for z in queue)
[(ordinal,owner)]=[(i,z)for i,z in enumerate(queue)if z.get('role')=='cornwall']
assert owner['tuple']==[0,4,0,31812] and owner['ebo'] is None and owner['gain'] is None and owner['samplers']=={}
st=owner['state']; assert st['depth']==[True,True,515] and st['color']==[True]*4 and st['viewport']==[0,0,1200,760]
assert st['cull'] is None and st['polygon'] is None and st['scissor'] is None and st['blend'] is None and not st['stencil'] and not st['alphaCoverage']
m=s['meta']; assert m==json.loads((D/'src/render/cornwall-fit/geometry-index.json').read_bytes())
assert m['oldRows']==m['newRows']==31812 and m['cap']==[24066,24078]
mark=bytearray(31812);mark[24066:24078]=b'\x01'*12;assert H(mark)==m['markSHA']
off=json.loads((R/'CORNWALL-404-ORIGINAL-ROLE.json').read_bytes())['originalStock']
assert all(v['count']==31812 for v in off['attrs'].values())
assert off['attrs']['uv']['historical']==m['lane']['uv']['stock']
assert set(m['lane'])==set(owner['attrs'])==set(owner['binding'])==set(off['attrs'])
assert len({z['key'][0]for z in owner['binding'].values()})==6
for k, a in m['lane'].items():
 r=off['attrs'][k]; s0=owner['binding'][k]; b0=owner['attrs'][k][1]
 typ,px=(5121,1) if a['u8'] else (5126,4)
 assert a['stock']==a['fitted']==s0['sha256']==r['historical'] and a['size']==r['item']
 assert len(b0)==1 and b0[0]=={'enable':True,'abi':[a['size'],typ,False,False,0,px*a['size'],0],'key':s0['key']}
 assert s0['bytes']==31812*px*a['size']
actual=owner['uniforms'];f32=lambda x:np.asarray(x,'f4').tolist()
assert actual==dict(modelMatrix=f32(m['liveModel']),projectionMatrix=f32(pose['projection']),viewMatrix=f32(pose['inverse']),cameraPosition=f32(pose['eye']))
rs=(D/'src/render/cornwall-fit/finish.ts').read_bytes(); assert H(rs)=='59ee2979210c3bd24ee17174fab1649272ac3b025ee9cfbc40d091c8ca376099'
t=owner['expanded'];V=t['V'].encode();G=t['F'].encode()
assert {s['type']:s['sha256']for s in owner['shader']}=={35633:H(V),35632:H(G)}
assert V.startswith(b'#version 300 es') and G.startswith(b'#version 300 es') and b'gl_FragDepth' in G and b'logDepthBufFC' in G
scope=b'varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;'
vertex=b'void main(){vec4 p=modelMatrix*vec4(position,1.);'
end=b' }else{c*=1.-.11*fine*band(uv2d.x*1.8,.0,.17);}'
source=lambda needle,text:next(iter(re.findall(needle,text)),None)
patch=source(rb'const mw=\x60([^\x60]+)\x60;',rs);assert patch and len(patch)>500
def replace_once(txt,a,b):
 assert txt.count(a)==1
 return txt.replace(a,b)
vnew=replace_once(replace_once(V,scope,scope+b'\n attribute float cwRoofMark;flat out float cwRoofSurface;\n'),vertex,
   b'void main(){cwRoofSurface=cwRoofMark;vec4 p=modelMatrix*vec4(position,1.);')
fnew=replace_once(replace_once(G,scope,scope+b'\n uniform float cwRoofGain;flat in float cwRoofSurface;\n'),end,end+b'\n'+patch)
assert b'cwRoofGain==1.&&cwRoofSurface>.5&&roof==1.&&facade==0.' in patch
(R/'CORNWALL-404-ARM0-EXPECTED.vert').write_bytes(vnew);(R/'CORNWALL-404-ARM0-EXPECTED.frag').write_bytes(fnew)
expected=dict(stockNativeV=H(V),stockNativeF=H(G),expectedMaterialNativeV=H(vnew),expectedMaterialNativeF=H(fnew),shaderSource=H(rs))
(R/'CORNWALL-404-ARM0-FRESH-LINKED-EXPECTATION.json').write_text(json.dumps(expected,indent=2)+'\n')
assert json.loads((R/'CORNWALL-404-FRESH-LINKED-EXPECTATION.json').read_bytes())==expected
print('linked',expected)
# The numerical engine independently verifies the previous moving-only sources
# and typed geometry once, then does not execute old results or consume any art.
header=(R/'actual-cornwall-corrected-aperture.py').read_text().split('\nstages=[]\n')[0]
g={}
savev=sys.argv;sys.argv=[savev[0],str(O),str(C),str(F),str(R/'unused-output.json')]
try:exec(compile(header,'independent-common','exec'),g)
finally:sys.argv=savev
mat=g['mat']; bP,bV=mat(pose['projection']),mat(pose['inverse']); nP,nV=mat(actual['projectionMatrix']),mat(actual['viewMatrix'])
proj=lambda a,M=None:g['clips'](a,M,bP,bV,nP,nV)
cc=proj(g['A'][404][0],g['M']);bx=g['bounds'](cc);rec=g['zslice']; metric=g['metric']
o=rec(cc,bx);ii=rec(cc,bx,True)
aa=rec(proj(g['adj'],g['M']),bx)
near=[rec(proj(z[4],g['M']),bx)for i,z in g['A'].items()if i!=404]
peers=np.minimum.reduce([aa]+near)
fl=rec(proj(g['floor']),bx)
wood=rec(proj(g['crowns'](np.asarray(pose['eye']))),bx)
plane=rec(proj(g['air'](pose,220)),bx)
closed=np.isfinite(o); h=metric(closed,bx)
strict=np.isfinite(ii)&(ii+2/16777215.<np.minimum.reduce([peers,fl,wood,plane,rec(proj(g['A'][404][2],g['M']),bx)]))
over=metric(closed&np.isfinite(peers),bx)
rawInfo=dict(outer=h,pureStockModel=metric(strict,bx),allClosedOldBuildingOverlap=over)
assert h['pixels']>1000 and rawInfo['pureStockModel']['pixels']>400 and over['pixels']==0
# A future active audit can reproduce an exterior veto, not assert native opposed ownership.
big=np.zeros((760,1200),bool);big[bx[1]:bx[3],bx[0]:bx[2]]=closed
np.save(R/'CORNWALL-404-ARM0-FRESH-CAP-MASK.npy',big,allow_pickle=False)
proof=dict(receipt=H(raw),context=x['context'],seal=x['seal'],slot=ordinal,realNativeOldDraws=len(queue),
    arm=0,stockRaw=H(views[0]),stockGLABI=True,sixLanes=m['lane'],aperture=rawInfo,shader=expected,
    scope='Fresh genuine old-only, full recorded peers. Geometry/camera capacity rather than actual pure marker/HTML coverage. Any gain only same-context exact raw gain-zero and restoration first, then positive same exact four-cap scope.')
(R/'CORNWALL-404-ARM0-FRESH-STOCK-CHECK.json').write_text(json.dumps(proof,indent=2)+'\n')
print('stock',proof['stockRaw'],rawInfo,ordinal,len(queue))
