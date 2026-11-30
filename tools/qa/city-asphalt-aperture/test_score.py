import unittest
import numpy as np
from score import connected,radial_clip,target_plan,WIDTH,HEIGHT
class ExactStreetProof(unittest.TestCase):
 def test_compact_same_component(self):
  a=np.zeros((HEIGHT,WIDTH),bool)
  a[240:270,320:340]=True
  self.assertEqual(connected(a),dict(largest=600,box5x12=60))
  a[:]=False;a[40,108:710]=True;a[120:125,108:120]=True
  self.assertEqual(connected(a),dict(largest=602,box5x12=12))
 def test_horizontal_circle_does_not_depend_on_grades(self):
  p=np.array([[421,1800,0,1],[440,2000,0,1],[429,2400,16,1]],dtype=float)
  a=radial_clip(p,[0,100,0],425.)
  b=radial_clip(p,[0,999,-0.],425.,True)
  self.assertGreaterEqual(len(a),3);self.assertGreaterEqual(len(b),3)
  self.assertLess(float(np.max(np.linalg.norm(a[:,[0,2]],axis=1))),425.06)
  self.assertLess(float(np.max(np.linalg.norm(b[:,[0,2]],axis=1))),425.)
 def test_outside_horizontally(self):
  p=np.array([[431,1,4,1],[460,1,21,1],[470,1,32,1]],dtype=float)
  self.assertEqual(len(radial_clip(p,[0,1,0],425.)),0)
 def test_frustum_pixel_conservative_outer_contains_inner(self):
  x=np.array([[-.7,-.5,0,1],[.7,-.5,0,1],[.9,.4,0,1]])
  i=np.eye(4)
  a,b,_=target_plan(i,i,i,x,[(0,3,1)],eye=[0,0,0],definite=True)
  self.assertTrue(b[0].any())
  self.assertFalse((b&~a).any())
if __name__=='__main__':unittest.main()
