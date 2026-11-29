# Cape Egmont detached art

From the root, after `npm ci`, run:

```sh
./node_modules/.bin/vite tools/art/cape-egmont-detached --host 127.0.0.1
```

The default view shows the whole tower. Add `?deck` for the lantern and
`?weather` for the original close-up cedar finish. To rebuild and
check all three views with Playwright:

```sh
./node_modules/.bin/vite build tools/art/cape-egmont-detached
python tools/art/cape-egmont-detached/capture.py --dist tools/art/cape-egmont-detached/dist \
  --chromium /path/to/chromium --out /tmp/pei-egmont-studio
```

[Survey, appearance references and limitations](../../../docs/qa/cape-egmont-detached.md).

## Optional molded cornice comparison

On the same detached studio, add `?cornice` to see the separate rounded
painted-timber profile beneath the existing gallery. Compare the identically
framed `?joinery` and `?joinery&cornice` or `?deck` and `?deck&cornice`.
The default still builds the original landmark. None of these URLs is a
flight departure. See the [bounded cornice study](../../../docs/qa/cape-egmont-cornice-study.md)
and the [pre-native proof](proof/cornice-prelock.md).

The existing local materials, survey comparisons and old factory remain
unchanged outside the documented trim. Source-only tests and exact original
stock/route replay, from the repository root:

```sh
node --experimental-strip-types --test tools/art/cape-egmont-detached/verify-molded-cornice.mjs
node --no-warnings --experimental-transform-types tools/art/cape-egmont-detached/proof/siting-cpu.mjs \
  | cmp - tools/art/cape-egmont-detached/proof/siting-cpu.json
```
