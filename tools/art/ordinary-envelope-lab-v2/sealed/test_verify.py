import json
import tempfile
import unittest
from pathlib import Path
import numpy as np
from PIL import Image
from verify import ARMS,CROPS,HEIGHT,WIDTH,assess

class VerifyTest(unittest.TestCase):
    def setUp(self):
        self.d=tempfile.TemporaryDirectory()
        self.p=Path(self.d.name)
        eye=[0.,27.,-86.]
        b={'projection':list(range(16)),'viewMatrix':list(range(16)),'modelMatrix':list(range(16)),
           'eye':eye,'crop':CROPS['near'],'metresPerPixelAtAim':.127,'drawCalls':3,'triangles':50,
           'eligibleTriangles':[[[700,320],[805,320],[700,394]]]*28,
           'raster':{'DPR':1,'samples':4},'subjects':[{'key':'house','rect':[700,320,804,393]}]}
        self.ledger={s:dict(b,arm=s,gain=g,view='near',lane='zero-carrier' if s=='inactive' else 'shared-role-carrier') for s,g in zip(ARMS,[None,0,1,1,1,None],strict=True)}
        self.commit()
        self.old=np.full((HEIGHT,WIDTH,4),255,dtype=np.uint8)
        self.new=self.old.copy(); self.new[350,720,0]=240
        for a in ARMS:self.put(a,self.new if a in ('active','repeat') else self.old)
    def tearDown(self):self.d.cleanup()
    def commit(self):(self.p/'reports.json').write_text(json.dumps({'near':self.ledger}))
    def put(self,arm,px):Image.fromarray(px).save(self.p/f'near-{arm}.png')
    def test_matched_source_crop(self):
        r=assess(self.p,['near'])
        self.assertEqual(r['near']['wholeCanvasRgbGt2'],1)
        with Image.open(self.p/'near-pair-1x.png') as i:self.assertEqual(i.size,(1231,191))
    def test_reject_false_neutral_and_exterior(self):
        self.put('zero',self.new)
        with self.assertRaisesRegex(ValueError,'zero/inactive/restore'):assess(self.p,['near'])
        self.put('zero',self.old)
        self.new[0,0,1]=240
        self.put('active',self.new);self.put('repeat',self.new)
        with self.assertRaisesRegex(ValueError,'outside'):assess(self.p,['near'])
    def test_reject_changed_camera_or_repeat(self):
        self.ledger['repeat']['eye']=[0,1,2];self.commit()
        with self.assertRaisesRegex(ValueError,'renderer changed'):assess(self.p,['near'])
        self.ledger['repeat']['eye']=self.ledger['original']['eye'];self.commit()
        self.put('repeat',self.old)
        with self.assertRaisesRegex(ValueError,'repeat differs'):assess(self.p,['near'])
