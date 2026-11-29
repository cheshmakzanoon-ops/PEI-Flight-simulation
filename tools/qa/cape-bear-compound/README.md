# Cape Bear: compound render qualification

This is a developer-only replay of the relocated museum lighthouse. It is **not** a new departure, stock scenery change, aircraft contact change, or model of the separate operating light. The replay builds a private copy of the simulator. It follows the [stock sightline](../cape-bear-sightline/README.md) using an ordinary Standard Chase flight and temporarily compares the available art and terrain on the same frame.

## Reproduce the recorded runs

Use the [recorded source revision](https://github.com/cheshmakzanoon-ops/PEI-Flight-simulation/tree/c3d03fcf3903b9fe42ac354f10601d9155508546) for the exact native replays below. The current game now includes a separate playable Kings County terrain owner, so the archived Cape receiver is not inferred from the latest checkout. A fresh detached worktree does not change the branch you are using:

```sh
ARCHIVE=$(mktemp -d)
git worktree add --detach "$ARCHIVE/replay" c3d03fcf3903b9fe42ac354f10601d9155508546
cd "$ARCHIVE/replay"
npm ci
```

After that, run the individual commands below. The checks still reject a changed historical source owner rather than updating its signatures. To keep the latest replay scripts, run them from the current branch and use `--source-root "$ARCHIVE/replay"` when preparing the private copy. The recorded application and static sources still come from the detached worktree.

## What the test checks

- **Source ownership.** A sealed capsule checks the exact index and vertex data of both terrain surfaces, all six full stock building streams and their 42-vertex subject range, and the original canopy and shadow shaders. One independently reproduced JavaScript projection variant changes the building's X origin by two representable position steps and only the *full* UV digest; the subject UV and all five other streams stay exact. The exact transform selects the matching profile, rather than weakening the digest checks.
- **Ground and woodland.** The detached [dated 2020 elevation study](../../art/cape-bear-study/README.md) supplies the local terrain. The replay allows exactly 245 unchanged original woodland owner tuples, moves the stems of 82 (not any shade inputs), and resubmits only the 113 original intersecting shade roles. Its 9,136-vertex, U16-indexed replacement preserves every corner attribute and the 12,503 triangle sequence of the unindexed study. This concerns the original generated tree layer, not a literal tree survey or opt-in woodland volumes.
- **Tower and lower strip.** The reconstructed exterior is original Three.js geometry; no source pixels are used. The recorded footprint supports location, not compass orientation. A small neutral strip follows the proposed surface with no wider footprint. It retains 2,820 old triangles; four underside triangles are exchanged for 40, with the original eight material groups. This is an inferred model-to-ground seal, **not** a surveyed foundation or claim about hidden contemporary features.
- **Rendered comparison.** In the [recorded private replay](recorded-native.json), two real Chase samples 52.31 m apart show **320 and 1,111** tower pixels differing by more than 5 RGB levels against the same frame without the tower. Alpha and immediate restoration are exact, with no WebGL errors. The early view mainly shows the red lantern. Both views obscure the bottom of the tower and do not independently qualify the visible seal. The work adds 9 draws and 18,887 submitted triangles in these test frames, not an FPS result.

## Independent coverage and the lower base

The [additional native isolation replay](recorded-isolation.json) signs the touched canopy stems and original shade roles separately, before and after seating them on the detached ground. Both ordinary Chase samples have zero RGB differences outside the corresponding visible support. An independent black/white pair also marks the unchanged ocean plane and original shore curtains. The complete candidate leaves all **249,477** and **288,823** fully visible stable water/curtain pixels byte-for-byte unchanged. This does not classify mixed antialiased edges as fully water or certify every shoreline angle.

The optional actual **Scenery** camera looks farther down from a second, private departure. It exposes the model's lower courses and compares the same view with and without the inferred lower seal. In that recorded frame, **44** pixels changed when the seal was added, while alpha, all 25 source pins, and the restored viewport remained exact. The seal does not expand the footprint.

![Actual private Scenery camera comparisons, not installed game scenery](base-look-comparison.webp)

Neither replay changes the live contact sampler, streamer, or regular dispatch options. Ordering across unsettled stream cohorts, the real present-day site, and installed collision are separate gates before any scenery installation.

## Reproduce

With Node and `npm ci` already complete, plus Python Playwright, Pillow, NumPy, and a WebGL2 Chromium executable, run from the repository:

```sh
WORK=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$WORK"
PEI_CHROME=/path/to/chromium python "$WORK/qa/capture.py" "$WORK" 4729
PEI_CHROME=/path/to/chromium python "$WORK/qa/capture.py" "$WORK" 4730 --base-look
```

It uses loopback, never requests external imagery, and writes reports and frames to `$WORK/evidence` and `$WORK/evidence-base`. Add `--all-frames` to retain all intermediate marker PNGs. The recorded run used PEI Flight Sim commit `f74b1af`. Later changes to the protected owners may require a new reference rather than automatically passing.

## Independent flight-contact probe

The [separate contact fixture](recorded-contact.json) exercises the actual compiled game's `World.surface` interface without retaining any changes to the active flight. It reads the signed archived ground and independent apron weights, checks the two exact engine registrations, and subtracts a Float32-matched original child rather than leaving a rounding step along the edge. **264** carrier-edge queries and **153** stock wet queries return the original heights exactly. A 180-step neutral test gives identical stock and trial flight states. A deliberately below-surface copy of the aircraft, not the actual user plane, switches from flying to contact under the candidate and returns exactly to the old result after restoration.

The method is restored synchronously before the next ordinary frame. This test does not install the ground on the map, approve streamed handoff, or certify airport or emergency flight use.

```sh
CONTACT=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$CONTACT" --contact-probe
PEI_CHROME=/path/to/chromium python "$CONTACT/qa/capture_contact.py" "$CONTACT" 4731
```

## One-frame all-owner rehearsal

The [atomic fixture](recorded-atomic.json) checks an integrated native frame, not just separate numerical replies. The ground, existing woodland stems, shade, original tower substitute, and contact interface have to pass one shared preflight. A deliberate partial-write failure restores the full ordinary framebuffer and old contact. A subsequent successful attempt makes the same visible result as the signed visual trial, applies the trial contact, and then restores both exactly. The real test aircraft state is never stepped or replaced by this transaction.

The fixture cannot prove a durable active scene across frame or streaming boundaries. In particular, the prepared shadow and woodland owners must still be validated when the stock terrain or forest changes. The simulator does not ship the Cape preview or a Cape contact change.

```sh
ATOMIC=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$ATOMIC" --atomic-probe
PEI_CHROME=/path/to/chromium python "$ATOMIC/qa/capture_atomic.py" "$ATOMIC" 4732
```

## Ordinary-frame lifetime and requested unload

The [native lifetime replay](recorded-lifecycle.json) keeps the same five scoped owners active across **23 ordinary advancing renderer calls**, spanning **20.69 m** of neutral virtual flight. There is exactly one scoped shade submission in each frame and the trial ground contact stays constant at the reference point. When the test requests an unload, it observes the original contact again and rerenders the restored ordinary frame exactly. The private departure runs its ordinary flight solver and Chase camera; the probe does not reset or move either during the span.

The receipt proves a requested return to stock over this stable span, not an automatic eviction or a recovery during low contact. The stock and candidate still need shared lifetime checks when scene owners genuinely arrive, disappear, or change revision.

```sh
LIFE=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$LIFE" --lifecycle-probe
PEI_CHROME=/path/to/chromium python "$LIFE/qa/capture_lifecycle.py" "$LIFE" 4733
```

### Native owner retirement

In the [separate ordinary-flight retirement check](recorded-natural-retirement.json), the preview remains active for **34 naturally advancing frames and 77.03 m**. The ownership check then stops accepting the live scene during the ordinary update. Without a requested unload or a synthetic mutation, the replay returns to the original ground contact and the repeated restored framebuffer is byte-for-byte exact. This receipt does not identify the exact owner sub-condition that retired, cover near-ground handoff, or enable the preview.

Run this opt-in check as a separate test against the same private build:

```sh
PEI_CHROME=/path/to/chromium python "$LIFE/qa/capture_lifecycle.py" "$LIFE" 4734 --expect-native-owner-change
```

It writes `$LIFE/evidence-natural` without replacing the requested-unload evidence.

### Dated window-face bearing

[Hayden Soloviev's 1 July 2025 photograph](https://commons.wikimedia.org/wiki/File:Cape_Bear_Lighthouse_and_Marconi_Station.jpg) (CC BY 4.0) shows a narrow window-bearing face beside a broad blank face. The original detached art presented two blank faces at that source bearing. Using the image's camera coordinate and the mapped lighthouse seat, only the +270° relative quarter-turn matches the visible face pair in the [four-way source check](dated-window-source.json). This is an inference about face orientation, not a survey of absolute yaw or of today's finishes. No source-photo pixels are used in the model or included here.

![Same in-game Scenery camera frame cropped to compare the prior and corrected art bearing](native-bearing-close.webp)

The art quarter-turn preserves glazing, UVs, material order, elevation, and topology. The site transform and lower seal stay in their original frame. The artist model is still detached from the playable map. In [two ordinary Chase frames](recorded-bearing-chase.json) and [a near Scenery frame](recorded-bearing-scenery.json), the art bearing changed 126, 204 and 566 RGB pixels respectively. All changed pixels were on independently marked old or corrected tower coverage. Water and curtains, alpha, render submission order and counts, and restored stock pixels passed the same-frame checks. The photo angle and Scenery camera angle differ; the latter is not a reconstruction of the photograph.

```sh
BEARING=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$BEARING" --dated-bearing
PEI_CHROME=/path/to/chromium python "$BEARING/qa/capture_bearing_flight.py" "$BEARING" 4752
PEI_CHROME=/path/to/chromium python "$BEARING/qa/capture_bearing_flight.py" "$BEARING" 4751 --base-look
```

### Woodland changes during flight

The [attributed ordinary retirement](recorded-woodland-retirement-detail.json) identifies why the old guard declined a real frame. The province woodland roster changed from 12,452 to 12,597 entries. All 245 local casters moved to different slots, but every local signed coordinate, stem, shape and hedge word still agreed. No other ownership check changed in that replay. The original ground contact and the repeated restored framebuffer were exact.

A [separate typed rebind replay](recorded-typed-woodland-rebind.json) keeps the local ground and contact registered while the ordinary woodland stream changes generations. The recorded run keeps the lease for 41 advancing frames over 104.05 m. It revalidates the 245 signed local roles and remaps the 82 reseated roots and 113 shadow owners onto the new slots. The test reuses the current world query without replacing its public method. Contact at the measured reference stays at 9.943772 m through the rebind and returns to 6.706798 m on requested safe unload. Each active frame has one scoped receiver submission and the repeated restored framebuffer is identical.

The rebind fixture uses the prior art bearing. It does not combine the independently tested dated orientation with typed contact. The install is confined to the private browser replay, on a high, ordinary Chase trajectory. It does not exercise an unsuitable low-altitude return to stock, forced terrain LOD retirement, an asynchronous owner release before physics or per-frame exterior isolation after rebinding. The measured point is not a whole support surface. There is no playable integration or device performance result. Before a player mode is considered, a render-and-contact fence has to make ownership decisions before the fixed-step solver, not solely inside a later draw.

```sh
RETIRE=$(mktemp -d)
REBIND=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$RETIRE" --attribute-native-retirement
python tools/qa/cape-bear-compound/prepare.py "$REBIND" --typed-woodland-rebind
PEI_CHROME=/path/to/chromium python "$RETIRE/qa/capture_lifecycle.py" "$RETIRE" 4753 --attribute-native-retirement
PEI_CHROME=/path/to/chromium python "$REBIND/qa/capture_lifecycle.py" "$REBIND" 4756 --typed-woodland-rebind
```

### Dated art and typed contact together

The [joint native replay](recorded-dated-bearing-typed.json) seats the +270° corrected artwork before the same lower seal. During a normal moving Chase approach the five-role lease survives one authentic woodland rebind and then returns to stock, after **43 advancing frames over 105.78 m**. The local height query remains available while all 245 signed caster roles move to the newest submitted slot layout. The original contact, stock render and repeated stock pixels return on safe unload. The initial same-frame tower, water, woodland, shade and restoration controls passed with no external requests. Later moving frames check the typed reference and renderer ownership, not a fresh independent color mask in every image.

The aircraft itself remained high above stock water on this path. This is not a terrain-contact-under-wheels test, a proof of low-altitude owner withdrawal, an independently recaptured old-vs-new bearing A/B, or a player option. The dated-bearing Chase/Scenery comparison above separately isolates the visual artwork rotation. Solid tower or tree collisions are not implemented by the height query.

```sh
BOTH=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$BOTH" --typed-woodland-rebind --with-dated-bearing
PEI_CHROME=/path/to/chromium python "$BOTH/qa/capture_lifecycle.py" "$BOTH" 4759 --typed-woodland-rebind --with-dated-bearing
```

### Controlled owner loss near the ground

The [low-clearance fixture](recorded-low-owner-loss.json) starts from the ordinary moving Cape test, then explicitly places a reproducible **virtual** near-gear witness over the measured terrain. The source authority is withdrawn by replacing the actual leased terrain geometry pointer with the retained original pointer. This is not a claim that the private departure naturally descends to this point.

- **Before the fixed solver:** the original pointer mismatch blocks the new frame. Across 211 held cycles, no fixed flight step occurs and pilot state, clock, and accumulated time stay unchanged.
- **Before presentation:** one speculative fixed step occurs before the late mismatch is observed. The tested pilot state, clock and accumulator are restored; no potentially mixed frame is presented.
- At both phases, two compositor captures of the held canvas match byte-for-byte in RGBA. The test restores only its own known pointer, moves back to the previous witness flight state, checks normal drawing again and verifies exact stock contact and image on safe unload.

The late test does **not** promise a full rollback of every subsystem update (for example, cameras, vegetation streams or transient offscreen resources). Natural low-altitude ownership loss, arbitrary foreign-pointer replacement, a user-facing restart flow, and a hard device benchmark are still open. The fixture is isolated from every playable build.

```sh
LOW=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$LOW" --typed-woodland-rebind --with-dated-bearing --test-low-owner-loss
PEI_CHROME=/path/to/chromium python "$LOW/qa/capture_owner_loss.py" "$LOW" 4758 --typed-woodland-rebind
```
