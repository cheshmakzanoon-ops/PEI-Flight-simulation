# Western Prince matched diagnostic: one formal exterior pixel

**The original matched optical gate remains HOLD.** This is a post-capture CPU-only
explanation, not an alternate scoring approval or a second native attempt.
The unaltered native-size pairs show a very mild contour/shading shift; it does
not read reliably as a distinct landform. No Standard, flight/ground-contact
comparison, peer authority, feature, or new scenery is supported here.

The four archived PNGs per cut are exact to the native readbacks by their
bottom-up RGBA hashes. Active, ordinary and restored images are bit-exact. The
paired replays preserve 174 / 173 nonselected native draw tuples, and the
selected owner uses its same linked terrain program for both physically uploaded
P/UV/E forms, with unchanged draw count and +1,806 triangles. The neighboring
tile and the existing option's simulated ground were not switched. There are
13,730 / 27,793 changed RGB pixels, zero changed alpha, and 465 / 1,253 changes
of at least four codes in the fixed robust screen aperture. An aperture is
not proof of which land face is foremost in the full scene.

At 301.424117 m the original Pillow 13.0.0 raster-plus-two-pixel rule has one
exception at top-left-oriented (780,360): retained [133,123,110,255] versus
active [133,122,109,255]. The nearest original raster stamp is three pixels
away in Chebyshev distance. At 654.598138 m it has no exceptions. Independent
float64 clipping with no dilation puts 0.327410407 square pixels of the
disputed closed pixel inside the removed original triangle, and puts the
same positive area inside the two added triangles. Both whole-frame nominal
float64 and supplemental floating-point projection checks found zero changed
RGB outside the closed same-tile geometric footprint. This is a physical
coverage possibility, not a claim to have observed the driver's sample
locations, depth ordering, or per-sample ownership.

The exact same preprojected polygon input bytes sent to Pillow 11.1.0
produced different masks, and no formal exterior in that environment. That
result illustrates the dependency change; it does not supersede the recorded
Pillow 13.0.0 HOLD. Each report records versions, imaging library digests, mask
and projected-input fingerprints, both actual geometry buffer variants,
exact matrix inputs, PNG hashes and native bottom-up RGBA hashes.

## Reproduce without a browser

With the original separately retained native receipt, eight PNGs and twelve
little-endian geometry arrays in one directory, run Python 3 with NumPy and
Pillow 13.0.0:

```sh
python3 -B check.py /path/to/authorized-native
```

Optionally pass the path of a second local Python interpreter with Pillow
11.1.0 as the second argument. Only the Pillow raster stage runs there; the
script sends exactly the same polygon input bytes to both interpreters.
The original projection run used Python 3.12.14 and NumPy 2.3.5. The original
native start, aircraft, apertures, ingredients and output pixels are never
changed by this supplement.
