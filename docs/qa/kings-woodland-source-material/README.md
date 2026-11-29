# Kings woodland: why the branch-replacement study stopped

The low-flight [original visibility test](../kings-woodland-old-roles/README.md) demonstrated that nine existing trees remain individually visible across paired moving views. This is a different question: can their original wood and foliage be distinguished reliably enough to move an interior branch without creating two apparent branches? **Not in both required views.** Nothing was added to the game.

The original project's deterministic tree generator recreated the entire published 1024×512 texture byte-for-byte: four families with a separate side and top view. Its original sorted painter distinguishes branch strokes and leaf ellipses. That exact source provenance matters, but it cannot tell the renderer that a mixed, filtered pixel is wood. The stock shader mixes two views: their real top-view contribution is nonzero across all nine roots.

We froze the imagery-independent classification and checked it against already signed original pixels. We required at least two roots per primary, each with 24 old wood pixels and 48 old foliage pixels, plus a wood patch of 12 connected pixels at least 3×6. At least one of those roots had to qualify again about five virtual metres later.

| Original visit | Trees meeting both classes, optimistic upper bound | Trees meeting every conservative condition |
| --- | --- | --- |
| 123.40 m | 2 of 6 | 0 |
| 128.59 m | the same 2 of 6 | 0 |
| 244.54 m | 0 of 3 | 0 |
| 249.74 m | 0 of 3 | 0 |

The late per-tree counts were **at most 23, 0 and 0 wood pixels**, in both the required view and its companion. This is an upper bound under the signed eight-texel material qualification method, not proof that physical trees have little wood. The original 3D source still has plenty of branch centerlines with projected motion. Those projections are not evidence of a visible branch whose old appearance can safely be replaced.

No alternate shade, donor image, registration, time, threshold, or narrower filter was tried. Old terrain, foliage, branch silhouettes, flight and contact are unchanged. [Exact native material bounds](OLD-NATIVE-MATERIAL-RESULT.json) · [portable source-only replay](../../../tools/qa/kings-woodland-source-material/README.md).
