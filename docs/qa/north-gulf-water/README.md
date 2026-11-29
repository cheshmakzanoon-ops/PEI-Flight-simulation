# Offshore water at North Cape and Dalvay

The repeated wind-ripple texture used to form regular patches in open water
on these two Gulf approaches. Standard now varies the sampling positions
of the existing two ripple layers in two offshore areas, using the same
method already verified at the Strait, Cape Egmont, Cape Tryon and
Panmure Head. It keeps the original scale, wind layers, wave clock,
roughness, foam and sky reflections. No new texture, draw, mesh, download,
water height or shoreline changes.

In Standard, select **North Cape · wind farm low pass** or **Dalvay Lake ·
coastal pass**, then use Chase. Add `stockOpenRipples` to the URL to compare
with the older ripple sampling. This flag also disables the four previous
open-water areas. Detail, sheltered lake optics at Dalvay, and the inherited
water mask remain separate.

![Matched North Cape views, previous water above and less regular offshore ripple sampling below](north-cape-matched.webp)

![Matched Dalvay views, previous near-ocean pattern above and the new ripples below](dalvay-matched.webp)

## Evidence

Both captures use an ordinary flight started through Dispatch, neutral
controls, the actual Chase camera, a 1,200 × 760 drawing buffer with four
samples, and the original water draw and bound ripple, cover and sky
textures. Each comparison was made within one frame. The
[predeclared thresholds](PROSPECTIVE.md) distinguish a less regular
pattern from changed brightness or a blur.

| View | Fully confirmed offshore pixels | RGB changes above 2 codes | 86 m correlation east | 86 m correlation south | Relative local contrast |
| --- | ---: | ---: | --- | --- | ---: |
| North Cape, 3.078 s | 17,030 | 1,660 | 0.498 → 0.091 | 0.493 → 0.104 | 1.072 |
| Dalvay, 5.078 s | 392,401 | 318,669 | 0.676 → 0.006 | 0.737 → 0.039 | 0.999 |

The correlation is measured on the reconstructed horizontal water plane;
values nearer zero show less repetition at this specific wavelength.
These were not camera-shake, all-weather, hardware-speed or coastline
surveys. No strong change was found beyond the signed water. A few smaller
changes at the multisample fringe stay within the fixed two-pixel sampling
allowance. The disabled candidate exactly matched stock, and repeat and
restore also matched the corresponding full RGBA frames. The display
images are cropped comparisons; lossless native readback hashes and
matrices are in the [North Cape](north-cape-native.json) and
[Dalvay](dalvay-native.json) receipts.

The inherited [Cover connectivity check](cover-connectivity.json) screens
out disconnected wet cells under the added optical domain. The water
shader still rejects stock land itself, including the dry portion of
each bounded circle. The mapped cutoff is an existing shoreline proxy,
not measured wave conditions or bathymetry. To replay the coverage and
profile controls from the repository root:

```sh
python tools/qa/open-water-domain.py --checkout . --out /tmp/pei-open-water-domain.json
node --experimental-strip-types --test test/north-gulf-ripples.test.ts test/scenery-profile.test.ts
```

[Matched measurement details](matched-water-gates.json) ·
[Original four-water-area development](../open-water-ripples.md)

Independent reviews verified the [geographic isolation](independent-cover.json)
and [full native readback](independent-native.json), reproduced the original
numbers, and confirmed the same reduction with a separately implemented
plane sampler. The updated player passed all 1,098 local tests, production
compilation, and world-data checks.
