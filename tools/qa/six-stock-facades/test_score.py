import unittest
import numpy as np
from score import support, choose, HEIGHT, WIDTH
class TestNativeGate(unittest.TestCase):
 def test_requires_same_house(self):
  ids=[f'q1200120/{n}'for n in (7,94,104,114,211,232)]
  self.assertFalse(choose(ids,{1,2,4,5,6},[[200]*6,[200]*6]))
  self.assertTrue(choose(ids,{1,2,3,5},[[200]*6,[200]*6]))
  self.assertFalse(choose(ids,{1,2,3,5},[[190]*6,[189]*6]))
 def test_compact_9x6_from_one_component(self):
  q=np.zeros((HEIGHT,WIDTH),bool);q[12:20,15:25]=True
  self.assertEqual(support(q),dict(largest=80,fill9x6=54))
  q[:]=False;q[22,10:300]=True;q[45:51,15:24]=True
  self.assertEqual(support(q),dict(largest=290,fill9x6=9))
if __name__=='__main__':unittest.main()
