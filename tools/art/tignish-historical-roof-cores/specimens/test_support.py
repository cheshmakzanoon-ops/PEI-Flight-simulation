from pathlib import Path
import unittest
import numpy as np
from scipy.spatial import cKDTree
from support import Topology,cell_check,choose,CONTINUOUS,WITNESS,GRID

class ClosedTopologyTests(unittest.TestCase):
 def setUp(self):self.g=Topology()
 def tearDown(self):self.g.close()
 def test_whole_square_is_not_four_corners(self):
  g=self.g
  # A top-edge inward notch cuts the middle of a square; four tested
  # corners of the cell are all strictly within the polygon.
  p=g.wkt('POLYGON ((-1 -1,1 -1,1 1,.30 1,.30 .25,.20 .25,.20 1,-1 1,-1 -1))')
  b=g.boundary(p);probe=g.points([[0,0],[.5,0],[.5,.5],[0,.5]])
  self.assertTrue(g.covers(p,probe))
  k=cKDTree(np.array([[x,y]for x in (0,.25,.5)for y in (0,.25,.5)]))
  self.assertEqual(cell_check(g,p,b,[],k,0,0),('own',None))
 def test_smaller_neighbor_in_entire_cell_is_still_conflict(self):
  g=self.g;p=g.wkt('POLYGON ((-2 -2,2 -2,2 2,-2 2,-2 -2))');b=g.boundary(p)
  other=g.wkt('POLYGON ((.10 .10,.15 .10,.15 .15,.10 .15,.10 .10))')
  k=cKDTree([[0,0],[.5,.5]])
  self.assertEqual(cell_check(g,p,b,[other],k,0,0),('neighbor',None))
 def test_density_and_quantized_sheet(self):
  g=self.g;p=g.wkt('POLYGON ((-2 -2,2 -2,2 2,-2 2,-2 -2))');b=g.boundary(p)
  self.assertLess(WITNESS+CONTINUOUS,.577)
  self.assertEqual(cell_check(g,p,b,[],cKDTree([[0,0]]),0,0),('density',None))
  kind,cert=cell_check(g,p,b,[],cKDTree([[.25,.25]]),0,0)
  self.assertEqual(kind,'valid');self.assertGreater(cert[0],.675)
 def test_fixed_dual_splits_no_less_width(self):
  a=np.array([[sx*(.6+.03*k),sz*.45]for sx in (-1,1)for sz in (-1,1)for k in range(8)])
  q=np.ones((10,6),bool)
  # One exact 5x3m allowed rectangle. A torn mandatory central tile
  # may not be rescued by choosing a secondary strip or shifting axes.
  picked,stats=choose(q,-5,-3,a,a)
  self.assertEqual(picked[1],(-5,5,-3,3));self.assertEqual(stats['qualifiedRectangles'],1)
  marked,stats=choose(q,-5,-3,a,a[a[:,0]<0])
  self.assertIsNone(marked);self.assertEqual(stats['fullyClosedRectangles'],1)
  q[5,3]=False
  self.assertIsNone(choose(q,-5,-3,a,a)[0])
  self.assertEqual(GRID,.50)
