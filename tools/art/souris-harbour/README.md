# Souris Harbour façades: authoring source

Five ordinary waterfront shells have original cladding and physically recessed door and window openings. The appearance is designed, not a survey of current windows, businesses, materials, or occupancy.

The compact seed holds only the five original model shells, their original order, and the terrain-height samples used to seat the new work. It pins the source atlas tile and geometry; it is not a photo, texture, general terrain file, or downloaded map imagery. Existing roofs, gables and terrain remain owned by the original map. Building footprint data: Natural Resources Canada, PEI Airborne Building Extraction 2020, [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

To rebuild the signed asset with the app’s pinned Three.js r187, Node.js and GNU gzip:

```sh
node --experimental-strip-types tools/art/souris-harbour/pack.mjs /tmp/souris-facades.bin.gz
cmp /tmp/souris-facades.bin.gz src/render/souris-harbour/facades.bin.gz
```

Choose a new output filename; the tool never overwrites an existing model. It requires exact output hashes for 35 wall surfaces, 66 backed openings and 8,322 vertices. It does not run or change the live simulator. If the art is edited, review its actual in-flight appearance, deliberately update the pinned dataset and check both compatible and fallback views.
