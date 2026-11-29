# A collision surface for the measured field: detached rehearsal

The [earlier ground comparison](../../../../docs/qa/kings-field-shoulder.md) altered only the renderer. This follow-up connects the **same signed triangles** to the real simulator’s physical and visual height queries in a temporary copy. It does **not** install scenery, certify an airstrip, or reconstruct a new survey.

**What happened.** During a genuine Chase flight on the existing Kings fields route, the test rendered the original, the replacement and a complete reversal within the same frozen frame. 7,125 RGB pixels changed (1,642 above two channel levels). Stock and restored pictures, physical samples and the original flight-step outcomes matched exactly; the 144-draw queue remained unchanged, with the expected 5,542 extra local triangles on the measured side. The separate optical study, not this run, checks the entire change against projected receiver triangles.

At three controlled near-ground starting positions, the actual fixed-step flight solver left the original aircraft airborne by 0.628–0.732 m. Using the measured surface instead, the **same simulated step** stopped each cloned aircraft precisely at the submitted terrain triangle plus the game’s 1.40 m gear height. The pilot’s actual route remained airborne; these are test placements, not three flown landings.

Twenty-six probes tested seven unchanged boundary locations, seven blended transitions, seven full-strength interior points, two dry exterior points, open water, the Charlottetown Dispatch pin and the actual simulator runway spawn. They preserve the original height exactly outside the correction and blend the stock contact/visual mismatch to zero toward its interior. The initial rehearsal incorrectly treated the Dispatch pin as the actual runway. The corrected test keeps that point as a non-runway negative **and** uses the actual CYYG03 spawn, 18 m away, for the runway case. No source geometry or fit changed.

Twelve more actual moving native submissions stayed coupled over 19.63 m. A **controlled distant call to the real terrain streamer**, not a flown cross-island route, then changed N112→N56→new N112; stock contact returned and the old high-detail geometry could not reinstall itself. The test does not certify a warm Dispatch activation, safe near-gear failure during flight, or current field conditions. Nothing here is read by the released game.

### Replay the historical controlled checkout

Use [the pre-promotion code and this fixture together](https://github.com/cheshmakzanoon-ops/PEI-Flight-simulation/tree/9c7eed4e6f19f8000f7fc3baa73428026aaacfaa/tools/art/kings-field-shoulder/physical). For the newer ordinary player path, see [Standard](../standard/).

Node 24, the checkout’s installed dependencies (`npm ci`), Python 3.11+ with Playwright, Pillow and NumPy, GNU patch and Chromium are required. Set `PEI_CHROME` if Chromium is not available through Playwright or the system path. Use identical displays/engine when comparing exact image hashes; timings and light state can otherwise differ.

```sh
P=tools/art/kings-field-shoulder/physical
W="$(mktemp -d)"
python3 "$P/prepare.py" "$W" --repo "$PWD"
python3 "$W/qa/serve.py" --port 4802
```

In another shell with the same `P` and `W`:

```sh
python3 "$W/qa/contact.py" http://127.0.0.1:4802 "$W/raw"
python3 "$P/review-kings-coupled.py" "$W/raw"
```

The fresh raw directory contains four actual PNGs and the full receipt. Do not substitute a stock frame for the returned frame. The [archived native receipt](native-receipt.json), [independent readback score](KINGS-COUPLED-NATIVE-REVIEW.json), and [independent real-step check](independent-step.json) contain measurements, not raw survey elevations. The archived image hashes apply only to that captured run. The ordinary game sources used for this test were identical between the original Q568 basis and Q571.
