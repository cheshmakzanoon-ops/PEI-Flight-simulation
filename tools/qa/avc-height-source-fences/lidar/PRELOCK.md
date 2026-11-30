# Independent source representation: campus airborne point returns, before roof fits

NRCan CanElevation archived Prince Edward Island 2020 point cloud. Register the
exact stock city atlas q1200031 /100 and /93; /100 whole outer plus 2 m for a
masked edge witness. /93 only the separately declared NE contour sequence
38..44 plus 2 m, no southwest reuse. No point Z exposure until splits are
frozen. The older 1 m mosaic is context from the same vintage, not another
date. Absence of exact vertical datum declaration in LAS means later absolute
CGVD2013 height requires a separately established common hard ground reference.

Before releasing any Z: keep all non-synthetic, non-withheld, non-overlap
class-6 first returns conservatively within the assigned closed polygon +
2 m maximum. Require a 1.5 m unambiguous inner support, separately report the
old outline near band only by distance. Split always by exact source ID as
flightline proxy if >1 valid identifier is represented; choose the
highest-coverage held identifier spanning both at least 12 independent 4 m
cells and >=80 eligible returns; remaining train must have >=160 returns
across >=16 cells, otherwise use the literal spatial fallback. Source ID
rank only on counts, never measured Z. Spatial fallback: fixed UTM grid
(floor(X/4)+2*floor(Y/4)) mod4 = 2 held, immediate 1 m buffer parsed by
cell neighbours, fold 0/1/3 author. Under fallback separately report lack
of flightline independence. Duplicate x/y/GPS pulse identity excluded from
both, and non-overlap cannot be inferred solely from spatial separation.

This registration counts availability only. It does not validate eaves,
instantaneous survey/contact, current additions/roof, or any new geometry.
No photo/commercial acquisition or actual gameplay change.
