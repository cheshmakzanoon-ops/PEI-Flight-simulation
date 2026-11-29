# Hunter River: one historic gable fit, original game roof kept

The [two real Confederation Trail Chase views](hunter-stock.md) showed
that both signed stock roofs can be seen in the ordinary simulator.
Only q03132 row 24 qualified for a historical shape study. Row 217
stayed out: its existing recess and short end did not support the
predeclared whole-gable test. Visibility did not authorize fitting it.

For row 24, one author-only comparison nominated a gable within the
original eight-corner footprint. The candidate used 39 author cells,
with 0.029 m training P90. It left out three spatial strips from the
same historical flight. Six original donor faces clipped into twelve
detached triangles without filling the recess. An independent
Three.js r187 check used 1,116 position-only rays with no observed
holdout values. Its maximum source-to-Float32 difference was under
0.000020 m.

## The untouched measurements stopped the change

| Held portion | Independently measured cells | P90 absolute height error | Fixed limit |
| --- | ---: | ---: | ---: |
| First strip | 54 | **0.721 m** | 0.480 m |
| Middle strip | 90 | 0.038 m | 0.480 m |
| Last strip | 72 | 0.032 m | 0.480 m |
| All held strips | 216 | 0.300 m | 0.380 m |

P90 is the 90th percentile of the absolute error. Globally the gable
improved from 0.480 m to 0.300 m against the training-aligned old roof.
That 0.180 m improvement was about 37.5%, but the fixed rule also
required at least 0.250 m. The other comparator, a flat cap set to the
author median, is the same height here. These are not two different
baseline confirmations. The first strip independently failed the
absolute requirement. Exact Float32 registration was not the cause:
the analytic surface showed the same failures.

One original 2020 NRCan CanElevation file in the [original publisher
record](publisher-headers.json) supplied the historical data under the
[Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
The 2,652,878 bytes cover ten verified conditional range responses,
including the header and seven compressed leaves. The final held test
reused that local cache without network reads. Elevation selection and statistics used
only the locked author or held cells for this
roof, not missing, reserved, or unfitted roof areas. This was a
spatial holdout within one old acquisition, not a second survey.

**Both original game roofs, terrain and controls stayed unchanged.**
The result does not establish present shape, edge or facade details.
No held points were used for refitting or narrowing the admitted roof.

[Public aggregate](hunter-historical-core-hold.json). To reproduce the
fixed decision without data or a browser, run from the repository root:

```sh
python tools/qa/regional-roof-screen/verify-hunter-core-hold.py
```
