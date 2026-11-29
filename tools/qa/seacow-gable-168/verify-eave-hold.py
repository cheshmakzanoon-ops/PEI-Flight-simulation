#!/usr/bin/env python3
"""Check the published aggregate decision; intentionally cannot reopen historical point returns."""
from decimal import Decimal
from pathlib import Path
import argparse
import json

BASE = Path(__file__).resolve().parents[3]
DEFAULT = BASE / "docs/qa/seacow-gable-168/eave-hold.json"
PINNED_GATE = {
    "globalOccupiedBinsMin": 24, "edgeOccupiedBinsMin": 5, "edgeTwoMetreBlockMin": 3,
    "edgeAtLeastOneOccupiedBinCenteredInEachHalf": True, "eachCreaseEndSideOccupiedBinsMin": 2,
    "globalMedianAbsMMax": ".18", "globalP90AbsMMax": ".38", "globalMedianSignedAbsMMax": ".15",
    "edgeMedianAbsMMax": ".25", "edgeP90AbsMMax": ".50", "eachEndP90AbsMMax": ".45",
    "eachEndPerBinAbsMMax": ".55", "eachComparatorGlobalP90ReductionMinM": ".25",
    "eachComparatorGlobalP90RelativeReductionMin": ".35",
    "nativePacketVsImmutableMathematicalSurfaceMMax": ".002",
}
PINNED_HOLD = "HOLD; historical roof remains a detached art study"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def reading(x):
    require(set(x) == {"medianSignedM", "medianAbsM", "P90AbsM"}, "unexpected error fields")
    s, m, p = (x[k] for k in ("medianSignedM", "medianAbsM", "P90AbsM"))
    require(all(isinstance(v, Decimal) and v.is_finite() for v in (s, m, p)), "nonfinite summary")
    require(0 <= abs(s) <= m <= p, "inconsistent archived quantiles")
    return s, m, p


def count(n):
    require(type(n) is int and 0 <= n <= 10000, "invalid count")
    return n


def score(doc):
    require(doc["schema"] == "pei-seacow-historical-eave-aggregate-1", "unknown aggregate schema")
    require(doc["immutableInternalProtocolSHA256"] ==
            "a99e4646f686e5ad9f177dc171be0aac0693ea6c47841c0946b142c9e69d1539", "protocol changed")
    gate = {k: Decimal(v) if isinstance(v, str) else v for k, v in PINNED_GATE.items()}
    require(gate == doc["gate"], "frozen acceptance gates were changed")
    cache = doc["authenticatedLocalCoverage"]
    require(cache["complete"] is True and cache["closedTwoMetreQueriesByEdge"] ==
            cache["completeQueriesByEdge"] == [6, 6, 6, 6], "the fixed original coverage is incomplete")
    require(cache["intersectingOriginalPackedNodes"] == 4 and cache["wireBytesPreviouslyRead"] ==
            3208217 and cache["wireBytesAdded"] == 0 and cache["originalStudyMaxWireBytes"] == 8000000,
            "historic original cache scope changed")
    require(doc["eligibility"]["sameHistoricalAcquisitionAsInterior"] is True and
            doc["eligibility"]["inwardStripM"] == [Decimal(".15"), Decimal(".40")] and
            doc["eligibility"]["oldHalfMetreSlotsExcluded"] == 217, "the archived source scope changed")
    r = doc["aggregateNativePacketToLockedAnalyticMaxM"]
    require(0 <= r <= gate["nativePacketVsImmutableMathematicalSurfaceMMax"], "incompatible game mesh")
    total = count(doc["occupiedTangentBins"])
    require(total <= count(doc["distinctEligiblePulses"]), "more occupied bins than pulses")
    earlier = doc["allRim"]
    gs, gm, gp = reading(earlier["immutablePacket"])
    reading(earlier["literalStockUnshifted"])
    failures = []

    def need(ok, tag):
        if not ok:
            failures.append(tag)

    need(total >= gate["globalOccupiedBinsMin"], "total occupied tangent bins")
    need(gm <= gate["globalMedianAbsMMax"], "global median absolute error")
    need(gp <= gate["globalP90AbsMMax"], "global P90 absolute error")
    need(abs(gs) <= gate["globalMedianSignedAbsMMax"], "global signed bias")
    for comparator in ("authorAlignedLiteralStock", "authorOnlyFlat"):
        _, _, pp = reading(earlier[comparator])
        need(pp - gp >= gate["eachComparatorGlobalP90ReductionMinM"] and
             gp <= pp * (1 - gate["eachComparatorGlobalP90RelativeReductionMin"]),
             comparator + " P90 improvement")

    edges = doc["edges"]
    ends = doc["ends"]
    require([v["edge"] for v in edges] == [0, 1, 2, 3] and
            [v["edge"] for v in ends] == [1, 3], "wrong edge or fixed crest-end roster")
    require(sum(count(e["bins"]) for e in edges) == total, "aggregate bin count mismatch")
    for e in edges:
        side = e["edge"]
        n, blocks = count(e["bins"]), count(e["blocks"])
        hs = list(map(count, e["binsInPerimeterHalves"]))
        require(len(hs) == 2 and sum(hs) == n and blocks <= min(n, 6), "inconsistent edge coverage")
        _, em, ep = reading(e["frozenRoof"])
        need(n >= gate["edgeOccupiedBinsMin"], f"edge {side} occupied tangent bins")
        need(blocks >= gate["edgeTwoMetreBlockMin"], f"edge {side} two metre blocks")
        need(all(hs), f"edge {side} both perimeter halves")
        need(em <= gate["edgeMedianAbsMMax"], f"edge {side} median absolute error")
        need(ep <= gate["edgeP90AbsMMax"], f"edge {side} P90 absolute error")
        for q in ends:
            if q["edge"] != side:
                continue
            v = list(map(count, q["occupiedBinsBySignedSide"]))
            require(len(v) == 2 and sum(v) <= n, "end-side counts exceed edge counts")
            for k, slots in zip((-1, 1), v):
                need(slots >= gate["eachCreaseEndSideOccupiedBinsMin"],
                     f"edge {side} end side {k} occupied bins")
            # Tiny endpoint data are not public. This attested aggregate flag
            # is sanity-checked only; the HOLD is forced without relying on it.
            require(q["auditedErrorBoundsWithinLimit"] is True, "unexpected end-side numerical-bound status")
    require(bool(failures) and failures == doc["failedGates"] and doc["decision"] == PINNED_HOLD,
            "reported decision does not follow the exact frozen aggregate gates")
    return total, gp, failures


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("aggregate", nargs="?", type=Path, default=DEFAULT)
    a = cli.parse_args()
    with a.aggregate.open("rb") as f:
        blob = f.read(12001)
    require(len(blob) < 12001, "unexpected aggregate size")
    total, p90, fails = score(json.loads(blob, parse_float=Decimal))
    print(f"HOLD, {total} occupied slots, {p90:.3f} m rim P90 (limit 0.380 m).")
    print("Failed gates: " + "; ".join(fails))


if __name__ == "__main__":
    run()
