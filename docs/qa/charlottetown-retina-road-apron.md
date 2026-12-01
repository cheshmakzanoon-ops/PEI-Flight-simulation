# Charlottetown pavement and apron on a high-density display

Only the existing Charlottetown pavement and apron finishes are included
in this display change. The tested Standard/Chase viewport is
1200 × 760 CSS at device pixel ratio 2. The existing renderer cap gives
1800 × 1140 physical pixels. The 1× paths, source maps, road alignment,
terrain, markings and handling are unchanged.

The clean result compares two real Chase views, identifies both original
asphalt receivers and signed surface roles, and verifies their common
camera with the road-adjacent walls and pavements. A real view change
to Cockpit returns these two receivers to the original shading instead
of borrowing the Chase materials in an unsupported composition.

This enables two local artwork paths on a narrow tested setup. It does
not establish support for every high-density viewport or hardware,
simplify navigation, or provide a frame-rate estimate.
