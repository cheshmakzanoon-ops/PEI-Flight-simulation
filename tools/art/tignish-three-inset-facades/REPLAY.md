# Replay the three house joinery asset

The downloaded pack is an optional detached Three.js model, not an update
to the flight renderer. It models authored openings inside the mapped
building envelopes; it is not a survey of actual windows.

From the project root with normal dependencies installed:

```sh
project="$PWD"
replay=$(mktemp -d)
cp -R tools/art/tignish-three-inset-facades/. "$replay/"
cd "$replay"
sha256sum -c ARCHIVE.sha256
tar -xzf inputs.tar.gz
ln -s "$project/node_modules" node_modules
./node_modules/.bin/tsc --noEmit
node --no-warnings --experimental-transform-types --test tests/*.test.mjs
node --no-warnings --experimental-transform-types emit.mjs --verify
sha256sum -c SOURCE.sha256
sha256sum -c OUTPUT.sha256
```

The narrower artifact-only commands are reproducible here and do not
launch a browser. The later use of genuine original-only flight views
would require a separately verified sightline and runtime owner, as the
recorded ~53 m observer condition did not qualify these facades for
appearance. The adapter is not installed and no baseline feature
automatically changes.
