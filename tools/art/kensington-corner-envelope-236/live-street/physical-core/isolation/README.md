# Separate same-pose neutral retessellation effects

The intermediate renderer replacements were tested one at a time, without
lowering the road, raising the shoulder, or introducing the finish material.
The test used the true Scenery camera and trusted in-flight pause at
241.865 m. Original and restored were byte-identical, including opaque
alpha and order. Both repeated recut frames also matched exactly.

| Diagnostic arm | RGB pixels changed | At least 3 values | Maximum difference |
| --- | ---: | ---: | ---: |
| Two neutral terrain faces | 3,209 | 0 | 1 |
| Neutral pavement retessellation | 5,055 | 38 | 19 |
| Both together | 8,265 | 39 | 19 |

The independent projection check found zero exterior pixels in each arm
and preserved the numerical peer command order. There were no page errors,
but the same two optional resource paths showed canceled calls. Do not
reuse this hold as release authority. The pavement accounts for the stronger
artifact at this exact pose. Its arm still combines split draw placement,
Float32 attribute conversion and retessellation; this comparison cannot
by itself tell which causes the artifact.
