# Recheck the three-region roof screen

These local commands use the original signed atlas assets and current
stock building generator. They neither download laser points nor start
a browser. Node 24 and the repository's locked dependencies are required.
For the optional coordinate naming receipt, install the official GDAL
command-line tools and make gdaltransform available locally.

~~~sh
work=$(mktemp -d)
node --no-warnings --experimental-strip-types tools/qa/regional-roof-screen/screen.mjs "$PWD" "$work/screen.json"
node --no-warnings --experimental-transform-types tools/qa/regional-roof-screen/original-roof-shapes.mjs "$PWD" "$work/screen.json" "$work/actual-old-roof-shapes.json"
node --no-warnings --experimental-transform-types tools/qa/regional-roof-screen/stock-only-peer-ray.mjs "$PWD" "$work" "$work/peer-owner-and-visibility.json"
python tools/qa/regional-roof-screen/tile-locators.py "$PWD" "$work"
~~~

Use the [recorded files](../../../docs/qa/regional-roof-screen/) as the
comparison. The peer proof distinguishes bodies with already-authored
owners. Later code or atlas changes are not expected to match one old
report; stop and reassess source identities if anything changes.

## Rank a wider batch against archived Chase views

The default commands above are unchanged. For the opt-in O’Leary audit,
keep the full nomination list, then pass the pinned route plan to the
stock ray checker:

~~~sh
work=$(mktemp -d)
node --no-warnings --experimental-strip-types tools/qa/regional-roof-screen/screen.mjs "$PWD" "$work/screen.json" --include-nominations
node --no-warnings --experimental-transform-types tools/qa/regional-roof-screen/stock-only-peer-ray.mjs "$PWD" "$work" "$work/oleary-ranked.json" tools/qa/regional-roof-screen/oleary-archived-plan.json
~~~

The plan locks the signed atlas tile, the original whole position bank,
and a recorded pair of normal Chase camera matrices. It ranks eligible
flat caps by the **smaller** four-ray area proxy in the two views,
within the bounded prefix of initial nominations. A candidate with zero
area in either view cannot justify an art change from this receipt. The available roof registry and earlier named or held owners are
excluded before checking the bounded batch.

This is a CPU shortlist, not a visibility or roof-measurement certificate.
The rays test the signed building tile and coarse in-game terrain, not
other native meshes, foliage, aircraft, or the production depth buffer.
The audit never reads new survey elevations. Verify the roof itself and
held survey samples and preserve established owners before an art change.

The recorded O’Leary run passed the exact default-output parity check and
ranked 22 unprotected stock roofs. Repeated candidates and altered archive
or nomination files are rejected. An existing façade owner is not eligible
just because its roof cap resembles stock.
