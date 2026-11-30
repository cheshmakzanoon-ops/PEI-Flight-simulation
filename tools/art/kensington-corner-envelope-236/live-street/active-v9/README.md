# Kensington road materials: native in-flight comparison

This is a material experiment, not downloadable scenery. A genuine flight started stock and paused at 245.265 m on the signed Kensington route. Before authorization, stock, zero road, zero verge and restored were byte-identical in that fresh browser context. The same paused camera then supplied original, road-only, verge-only, both, repeat and restored. The original and restored frames match exactly, as do both and repeat. All six phases use the same 167 ordered native draw tuples; the treated surfaces retain their original geometry.

| Material arm | RGB pixels changed | Change of at least 3 | Outside signed projection |
| --- | ---: | ---: | ---: |
| Road | 11,086 | 9,505 | 0 |
| Verge | 531 | 199 | 0 |
| Both | 11,581 | 9,699 | 0 |

The unscaled four-arm crop and independent no-padding projection check are in [evidence](evidence). The driver requires the matching private host/build and fresh authorization; the compact native summary keeps identities, not private paths or authorization material. This is not an activation switch.

**Art review: hold release.** The asphalt reads a little cooler and rougher at flight scale. The verge is barely legible; the road still looks like a ribbon laid on the field. This test does not change its height, contact, collision, junctions, or the surrounding buildings. Next test the geometric seat and a continuous shoulder transition, rather than increasing tint strength.
