"""Deterministic Four-sample model, not an assertion of a specific GPU MSAA layout."""
import itertools
import unittest

import numpy as np

from endpoints import decode, decode_chart_and_band


def render(code, reverse, count):
    return tuple(255 * (((code >> k) & 1) ^ reverse) for k in range(count))


def arms(values, group_bits, old=(82, 148, 194, 255)):
    def compose(reverse, base):
        vals = [
            (old[:3] if x == 0 else render(x >> base, reverse, 3))
            for x in values
        ]
        a = [round(sum(v[i] for v in vals)/4) for i in range(3)] + [old[3]]
        return np.array([[a]], dtype=np.uint8)
    return [(compose(0, p),compose(1, p)) for p in range(0,group_bits,3)]


class RoleProof(unittest.TestCase):
    cells = tuple(range(1,61))
    alpha = np.array([[255]], dtype=np.uint8)

    def test_real_ambiguous_numeric_example_is_refused(self):
        # Averaging 17,21,21,21 was falsely a legal-looking ID20 in one encoder.
        self.assertEqual(round((17+21+21+21)/4),20)
        val, ok = decode(arms([17, 21, 21, 21],6), self.alpha, allowed=self.cells,bits=6)
        self.assertFalse(ok.item())
        self.assertEqual(val.item(),0)

    def test_full_exact_and_four_sample_pair_mixtures(self):
        for size in range(1,4):
            for a,b in itertools.combinations(range(0,61),2):
                val, ok = decode(arms([a]*size+[b]*(4-size),6),
                                 self.alpha, allowed=self.cells,bits=6)
                self.assertFalse(ok.item(), (size,a,b,val))
        for a in self.cells:
            val, ok = decode(arms([a]*4,6),self.alpha,allowed=self.cells,bits=6)
            self.assertTrue(ok.item())
            self.assertEqual(val.item(),a)

    def test_uncertainty_across_chart_and_band_is_separate(self):
        good = arms([17]*4,6)
        bad = arms([17,21,21,21],6)
        even = arms([2]*4,3)[0]
        mixed = arms([2,3,3,3],3)[0]
        for chart,width, expected in [(good,even,True),(bad,even,False),(good,mixed,False)]:
            c,w,okay = decode_chart_and_band(chart,width,self.alpha,self.cells,[1,2,3,4,5])
            self.assertEqual(okay.item(),expected)
            self.assertEqual((c.item(),w.item()),(17,2) if expected else (0,0))

    def test_unsigned_codes_no_role_and_padding_are_not_admitted(self):
        for id in [0,8,61,63]:
            x,r = decode(arms([id]*4,6),self.alpha,allowed=[1,2,3],bits=6)
            self.assertFalse(r.item())
        x,r = decode(arms([5]*4,2),self.alpha,allowed=[1,2,3],bits=2)
        self.assertFalse(r.item())
        with self.assertRaisesRegex(ValueError,"code roster"):
            decode(arms([2]*4,2),self.alpha,allowed=[2,2],bits=2)
        with self.assertRaisesRegex(ValueError,"code roster"):
            decode(arms([2]*4,2),self.alpha,allowed=[True],bits=2)

    def test_nonopaque_original_and_any_partial_marker_background_refused(self):
        clear = np.array([[190]], dtype=np.uint8)
        x, hit = decode(arms([17]*4,6,old=(9,33,70,190)),clear,
                        allowed=[17],bits=6)
        self.assertFalse(hit.item())
        for bg in itertools.product([0,127,255], repeat=3):
            for n in (0,1,2,3):
                x, hit = decode(arms([17]*n+[0]*(4-n),6,old=(*bg,255)),
                                self.alpha,allowed=[17],bits=6)
                self.assertFalse(hit.item())

    def test_alpha_and_arm_shape_are_global_vetoes(self):
        a,b=arms([2]*4,3)[0]
        b[:,:,3]=253
        with self.assertRaisesRegex(ValueError,"alpha"):
            decode([(a,b)],self.alpha,allowed=[2],bits=3)
        with self.assertRaisesRegex(ValueError,"shape"):
            decode([(a[:,:,:3],b)],self.alpha,allowed=[2],bits=3)


if __name__ == "__main__":
    unittest.main()
