# UPEI Main Building: do not install the proposed measured roof

The stock foreground block at left on the [southwest flyover](../dalton-quad-stock-scout/)
is **SDU Main Building**, not Dalton Hall or the adjacent Steel Building.
The large block to the right represents the major Atlantic Veterinary
College wings. The [independent identification](REVIEW.md) links present-day
campus evidence to exact stock rows without copying imagery or map artwork.

The Main Building's [documented mansard](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=5897)
is missing from the game. A one-metre centre-surface raster does not
adequately describe its steep sides near the eaves. Both the proposed
mansard fit and a two-tier annex trial failed their fixed acceptance rules.
The apparent two-tier source evidence did not clear low-tier holdout.
**No mesh was produced.** The current stock roof is still present.
See [the fixed review](PRELOCK.md) and [the full result](FIT.json).

The larger AVC also has source support at more than one height. The
[descriptive flat-core screen](AVC-SOURCE-CORES.json) identifies 4,167
low-slope interior cells in separated elevation bands. The original flat
roof is about 10.16 m above or below the elevation of the median screened
reserved source cell in absolute error. This is an exploratory distribution:
the cores screen using the observed height and do not prove predicted
boundaries or independently qualify a new roof. The larger mass is
not one architectural volume or material; do not assign the values
to any wing without separate registration and fit.

## Offline replay for the rejected Main roof

Requires the repository's Node modules, Python GDAL, NumPy and SciPy.
The three geometry branches still use the original source players and
the [signed paired windows](../upei-skyline-height-source/).

```sh
REPO=/absolute/path/to/current/checkout
OUT=$(mktemp -d)
cp ../upei-skyline-height-source/windows/receipt.json "$OUT/receipt.json"
gzip -dc ../upei-skyline-height-source/windows/100-dsm-dtm.f32le.gz > "$OUT/100-dsm-dtm.f32le"
node --no-warnings --experimental-transform-types emit-stock.mjs "$REPO" "$OUT/stock.json"
python fit.py --enrolled "$OUT" --stock "$OUT/stock.json" --out "$OUT/result.json"
cmp FIT.json "$OUT/result.json"
```

The independent identity audit used an additional independently emitted
stock array, raw unmarked scout canvases and the exact archived [official
campus document](https://files.upei.ca/openhouse/upei_open_house_campus_map.pdf).
That reference document is not bundled. The public flight outside this
evaluation is unchanged.
