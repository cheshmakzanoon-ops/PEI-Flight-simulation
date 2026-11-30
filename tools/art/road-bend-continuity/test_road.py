import random
import unittest
from audit import wedge, cross, dot, sub
from occlusion import area, uncovered

class Road(unittest.TestCase):
    def test_mirrored_turns(self):
        for side in (-1,1):
            g=wedge((-20,0),(0,0),(0,20*side),4)
            self.assertAlmostEqual(g['turnDegrees'],side*90)
            self.assertAlmostEqual(g['area'],8)
            self.assertLess(cross(*g['outerOffsets']),0)
            mid=tuple(sum(v)/3 for v in zip(*g['outerOffsets']))
            self.assertGreater(mid[0],0)
            self.assertLess(mid[1]*side,0)

    def test_random_bevel(self):
        r=random.Random(987541)
        for _ in range(800):
            q,w=r.uniform(-8,5),r.uniform(2,6.4)
            a,b,c=(-18,0),(0,0),(q,r.choice([-1,1])*r.uniform(0.5,25))
            g=wedge(a,b,c,w)
            self.assertAlmostEqual(area([b,*g['outerOffsets']]),g['area'])
            self.assertAlmostEqual(g['edgeOpening']**2, sum(x*x for x in sub(*g['outerOffsets'])))
        self.assertIsNone(wedge((-.01,0),(0,0),(4,-3),4))
        self.assertIsNone(wedge((-1,0),(0,0),(4,0),4))

    def test_clip(self):
        square=[(-2,-2),(2,-2),(2,2),(-2,2)]
        cutter=[(-1,-1),(1,-1),(1,1),(-1,1)]
        self.assertAlmostEqual(sum(map(area,uncovered(square,cutter))),12)
        self.assertEqual(uncovered(cutter,square),[])
        self.assertAlmostEqual(sum(map(area,uncovered(square,[(3,0),(4,0),(4,1),(3,1)]))),16)
        self.assertAlmostEqual(sum(map(area,uncovered(square,[(2,-2),(3,-2),(3,2),(2,2)]))),16)
        self.assertAlmostEqual(sum(map(area,uncovered(square,[(0,-2),(3,-2),(3,2),(0,2)]))),8)

if __name__=='__main__':unittest.main()
