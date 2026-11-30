import unittest
import numpy as np
from score import LAYOUT,PALETTE,endpoint,target_plan,band_points,air_bound
class OldScope(unittest.TestCase):
 def test_original_opposed_endpoint_and_unresolved_mask(self):
  a=np.zeros((*LAYOUT,4),dtype=np.uint8);b=a.copy()
  a[4,9,:3]=PALETTE[1];b[4,9,:3]=PALETTE[6]
  a[5,9,:3]=PALETTE[1];b[5,9,:3]=PALETTE[7]
  out=endpoint(a,b);self.assertEqual(out[4,9],1);self.assertEqual(out[5,9],0)
 def test_bands_are_same_exact_base_plane_and_not_a_second_mesh(self):
  p=np.array([[0,3,0,1],[0,25,0,1],[48,25,0,1],[0,3,0,1],[48,25,0,1],[48,4,0,1]],dtype=np.float64)
  stone=band_points(p,1.1,3.65);brick=band_points(p,6.,15.)
  self.assertEqual(list(stone[:,0]),list(p[:,0]));self.assertEqual(list(brick[:,2]),list(p[:,2]))
  self.assertTrue(stone[:,1].max()<brick[:,1].min())
 def test_full_closed_stricter_than_physical_any(self):
  p=np.array([[-.5,-.5,0,1],[.5,-.5,0,1],[-.5,.5,0,1]])
  I=np.eye(4);a,b,d=target_plan(I,I,I,p,[(0,3,1)])
  self.assertGreater(a[0].sum(),b[0].sum());self.assertAlmostEqual(d[b[0]].min(),1.,places=11)
 def test_unknown_transparent_cannot_be_certified_as_a_scene_peer(self):
  with self.assertRaises(AssertionError):
   air_bound(np.eye(4),np.eye(4),[{'role':'peer','safeBox':[-1,-1,-1,1,1,1]}])
if __name__=='__main__':unittest.main()
