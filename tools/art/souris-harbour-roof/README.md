# Souris waterfront cap: original roof material

This source rebuilds the authored 512×512 sRGB material used on thirteen
existing roof faces. It uses the original roof outline to orient crossings
between three muted roof sections, weathered lap seams, and subtle edge
detail. It is not an aerial photo, a measured roof material, or an exterior
copy. The roof shape, heights, UV direction, and other building data remain
owned by the original survey-derived model.

With the project’s Three.js r187, Node.js, and GNU gzip:

```sh
node --experimental-strip-types tools/art/souris-harbour-roof/bake-roof.mjs /tmp/souris-roof.rgba.gz
```

Use a new output filename. The tool checks both decoded and gzipped hashes
and never starts the simulator. Footprint source: Natural Resources Canada,
PEI Airborne Building Extraction 2020, [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
