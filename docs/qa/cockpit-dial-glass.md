# Cockpit | instrument covers

In any normal departure, press **V** to open Cockpit. The four existing
analog instruments have shallow covers beneath their metal bezels. The
light is a restrained view-dependent reflection of the sky already in
the scene, not a photograph or a new texture download. The labels,
needle angles, older faces and panel remain in place.

![Unscaled native view of the original panel and the glass covers stacked vertically](cockpit-dial-glass.webp)

The covers clear the minimum bezel radius by at least 0.64 mm. Mesh ray tests
check clearance from the existing hands at 720 rotation angles on each
dial, including the longest hand tip. The glass uses normal depth
testing with the same logarithmic depth as the panel. It does not
write depth or join the aircraft's shadow geometry.

In the [two matched native Cockpit views](cockpit-dial-glass.json),
only the projected covers changed: **47,357 and 47,376** RGB pixels,
zero outside the conservative cover masks, alpha unchanged. Every
sample in the original bright detail mask stayed at least 90% as
bright, and the stock frame restored pixel for pixel. The existing dial artwork and aircraft state were the same in both arms.
The scene gains one draw and 384 triangles while in Cockpit. It does
not draw the covers in external views. This is not a calibrated
display, aircraft or frame-rate result.

## Looking along the bezel

The reflection fades when the view ray leaves the original gauge
aperture over the bezel’s full axial span. The first glass pass touched
some distant bezel pixels from the oblique pilot angle. In the updated
comparison, zero pixels in either independently marked original bezel
set changed. The Wide Chase control also kept the original frame and
render counts exactly. The production runtime does not contain the
comparison hooks.

To replay the real cockpit and exterior comparison without editing the
checkout, install the locked npm dependencies and Python Playwright,
NumPy and Pillow. From the repository root run:

    python3 tools/qa/cockpit-dial-glass/replay.py --out /path/outside/repo/new-directory --chromium /path/to/chromium

The output records native before/after/restore frames, both bezel marks,
and the exterior control. Exact counts can vary with device or driver;
the custody and differential gates are the useful checks.
