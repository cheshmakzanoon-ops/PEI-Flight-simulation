# Belvedere road join: controlled material and attachment study

The earlier [neutral join](../single-join/) closes the small notch in one
modeled road. This distinct Three.js r187 study retains the same road,
exact camera and neutral terrain receiver, but shades the road with the
existing road material and authenticated RoadPavement assets under
fixed study lighting. It is not a whole-world or flight screenshot.

[Low lateral comparison, 1×](evidence/LATERAL-PAIR-NATIVE-1X.png):
fitted baseline on the left, and the one-triangle join on the right.
No resizing or painted comparison overlay.

| Fixed camera | RGB pixels changed | Former receiver pixels changed ≥6 codes | Exterior RGB changes |
| --- | ---: | ---: | ---: |
| Modeled 190 | 29 | 12 | 0 |
| Modeled 240 | 91 | 51 | 0 |
| Low lateral | 131 | 90 | 0 |

Signed active vertex and index bindings, stable owner programs, and both
road texture samplers were checked at their real WebGL draws. All three
real base/restore and candidate/repeat pairs were byte-exact. The join
adds one triangle and no draw. The study doesn't infer texture reads on
each pixel, roadway grade, a survey, or exact current street appearance.
The study omits the stock app's other road branches, lighting and peers.
No GUI, default flight or performance claim is changed automatically.

## Guarded trial component (not wired to the player)

The optional adapter can prepare the same geometry from **5,814 bytes**
with the previously signed original full road and N112 ground owners.
It refuses wrong source or profile, stale ownership, a differently
seated or mapped crossing lane, transforms, or altered typed bytes.
The separate tested lease does not render on construction and restores
only its own old geometry on exit. It does not replace the material,
flight dynamics, or asset streaming policy.

Run these CPU-only checks from the repo root with dependencies installed:

```sh
project="$PWD"
p="tools/geodata/roadside-assembly-study/belvedere/typed-road-seat"
g="$p/material-trial"
tmp=$(mktemp -d)
cp -R "$g/." "$tmp/"
python "$tmp/adapter/assemble-fixture.py" "$project/$p/single-join/inputs.tar.gz" "$tmp/banks"
cd "$tmp/adapter"
ln -s "$project/node_modules" node_modules
./node_modules/.bin/tsc --noEmit
PEI_SIGNED_BENCH_BANK="$tmp/banks" node --no-warnings --experimental-transform-types --test tests/*.test.mjs
```
