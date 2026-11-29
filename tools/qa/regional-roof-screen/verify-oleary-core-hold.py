#!/usr/bin/env python3
"""Verify the immutable archived decision from aggregate fields only. No networking or raw source interface."""
from pathlib import Path
import argparse
import json

ROOT = Path(__file__).resolve().parents[3]
PIN = {
    "authorMinimumBins": 96, "authorOccupancyMinimumFraction": .30, "authorEachPlaneClassBinsMinimum": 12,
    "authorP90AbsoluteMMax": .35, "heldMinimumBins": 72, "heldEachStripBinsMinimum": 18, "heldEachStripOccupancyMinimumFraction": .25,
    "heldEachPlaneAcrossStripsBinsMinimum": 12, "heldEachRequiredStripPerPlaneBinsMinimum": 5,
    "heldMedianAbsMMax": .17, "heldMedianBiasAbsMMax": .14, "heldP90AbsMMax": .38, "heldStripP90AbsMMax": .48,
    "heldPerPlaneP90MMax": .48, "fractionAbsErrorsAbove65cmMax": .08, "P90VsBothComparatorAbsoluteImprovementMMin": .25,
    "P90VsBothComparatorRelativeImprovementFractionMin": .35, "nativeProjectionMatchMMax": .002,
}
SCOPE = "e3cbc5e788f96dfb123763e63576bdfe5901d04bc51c13ece83712008d4ca488"
def require(x, s):
    if not x:
        raise ValueError(s)
def metrics(j):
    require(set(j) == {"medianAbsM", "P90AbsM", "signedMedianM"}, "metrics fields")
    a, b, c = j["medianAbsM"], j["P90AbsM"], j["signedMedianM"]
    require(0 <= abs(c) <= a <= b < 100, "ill-formed robust summary")
    return a, b, c
def run(doc):
    require(doc["schema"] == "oleary-2020-roof-core-aggregate-hold-1" and doc["frozenScopeSHA256"] == SCOPE,
            "wrong version or immutable study")
    require(doc["frozenGates"] == PIN, "frozen gates differ")
    x = doc["owners"]; require(x == {"aebLeaf": "q20213", "fixedOrdinals": [124, 180], "blindActuallyScored": [124]},
                              "scored owner scope differs")
    r = doc["source"]
    require(r["originalObjectName"] == "pei_2020_306000_740000.copc.laz" and
            r["originalObjectBytes"] == 62829621 and r["etag"] == '"aea3b24a99d4d9ea7c81d69f8e0a8874-8"' and
            r["projectObservationYear"] == 2020 and r["horizontalEPSG"] == 2961 and
            r["exactConditional206RangeReads"] == 13 and r["exactBodyReadBytes"] == 2591015 and
            r["additionalBlindBodyBytes"] == 0 and r["originalBodyCapBytes"] == 8000000,
            "source/cap aggregate changed")
    a = doc["authorOnly"]
    require(a["180"]["heldValuesExamined"] is False and a["180"]["preblindRefusals"] == {"author-P90": 41, "author-class": 2}
            and a["180"]["enumeratedOriginalTemplates"] == 43, "preblind refusal misrepresented")
    require(a["124"]["possible"] == 235 and a["124"]["occupied"] >= PIN["authorMinimumBins"]
            and a["124"]["occupied"] >= PIN["authorOccupancyMinimumFraction"] * a["124"]["possible"]
            and a["124"]["authorP90M"] <= PIN["authorP90AbsoluteMMax"], "invalid qualified author cohort")
    s = doc["singleBlind124"]
    require(s["alignedAndFlatAreSameConstantNotIndependent"] is True and s["authorAlignedActualStock"] == s["authorFlatStock"],
            "flat comparator independence overstated")
    m, g, b = metrics(s["candidate"])
    metrics(s["actualUnshiftedStock"])
    require(0 <= s["nativePhysicalVsAnalyticEveryHeldProbeMaxM"] <= PIN["nativeProjectionMatchMMax"],
            "mesh registration failed")
    fail = []
    def need(x, s):
        if not x:
            fail.append(s)
    n = s["heldOccupiedBins"]
    require(type(n) is int and 0 <= n <= s["deduplicatedOriginalPulses"], "invalid eligible count")
    need(n >= PIN["heldMinimumBins"], "global occupied bins")
    require([p["heldStrip"] for p in s["byStrip"]] == [0, 1, 2] and
            [p["registeredEligible"] for p in s["byStrip"]] == [75, 67, 67] and
            sum(p["occupied"] for p in s["byStrip"]) == n, "different fixed strips")
    for i, j in enumerate(s["byStrip"]):
        g2 = metrics(j["candidate"])[1]
        need(j["occupied"] >= PIN["heldEachStripBinsMinimum"] and
             j["occupied"] >= PIN["heldEachStripOccupancyMinimumFraction"] * j["registeredEligible"],
             f"strip {i} occupied bins")
        need(g2 <= PIN["heldStripP90AbsMMax"], f"strip {i} absolute P90")
        if i in [1, 2]:
            require(len(j["pitchSideCounts"]) == 4, "inconsistent pitch roster")
            need(min(j["pitchSideCounts"]) >= PIN["heldEachRequiredStripPerPlaneBinsMinimum"],
                 f"strip {i} all four pitch classes")
    require(len(s["crossWingConnectorStrip0"]) == 3 and
            [p["pitchClass"] for p in s["byPitch"]] == [0, 1, 2, 3], "bad class enumeration")
    need(min(s["crossWingConnectorStrip0"]) >= 5, "connector independent three corridors")
    for i, p in enumerate(s["byPitch"]):
        need(p["occupied"] >= PIN["heldEachPlaneAcrossStripsBinsMinimum"], f"pitch class {i} occupancy")
        need(metrics(p["candidate"])[1] <= PIN["heldPerPlaneP90MMax"], f"pitch class {i} absolute P90")
    need(m <= PIN["heldMedianAbsMMax"], "global median absolute")
    need(abs(b) <= PIN["heldMedianBiasAbsMMax"], "global signed median bias")
    need(g <= PIN["heldP90AbsMMax"], "global absolute P90")
    need(0 <= s["fractionAbsoluteAbove65cm"] <= PIN["fractionAbsErrorsAbove65cmMax"], ">65 cm tail fraction")
    for k, name in [("authorAlignedActualStock", "author-aligned stock"), ("authorFlatStock", "author-only flat")]:
        val = metrics(s[k])[1]
        need(val - g >= PIN["P90VsBothComparatorAbsoluteImprovementMMin"] and
             g <= val * (1 - PIN["P90VsBothComparatorRelativeImprovementFractionMin"]), name + " both required P90 gains")
    require(bool(fail) and doc["decision"] == "HOLD; both stock roofs stay unchanged" and s["failed"] == fail,
            "reported outcome differs from the frozen decision")
    return n, g, fail
if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", nargs="?", type=Path, default=ROOT / "docs/qa/regional-roof-screen/oleary-historical-core-hold.json")
    d = p.parse_args().archive.read_bytes()
    require(len(d) < 15000, "expected compact public aggregate only")
    n, g, f = run(json.loads(d))
    print(f"HOLD, {n} held cells, {g:.3f} m global P90 (limit 0.380 m)")
    print("Failed frozen gates: " + "; ".join(f))
