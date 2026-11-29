# Detached North Cape contact light: pre-output geometry and appearance lock

No change to the sealed Standard source or main. This is an original, bounded
simulated occlusion study, not a new photograph, land survey, ambient model,
real weather claim, or proposed product default.

- Reuse original near opaque tower (3,910 triangles; no glazing), performed
  analytic clipping against signed regular N112 tile **5-0** triangle **20151**.
  Original low-course anchor and actual installed height stay exact. The
  signed prior point-sun SDF is a reference: the centered re-projection must
  produce its same decoded words, not just a similar silhouette.
- The illustrative sun is the existing World direction, with a fixed 0.265°
  angular radius: one center sample, six points at sqrt(4/13) radius, and
  six at sqrt(10/13), staggered by 30°. Equal-area annuli and equal sample
  weights; a bounded quadrature approximation, not the original atmosphere
  model nor exact continuous sun visibility. Project typed triangles along
  each direction after clipping physically below-plane pieces. Union before
  averaging. Same 450×302 cells at 0.05 m with 4×4 per texel; no expanded
  bounds or retakes. Any projected above-plane vertex outside the signed
  triangle or less than 0.25 m from texture edge is a hard HOLD. Complete
  pack rectangle signed edge reserve >0.15 m, independently checked.
- Encode only fractional original daylight blocked. One local 135,900-byte
  R8 clamp/linear no-mips texture. Borrow original live imagery/cover/sun
  uniform slots; remove only the original 0.31 × actual light direct term
  according to coverage. Preserve original 0.90 ambient, stock base and
  fine aerial, detail feather, downstream mist, output transforms and alpha.
  No fill, color cast, radial AO halo, alpha, depth, geometry, sky or wind.
- Runtime filter: original world derivatives, deterministic four-point
  Gauss footprint sample at ±1/(2√3) of each derivative; soft edge bound
  defined by tap and native bilinear reach; fade of unresolvable ground
  footprints 2.65→4.65 m and slant 405→625 m. No pose-based interpolation or
  arbitrary strength. The slight taper sacrifices blurry extreme sampling
  rather than drawing a clipped rectangle. Footprint projected from actual
  stock native cameras is CPU feasibility only, not visible pixel evidence.
- Future independent native opt-in case only: first genuine neutral Chase
  window 286–292.5 m, then 407–413.5 m, and original exit 610–616.5 m.
  Same-RAF stock/variant-off/on/opaque palette/stock restore/repeat with
  authenticated normal exact receiver; ≥15 stronger-than-two pixels at
  each primary, plus artist review of attached contact/coherent sun, no
  outline, hard mask box, skylight wash or obvious pulse. Original body,
  glazing and unrelated actors, ground program fields, carrier, alpha and
  submissions exact outside the scoped ground term. Do not claim genuine
  native purity or temporal performance from static computations. No
  renderer, browser or new source in this task.
