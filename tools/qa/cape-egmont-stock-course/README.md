# Cape Egmont: original-only coastal course verification

The turn-off for this work is straightforward: no simulator terrain,
coast, water state, site art, control or original building ownership
changed. The test is about reaching a part of Prince County in normal
flight, and getting enough visible samples of both original subjects
in the two preregistered Chase views. The timber lighthouse from the separate studio remains
unplaced; nothing here certifies an actual approach or landing.

Two technical pre-Begin observer refusals were retained. Authentic
Three r187 builds the original normal stream at buffer version 1,
because it computes vertex normals. The two original index readers
(hedges and buildings) each fetched the identical signed index, while
the old q0230 range was received once. Correcting those measurement
assumptions changed neither app nor any fixed flight frame. Both
refusals ended before a trusted Begin and collected no flight images.

## Rejected start, then separately registered flight line

The first eastbound line registered real 421.322/535.265/824.422 m
positive/positive/exit paints. The first lighthouse cap and walls
were visible but the original neighboring house was not. Its entire
332-pixel projection contained zero opposed RGB response for that
owner, and 232 of those pixels were independently confirmed opaque
aircraft hull. Its old roof and walls did visibly respond in the
second window. This original course failed the first required
neighbor view and was not shipped or repeated.

A separately scoped pilot start moved 55 m north, not the camera or
the proof windows, with unchanged Three r187 application and source
terrain. It uses the same native 4× first-paint windows, complete
ownership checks, signed original triangle ranges, original context,
and no new assets. See COURSE-B-PRELOCK.md and the exact CPU/native
receipts for what was performed; do not treat the two different tracks
as a same-camera before/after of materials.

## Reproduce

Use Node 24, the repo's Three r187, Python with Playwright/NumPy/Pillow
and a compatible Chromium software-rendering setup. The original
baseline and mode/position are required; no HTML observer is included
in the shipping app. The CPU suite replays the actual old q0230
resident build and fixed solver with existing archive materials:

    node --experimental-transform-types tools/qa/cape-egmont-stock-course/verify.mjs
    node --experimental-transform-types tools/qa/cape-egmont-stock-course/verify.mjs --next-lon-word

Native observer code is a separate review build only. Its actual
transport, original program bindings and ordered delegate checks
are reported by the producer. The independent scorer additionally
checks the original PNGs, exact physical 4D→screen clip support,
semantic region and unchanged peer colors, not a raw GL-call trace.

From the exact route checkout, prepare a clean observer stage and run it
in two terminals, changing the example port if necessary:

```sh
P=tools/qa/cape-egmont-stock-course
W=$(mktemp -d)
python "$P/native-observer/prepare.py" . "$W/stage"
cd "$W/stage"
./app/node_modules/.bin/tsc -p app/tsconfig.json
node build.mjs
python qa/serve.py --port 4320
# In another terminal, from the same stage:
PEI_CHROME=/path/to/chromium python qa/capture.py --port 4320 --out "$W/raw"
```

Build the unmodified old reference from exact Q654 (46e7e8e5…) and use
its preserved output folder as the baseline. Separately build the exact
route source; do not use the same distribution folder for both:

    python "$P/check-ordinary.py" --baseline /path/to/q654-dist \
      --candidate /path/to/route-dist --out /tmp/egmont-ordinary-new \
      --chromium /path/to/chromium

The time allowance is wall clock for the software test. The actual
bookmark must still cover more than 660 m with no pilot input changes.
