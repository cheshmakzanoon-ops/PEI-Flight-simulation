# Kensington: soft building shadows

The local Kensington close inspection flight adds soft cast shadows from
the buildings already in the scene. The change helps their bases read
against the terrain without moving the buildings, reshaping the ground,
or changing the street or its markings.

The 0.5 m shadow raster comes from the mapped building shells and the
existing terrain in the simulator, not from aerial photographs. Seven
rays per ground sample estimate the cast shadow at the simulator's fixed
daylight angle. A softened edge and a baked exclusion keep the effect off
the original pavement. In the renderer the texture attenuates direct
sunlight only. Ambient lighting, surface color, and opacity stay
unchanged. The shading is simulated, not a record of real shadows at a
particular date or time.

The existing weather, traffic, camera controls and flight mechanics do
not change. This is local scenery work for the dedicated Kensington
profile, not a province-wide shadow system.

## Rendering checks

Open a local build at
`http://127.0.0.1:<port>/?departure=kensington-victorian-close-review`
and use the Standard Chase camera. These two matched flight comparisons
are lossless crops at the original 1200 × 760 render scale and device
pixel ratio 1:

- [Before and after: first view](kensington-daylight/matched-ground-light-1.webp)
- [Before and after: second view](kensington-daylight/matched-ground-light-2.webp)

The shadows darken the ground near the buildings. In both comparisons
the difference stayed in the ground effect and did not reach the flight
overlay. The road and building draws used the same geometry and materials
as before. Some edge pixels contain both shaded ground and unchanged
scenery. Blocking only the optional lighting module restored the
original ground lighting and left the building and street detail intact.
