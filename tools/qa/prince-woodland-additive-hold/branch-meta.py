#!/usr/bin/env python3
"""Independent five-template and copied native instance-byte custody for the detached Prince observer."""
import hashlib,json,math,struct,importlib.util
from pathlib import Path
import numpy as np
H=lambda x:hashlib.sha256(x).hexdigest()
s=importlib.util.spec_from_file_location('project',Path(__file__).with_name('independent-branch-projection.py'));P=importlib.util.module_from_spec(s);s.loader.exec_module(P)
class NativeArtCustody:
    def __init__(self,old13,geomarray):
        self.rows=old13['eligibleActualNativeListedSignedRows'];assert len(self.rows)==13
        self.programs=old13['exactStockCrownSource'];self.tri=[1888,1808,1762,1500]
        self.data={i:[np.zeros((12,k),dtype='<f4')for k in (3,4,2,1)]for i in range(4)}
        self.releaseDig=geomarray;self.shaders=None;self.lastAdvance=None;self.oldShade=None;self.markerVersion=None
    def check(self,state,i):
        aperture=i//2;companion=bool(i%2);assert state['aperture']==aperture and state['companion']==companion
        d0=state['distanceM'];ref=[120,240][aperture] if not companion else self.lastAdvance+5
        assert abs(ref-state['threshold'])<1e-9 and ref<=d0<=ref+5.5
        f=state['f'];o=state['origin'];assert abs(d0-math.hypot(f['x']-o['x'],f['z']-o['z']))<1e-12 and f['status']=='flying' and f['heading']==3*math.pi/2 and not f['bank'] and f['throttle']==.56
        if not companion:self.lastAdvance=d0
        assert state['matrixWorld']==[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1] and state['metric']=={'position':[-.5,.5,0,.5,.5,0,-.5,-.5,0,.5,-.5,0],'uv':[0,1,1,1,0,0,1,0],'index':[0,2,1,2,3,1]}
        assert state['seal'][:3]==self.programs and state['atlas']==[1024,512] and len(state['seal'])==10
        old=state['seal'][8:10];assert self.oldShade is None or old==self.oldShade
        self.oldShade=old;assert self.shaders is None or self.shaders==state['artPrograms'];self.shaders=state['artPrograms'];assert len(self.shaders)==2 and all(len(s)==64 for s in self.shaders)
        assert len(state['template'])==4
        for j,model in enumerate(state['template']):
            assert model['type']==j and model['triangles']==self.tri[j]
            assert model['dig']==[t['sha']for t in self.releaseDig[j]], 'one native normalized geometry stream slipped'
        regs=state['reg'];assert len(regs)==13 and len({s['slot']for s in regs})==13 and all(type(a['slot'])is int and 0<=a['slot']<state['original'] for a in regs)
        binding={j:[]for j in range(4)};admitted={};framespec={}
        for k,(x,s) in enumerate(zip(self.rows,regs,strict=True),1):
            row=x['rootAndUnmodifiedH_WFamilyTone'];assert s['id']==k and s['uid']==x['id'] and struct.pack('<7f',*s['tuple'])==struct.pack('<7f',*row)
            exact=[p['view']for p in x['registeredOriginalRootProjections']];xx,y,z,h,w,kind,t=row;kind=int(kind)
            true=math.dist(state['pose'],(xx,y+.63*h,z));xz=math.hypot(state['pose'][0]-xx,state['pose'][2]-z);wanted=aperture in exact
            assert s['expected']==wanted and abs(s['liveSlant']-true)<1e-9 and s['admitted']==(k!=11 and wanted and 50<true<90 and xz>50)
            if not s['admitted']: continue
            a=self.data[kind];ind=len(binding[kind]);a[0][ind]=[xx,y,z];a[1][ind]=[h,w,kind,t];a[2][ind]=P.spin_words(xx,z);a[3][ind]=[k]
            binding[kind].append(k);admitted[k]=row;framespec[k]={'shift':true,'horizontal':xz,'spin':a[2][ind].tolist()}
        exact=[binding[j]for j in range(4)];c=sum(len(exact[i])*self.tri[i]for i in range(4));got=state['binding'];assert got['ids']==exact and got['tris']==c and got['draws']==sum(bool(r)for r in exact)
        assert got['instances']==[[{'id':role,'root':self.data[j][0][k].tolist(),'shape':self.data[j][1][k].tolist(),'spin':self.data[j][2][k].tolist()}for k,role in enumerate(ids)]for j,ids in enumerate(exact)], 'actual live call local instance words changed'
        assert c<=21410<=23218 and 11 not in admitted and (0<len(admitted)<=12)
        assert state['newAttributeDigest']==[[H(a.tobytes())for a in self.data[j]]for j in range(4)], 'actual full typed buffers incl unused tails differ'
        fullVer=state['attributeVersions'];assert len(fullVer)==4 and all(len(u)==5 and type(u[0])is int and u[4]==len(exact[j])for j,u in enumerate(fullVer))
        return admitted,framespec
