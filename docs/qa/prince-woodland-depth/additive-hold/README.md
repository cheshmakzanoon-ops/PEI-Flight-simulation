# Prince woodland: additive branch rehearsal held

The original Prince County woodland flight and tree cards stay unchanged.
This detached rehearsal put physical branch and leaf geometry among twelve
eligible stock trees without removing the old cards. It demonstrated real
depth in flight, but the result looked too dense and too obviously layered
over the old crowns. It is not a playable option or a scenery release.

![Two matched 1:1 primary Chase views, with the original cards at left and unchanged cards plus the detached branches at right](native-primary-comparison.webp)

The pilot used the same normal Chase departure as the
[original stock-only visibility study](../README.md). At the first actual
frame after each 120 m and 240 m threshold, the original and detached
scenery were rendered in the same frame. A second natural frame just
over 5 m later tested motion. All four images were observed at 1,200 ×
760 with 4× multisampling. No pose, camera, route, model, or threshold
was chosen from the final images.

| Actual travel | Strong changed pixels | Silhouette increase | Fully marked far pixels changed | Result |
| ---: | ---: | ---: | ---: | :--- |
| 121.9536 m | 21,624 | 15.989% | 12 | Hold |
| 126.9664 m, companion | 28,481 | 17.845% | 4 | Hold |
| 241.7226 m | 14,778 | 11.447% | 18 | Hold |
| 246.7371 m, companion | 18,962 | 13.654% | 2 | Hold |

Strong means a change of more than two RGB levels in at least one
channel. The frozen limits were 8% increase for the selected group, 15%
for any one crown, and no change to fully marked far controls. For
example, role 3 grew 61.532% in the early primary and role 12 grew
25.350% in the later primary. The archive retains both original and
detached RGB values for all 36 far-control counterexamples. These are
observed visibility or colour changes under the new branches, not
evidence that the underlying far trees or their assets were altered.

The actual original aircraft, rails/structures marked by the available
hardscape control, and near foliage controls remained byte-exact in all
four comparisons. The thirteenth registered identity never received
the branch layer; its original opaque samples in the late views were
unchanged. There was no RGB spill outside either the actual branch mark
or a separate unpadded closed-pixel projection of the indexed branch
faces. Original shadow and other stock draw signatures, alpha, repeat,
and rollback remained exact for these comparisons. The detached
subject added three or four draws, with 10,882 or 10,528 triangles
respectively. These are work counts, not a measured performance result.

The geometry nevertheless demonstrated genuine parallax. A fixed grid
in actual indexed branch triangles found matching, fully decoded
triangle and tree identities across each pair. Five early and four
later old roots had matching visible near/deep stations that passed.
For example, one early pair was 3.462 m apart in camera depth and moved
8.236 native pixels differently over a true 5.013 m advance. A stronger
depth signal did not make the broad dark double under the aircraft or
the repeated foliage edges convincing at actual size. The optical and
art verdicts both stay **HOLD**.

## Reproduce the negative evidence

The [frozen rules](PRELOCK.md), [independent calculation](independent.json)
and [exact native receipt, compressed](native.json.gz) link the whole
study. See the [direct count results](direct.json) or run the
[full detached source replay](../../../../tools/qa/prince-woodland-additive/)
without changing production source. The initial observer failed to compile its dynamic fragment
output indexing, so it produced no visual evidence. The
[only approved observer repair](observer-repair.json) replaced that
diagnostic syntax with literal channel writes; no art or gates changed.

Run from the repository root with Python, NumPy and SciPy:

```sh
python3 -B tools/qa/prince-woodland-additive-hold/capsule.py \
  docs/qa/prince-woodland-depth/additive-hold
```

The capsule reproduces the numeric negative, including protected
counterexamples, exact candidate triangle envelope and same-corner
depth, from archived masks, actual resolved-pixel deltas and sealed
position/index words. The PNG and decoded RGBA hashes of all 172 observed arms are
retained in the native receipt. The capsule is intentionally **not**
a reconstruction of those full original PNGs or an alternate
renderer. If the unmodified acquisition folder is available, add
`--raw /path/to/original-readbacks` and install Pillow to rederive every
archived array and validate every original PNG and decoded RGBA hash.

No owned route, public tree asset, tree species claims, stock shadow,
flight physics, user option, or release renderer changed.
