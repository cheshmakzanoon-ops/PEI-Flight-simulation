import unittest
import numpy as np
from footprint import covered_by_triangle,silhouette

class Support(unittest.TestCase):
    def test_thin_tip_outside_every_center(self):
        first=np.array([[.95,.15],[3.8,.23],[3.8,.29]])
        # Neither the marked pixel nor its neighbors has a center in the sliver.
        self.assertTrue(covered_by_triangle([first],[[0,0]])[0])
        self.assertFalse(covered_by_triangle([first],[[0,1]])[0])

    def test_aabb_overlap_is_insufficient(self):
        first=[[0,0],[4,0],[0,4]]
        assert covered_by_triangle([first],[[3,3],[0,0],[2,1]]).tolist()==[False,True,True]

    def test_same_support_if_reordered_and_degenerate_empty(self):
        t=[[0,0],[1.4,0],[0,1.4]]
        p=[[0,0],[1,0],[0,1],[1,1]]
        self.assertTrue(np.array_equal(covered_by_triangle([t],p),covered_by_triangle([t[::-1]],p)))
        self.assertFalse(covered_by_triangle([[[1,1],[1,1],[2,2]]],p).any())

    def test_near_plane_crossing_keeps_a_polygon_in_raster(self):
        M=np.eye(4).reshape(-1).tolist()
        t=np.array([[[-.5,.1,0],[.5,.1,0],[0,-.2,-2]]])
        out=silhouette(M,M,t,1200,760)
        self.assertEqual(len(out),2)
        self.assertTrue(covered_by_triangle(out,[[600,380]])[0])

if __name__=='__main__':unittest.main()
