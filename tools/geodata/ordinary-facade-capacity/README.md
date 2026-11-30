# PEI-wide ordinary façade eligibility screen

This is a source-only scalability check of the same art classifier tested in
the [V2 envelope lab](../../art/ordinary-envelope-lab-v2/). It is **not a
released finish, visible coverage measurement, or assertion about the
architecture of particular properties**.

The script authenticates the original 85,866 feature rows across 295 tile
records and checks all original packed tile bytes. For the candidate tiles it
runs the real building emitter, recording emitted offsets without changing
any original geometry. The already detailed 928 house IDs and six separately
scoped tiles are excluded. Non-generic, protected roof, inconsistent, and
incomplete facade shapes are rejected using the exact existing CPU layout
classifier. Optional live-only ownership and visibility require separate tests.

| Descriptive region | Model shells with potential | Eligible planes | Tiles |
|---|---:|---:|---:|
| West | 13,282 | 67,015 | 100 |
| Central | 21,669 | 109,587 | 150 |
| East | 5,908 | 28,636 | 38 |
| **Total** | **40,859** | **205,238** | **288** |

The region split uses local X at −28 km and +40 km, not county borders. By
geometric form, 27,201 are compact pitched shells, 11,331 lower elongated
shells, and 2,327 taller shells. These are massing classifications, not
residential, office, use, floor, cladding, ownership or surveyed window data.
No road-facing direction or active facade is stored or enabled by this run.

Reproduce from the player root with Node 24 and locked dependencies:
```sh
node --no-warnings --experimental-transform-types tools/geodata/ordinary-facade-capacity/census.mjs "$PWD" /tmp/pei-v2-facade-capacity.json
cmp tools/geodata/ordinary-facade-capacity/V2-PROVINCE-CENSUS.json /tmp/pei-v2-facade-capacity.json
```

The versioned output and plan supply the app source and geometry pins.
Original output geometry is from the PEI 2020 [Automatically Extracted
Buildings](https://open.canada.ca/data/en/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6)
atlas, with information licensed under the [Open Government Licence –
Canada](https://open.canada.ca/en/open-government-licence-canada).

The [offline shape index and route triage](index/) preserve those exact
counts as validated whole-shell records. The index is deliberately
overinclusive and must not be used as a list of eligible live subjects.
