# Neighbourhood vegetation evidence

This offline tool helps choose where to spend scenery art time. It screens
a small registered ground window using two dates of Sentinel-2 and paired
surface and terrain elevations. The report does **not** change the game,
draw a lawn, locate an individual tree, or establish a current property
boundary.

| Report label | What the evidence supports |
|---|---|
| Retained | Leave the existing scene alone. The input was protected, unverified, clouded, or below the evidence threshold. |
| Low-vegetation context | Both clear observations support vegetation, and the recorded surface is within 0.55 m of the bare-earth terrain. Consider a ground treatment, not a mapped lawn. |
| Potential vegetation mass | Both observations support vegetation above the terrain. Both point-source groups and the local ground have enough returns to justify an art study. These groups can belong to the same survey. |

## Inputs

Prepare a local JSON file with three top-level keys:

- `window`: distinct observation IDs and UTC dates, field sizes of 10 m
  for red/near-infrared, 20 m for scene class, and 1 m for paired elevation.
  Set both `earlyBoaAlreadyApplied` and `lateBoaAlreadyApplied` only
  after checking the actual source assets. Supply harmonized UInt16
  red and near-infrared samples with a common `reflectanceGain` of 0.0001
  and a `remainingOffsetDN` of 0. This edition cannot infer offsets from
  pixel brightness.
- `inputCitations`: HTTPS links to the signed sources and calibration
  metadata used by the acquisition.
- `rows`: literal `Cell` records from [screen.ts](screen.ts), sorted
  southward by `z`, then eastward by `x`. Use the native optical pixel
  and scene class under each reference centre. The metre centres align
  the candidate to the sim; they **do not** make the optical evidence
  metre-resolution. Set `protect` for existing roads, water, building
  outlines, and other protected or unverified areas. The acquisition must
  independently verify registration, terrain datum, and input custody.

For the point-support record, `firstHigh` and `secondHigh` are the
numbers of qualifying high returns in two distinct point-source groups,
`multiHigh` is the subset of those returns from pulses with multiple returns, and
`ground` counts qualifying local ground returns. Do not double-count a
return across groups or use a building class as a tree label.

From the repository root, with Node 22.12 or later:

```sh
node --experimental-strip-types tools/geodata/cover-evidence/report.ts \
  /path/to/registered-input.json /path/to/new-report.json
node --test --experimental-strip-types test/cover-evidence-screen.test.ts
```

The source hash and output labels are deterministic. The command refuses
to overwrite a report. An accepted centre is not a claim that its entire
neighbourhood or a future texture's filtered footprint is safe; any
proposed paint or model still needs continuous exclusion and matched
flyover checks.

## Source example

The East Kensington study used the May 27 and September 4, 2025 dates
in the project's Sentinel collection, the PEI 2020 land-use inventory,
and paired NRCan elevation. The two dates agreed on vegetation in parts
of the block, but the land-use polygons did not identify individual
lawns, paths, or trees. The raw windows are not distributed here. At the 44,096 registered
reference centres, the TypeScript report agreed with a separate raster
calculation on 4,058 low-vegetation candidates **before** continuous
road, building and foundation exclusions. That is a screening count,
not 4,058 square metres of identified lawn.

- [Copernicus Sentinel data from Earth Search](https://github.com/Element84/earth-search/blob/main/docs/collections/sentinel-2-l2a.md). Contains modified Copernicus Sentinel data 2025.
- [Natural Resources Canada HRDEM Mosaic](https://open.canada.ca/data/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b) and [LiDAR Point Clouds](https://open.canada.ca/data/dataset/7069387e-9986-4297-9f55-0288e9676947). Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
- [PEI Corporate Land Use Inventory 2020](https://gis.princeedwardisland.ca/server/rest/services/Hosted/CLUI2020_OpenData/FeatureServer/0).
