# Province-wide façade design profiles

The shipped virtual island has 85,866 source building records in 295
compressed tiles. The [Natural Resources Canada dataset](https://open.canada.ca/data/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6)
gives LiDAR-derived roof outlines and heights. It does not measure the
façade, actual floor count, entrance, material or property use.

This independent sidecar keys each six-byte row to the exact source tile
hash and row ordering. It is a styling input, not an alteration of the
building geometry. The recipe selects short/tall compact, short/tall
elongated, wide-low and large/complex policies from dimensions and height
constraints. The policy word, visual band count, grouping rhythm, optional
palette and stable seed provide proportions for subsequent original wall
art. It does not encode window positions or force styles onto protected
owners. 2,345 rows remain explicit hold records rather than receiving a
default story claim.

The complete packed data is 365,002 bytes. The paired TypeScript reader
checks source identity, exact bounded gzipped payload and its digest, then
returns no finite result for held, unsupported, stale or invalid rows. It
requires no network fetch: callers must still establish the original live
geometry/material and enable the data deliberately. The tests decode all
295 tiles, check their lengths/counts/license release identities, and try
substituting incorrect geometry and compressed bytes. There is no bearing
on current player FPS or any visible release.

Rebuild from the repository root without altering the original atlas:

```sh
python tools/art/province-facade-profiles/bake-facade-profiles.py \
  public/world/buildings /tmp/pei-facade-rebuilt
node --experimental-strip-types --test \
  tools/art/province-facade-profiles/facade-profile-reader.test.mjs
```

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
Derived from NRCan Automatically Extracted Buildings, Prince Edward Island
2020. No third-party photography, inferred real tenants or occupancy.
