"""Deterministic synthetic ranges only. No network or survey is opened."""
import io
import unittest
from bounded_reader import BodyBudget, ExactRangeReader, plan_node_union


class TestExactRangeReader(unittest.TestCase):
    def test_preflight_unions_only_overlapping_or_adjacent_node_bodies(self):
        ranges=[(49,10),(12,8),(8,5),(8,2),(25,10),(35,12)]
        result=plan_node_union(60,ranges)
        self.assertEqual(result,((8,20),(25,47),(49,59)))
        self.assertEqual(sum(b-a for a,b in result),44)
        self.assertEqual(plan_node_union(20,[]),())
        for bad in [(-1,3),(0,0),(8,20),(4,1.2)]:
            with self.assertRaises(ValueError):
                plan_node_union(20,[bad])

    def test_sparse_decoder_calls_do_not_fetch_aligned_holes(self):
        sample = bytes(range(100))
        seen = []
        def fetch(a,b):
            seen.append((a,b))
            return sample[a:b]
        budget = BodyBudget(12, already_read=4)
        r = ExactRangeReader(100, budget, fetch, prefix=sample[:4])
        r.seek(2)
        self.assertEqual(r.read(5), sample[2:7])
        r.seek(5)
        self.assertEqual(r.read(6), sample[5:11])
        r.seek(2)
        self.assertEqual(r.read(9), sample[2:11])
        self.assertEqual(seen, [(4,7),(7,11)])
        self.assertEqual(budget.used, 11)
        self.assertEqual([(x,n) for x,n,_ in r.receipt], [(0,4),(4,3),(7,4)])

    def test_entire_read_denied_before_any_new_bytes_across_objects(self):
        budget = BodyBudget(10, already_read=0)
        seen = []
        def fetch(a,b):
            seen.append((a,b))
            return bytes(b-a)
        a = ExactRangeReader(40,budget,fetch)
        b = ExactRangeReader(40,budget,fetch)
        a.seek(10)
        a.read(6)
        b.seek(26)
        with self.assertRaises(OSError):
            b.read(5)
        self.assertEqual(seen, [(10,16)])
        self.assertEqual(b.tell(),26)
        self.assertEqual(a.tell(),16)
        self.assertEqual(budget.used,6)

    def test_rejects_short_response_and_cannot_refund_budget(self):
        budget = BodyBudget(6)
        a = ExactRangeReader(99,budget,lambda *_: b"ab")
        with self.assertRaises(OSError):
            a.read(4)
        self.assertEqual(a.tell(),0)
        self.assertEqual(a.receipt,())
        self.assertEqual(budget.used,4)

    def test_fills_multiple_untouched_gaps_in_exact_order(self):
        seen = []
        src = bytes(range(35))
        def fetch(a,b):
            seen.append((a,b))
            return src[a:b]
        r=ExactRangeReader(35,BodyBudget(20),fetch)
        r.seek(5); self.assertEqual(r.read(3),src[5:8])
        r.seek(12); self.assertEqual(r.read(2),src[12:14])
        r.seek(3); self.assertEqual(r.read(14),src[3:17])
        self.assertEqual(seen,[(5,8),(12,14),(3,5),(8,12),(14,17)])
        r.seek(-2,io.SEEK_END)
        dest=bytearray([91]*6)
        self.assertEqual(r.readinto(dest),2)
        self.assertEqual(dest[:2],src[-2:])
        self.assertEqual(r.read(1),b"")
        with self.assertRaises(ValueError):
            r.read()
        r.close()
        with self.assertRaises(ValueError):
            r.read(1)


if __name__ == "__main__":
    unittest.main()
