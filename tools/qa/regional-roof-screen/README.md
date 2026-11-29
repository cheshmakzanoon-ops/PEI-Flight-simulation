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
