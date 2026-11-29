"""Small independent-check tests for the locality and cutoff geometry."""
import unittest
from pathlib import Path
import numpy as np
from scipy.ndimage import binary_dilation
import score
class Geometry(unittest.TestCase):
 def test_exact_centroid_cells(self):
  n=score.N;s=n+1
  parent=np.arange(n*n)
  p=np.array([[i,0,j] for j in range(s) for i in range(s)],dtype=np.float32)
  ids=np.array([[s*j+i,s*j+i+1,s*(j+1)+i] for j in range(n) for i in range(n)],dtype=np.uint16)
  np.testing.assert_array_equal(score.parent_tags(p,ids),parent)
 def test_closed_frustum_and_conservative_mask(self):
  p=np.array([[-2,0,0,1],[0,1,0,1],[0,-1,0,1]],dtype=float)
  clip=score.clipped_poly(p)
  self.assertEqual(len(clip),4)
  self.assertAlmostEqual(float(clip[:,0].min()),-1)
  mask=score.raster((p,[[0,1,2]]));self.assertTrue(mask[:,0].any())
  self.assertFalse(mask[:,541:].any())
  bound=binary_dilation(mask,structure=np.ones((5,5),dtype=bool))
  self.assertFalse(bound[:,543:].any())
  self.assertGreater(bound[:,541:543].sum(),0)
 def test_prelock_byte_identity(self):
  self.assertEqual(score.PRELOCK,score.hash_(Path(score.__file__).with_name('MATCHED-PRELOCK.json').read_bytes()))
if __name__=='__main__':unittest.main()
