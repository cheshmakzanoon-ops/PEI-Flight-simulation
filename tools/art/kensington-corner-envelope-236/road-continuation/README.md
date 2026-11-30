# Kensington | Join the corrected road back to the original surface

The original virtual pavement floats above its terrain in this small
illustrated segment. An earlier test lowered it but left an abrupt cut.
This version tapers the lower centre back to the original height at both ends.
It preserves the old road's footprint. The ramp approximates a smooth
quintic transition, with under 0.44 mm of verified piecewise interpolation
error against that curve.

This proof finishes the literal join in the detached model. Two existing
road faces on each side are retessellated without changing their planes.
The adjusted surface and original tails now share two and three edges,
respectively, with exact Float32 position and colour matches in opposite
winding. The extra subdivision on the positive side no longer creates a
T-junction. The higher original pavement beyond these short tails does
not change. There is no live road replacement, resurfacing, terrain change,
survey claim or flight/physics test here.

- [Matched rim edges and preserved outside planes](evidence/PHYSICAL-CONTINUATION.json)
- [Independent taper error and derivative results](evidence/INDEPENDENT-ADAPTIVE-ROAD-CONTINUOUS.json)

Reproduce with Python and NumPy from this folder:

```sh
python3 splice.py adaptive custody /tmp/kensington-continuation.json
cmp evidence/PHYSICAL-CONTINUATION.json /tmp/kensington-continuation.json
```
