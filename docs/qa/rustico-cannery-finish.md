# North Rustico Harbour · Wall finish near the cannery

Choose **North Rustico Harbour · coastal pass** and start in the ordinary **Chase** view.
In the tested Standard 1200 × 760 profile, two walls of the existing
in-game shell near The Rustico Cannery can use a warmer matte finish.
The model is a simplified proxy, not the surveyed building. The new finish
reduces repeated markings and keeps the lower window rhythm visible.

![Original and retouched simulator walls at two identical simulator viewpoints, shown at original pixel scale](rustico-cannery-finish.webp)

## What changed

This is original material work on two existing wall faces, not a measured
record of the building's cladding or openings. The roof, footprint, vertex
data, ground, houses nearby and flight controls are untouched. Harbourview
Drive retains its independently verified [road finish](harbourview-drive-asphalt.md).
The variant borrows the existing opaque wall draw rather than adding a second
building or texture asset. It is optional: when the exact existing owners
and rendering profile are not ready at departure, the original walls draw.

## How it was checked

At two genuinely flown poses, the matched software-rendered comparisons found
643 and 858 wall pixels changing by at least 8 RGB levels. The rest of each comparison stayed
unchanged, including the HUD and alpha. Zeroing the material change and
restoring the original draw each reproduced the original frame byte for byte.
The road stayed active in every comparison. These captures verify the localized
appearance, not timing or performance.
