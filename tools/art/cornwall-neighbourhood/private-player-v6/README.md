# Cornwall and Kensington private V6 preview

This private local update adds two physically recessed virtual façade
replacements on the opt-in Cornwall sightseeing pass. It retains V5's pitched
roof material, Kensington four-façade option and Broadway corner option. It is
an update for the exact original private playtest ZIP, not a separate download,
public deployment or new Standard scenery.

## Scoped geometry

One exact Cornwall source chunk is unchanged until trusted opt-in and
the original Scenery eye reaches its existing range. Between 155 and 370 m
of aircraft travel the established /404 roof material may render. Between
220 and 293 m it can also retain the exact original vertex attributes and
roof marker but skip twelve vertices through one exact element array, while
rendering one 436-triangle opaque batch for two wall faces. In all other
cases there is no authored wall batch. In the ordinary/disabled controls
the full original building geometry and material remain intact.

The old returns, exact footprints, roof planes, streets, terrain and flight
are not edited. All 281 non-code assets are bit-identical to V5. The source
diff affects only the Cornwall optional path and its button. V5 source
manifests establish the six touched or new source files; the included
base and patch reproduce their exact before and after SHA-256. The assembler
uses the verified original and V5 ZIPs to reproduce V6 byte-for-byte. V6
only needs the base ZIP at playtime.

## Limits

The two source-modelled shells use original artistic window spacing, paint and
material; no historical or current fenestration, real building colour or street
geometry is inferred. Other house faces and the rest of the neighbourhood
remain stock. The transition into and out of the study interval is a hard
switch; it is not an assertion of smooth blending or photorealistic motion.
Passive moving native evidence proves that the correct buffers and shaders
were submitted with advancing actual camera matrices, not universal hardware
performance or scene-wide visual parity. See the two prior matched native cuts
for literal 1× optics.

## Package QA

Native SwiftShader tests at 1200×760 and 1280×720 used the exact physical ZIP
and literal DPR1 views. They compared real opt-in, real camera cycling out and
back inside the composition aperture, ordinary Begin, and launcher-original
scenery. Both complete flow cases rendered stock, roof-only, composed,
roof-only again, and original after the range. The independent proofs show
15/16 moving composed frames over approximately 68/66 m of actual native
eye travel. The failed earlier slow-style camera-cycle interval is retained
separately. It did restore stock, but returned too late for the aperture test;
the subsequent test kept the same preview build and used four real V key
presses with no extra render waits between the last three. Those two runs
each yielded three independently advancing original Scenery frames inside the
same interval. The ordinary/disabled controls never drew either treatment.

The renderer check is not a smoothness benchmark. In the first flow test,
three exact optional stock sources timed out and naturally recovered with
authenticated complete content before Begin; no optional failure remained
unresolved. The other exact case details, pinned and replayable from the
individual native receipts, are included in qa/.

The exact V6 legacy launcher smoke also rendered the older Kensington and
Broadway meshes, then returned to stock after an actual camera cycle. The
Broadway smoke recorded source index and optional hedgerow aborts while the
expected old option and fallback still rendered; that check does not certify
those optional detail transfers. Their data is unchanged from V5.
