# Replaying the detached join

This archive does not load through the flight app. The source/bench origin and
geometry limitations are in [the emitter notes](README.md). These fixtures are
virtual geometry, not a survey or a sidewalk or road-markings source.

Use a fresh directory to avoid unpacking over local evidence. Run from the
repository root with its regular Node dependencies already installed:

```sh
project="$PWD"
source=tools/geodata/roadside-assembly-study/belvedere/typed-road-seat/single-join
replay=$(mktemp -d)
cp -R "$source/." "$replay/"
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

This reproduces the typed, detached emitter with Three.js r187. It performs
no browser/graphics launch and inserts no geometry into the main renderer.
