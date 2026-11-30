# Kensington | First original-shader comparison stopped safely

The first native pass reached the actual Scenery flight. It stopped
before either neutral branch submitted. The existing road shader linked
an aggregate texture sampler with the stock null placeholder. The new
custody check did not yet distinguish that intentional inactive input
from a missing active texture, so the original material stayed in use.

The original and emergency stock repaint matched every pixel and each ran
178 recorded native commands. Two separate older world resource requests
were canceled during the run; this is recorded, not dismissed as harmless.
No road or verge colour, geometry, frame-rate or public installation claim
follows from this test.

The [native receipt](evidence/NATIVE-HOLD.json) and source are preserved so
the next test can address the exact stock input instead of relaxing the
check for every missing texture. The candidate effect remains disabled.
