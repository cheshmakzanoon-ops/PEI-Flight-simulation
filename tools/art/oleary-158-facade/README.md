# O’Leary: 158 façade study

This art source is not loaded by the player. It records what worked on an ordinary foreground building and keeps the next draft separate from what was actually observed.

| Evidence | What it shows |
| --- | --- |
| [Actual flight views](evidence/actual-matched-1x.png) | Two stock / first draft / revised draft comparisons at native pixel scale, using the same advancing flight poses. Only two walls were replaced in the revised draft. |
| [Detached full-shell study](evidence/all-sides-detached-1x.png) | Two projections using recorded views and a six-wall shell with 28 backed openings. This is an offline study, not another flight capture. |

The rebuilt walls divide the height into three levels. Windows have a sill, reveal and back surface, rather than a mark painted on the wall. The model preserves the stock footprint, roof and gable faces. Heights and openings are authored, not measured architectural details. No Street View imagery is included.

The literal in-flight comparison preserved the other source draws and restored the stock frame exactly. [Scope counts](evidence/native-scope.json), [crop hashes](evidence/crop-provenance.json) and [source pins](evidence/source-pins.json) document that narrow claim. This does **not** validate architectural identity, foreground occlusion, terrain contact, the full-shell flight appearance, or runtime eligibility at additional viewports. Inspect low-mounted windows, roof detail and ground contact before considering integration.

## Rebuild the detached models

From the repository root with the player dependencies already installed:

```sh
bash tools/art/oleary-158-facade/reproduce.sh "$PWD" "$(mktemp -d)"
```

The output directory must be empty. The script uses the player's pinned Three.js r187 and verifies both generated model hashes. It does not regenerate the native flight screenshots or install either model. Stock footprint provenance is AEB 2020; see the player’s existing dataset attribution.
