# Reuse live textures when preparing three scenery finishes

The existing wall finishes and woodland use original shared source
textures. The clone operation used to make temporary copies before
discarding them and restoring the original uniform objects. In the
pinned Three.js version, each temporary texture copy increments the
version of its shared image source.

The fitted-wall, Souris school wall and Miscouche woodland variants now
copy ordinary shader options without constructing those unused textures.
They borrow the same original uniforms as before and still add their
own local controls. This changes no artwork, geometry, source asset,
colour formula or draw placement. Explicit east-wall preview ownership
is not modified.

The tests reproduce the old shared-source change, check that preparing a
variant now preserves the texture object and its source version, and
check the actual Miscouche constructor and fitted-wall path. This avoids
discarded copies and spurious dirty flags during material preparation,
not a measured improvement in GPU upload counts, load time, or frame rate.

```sh
node --experimental-strip-types --test test/live-shader-uniforms.test.ts test/town-wall-optics.test.ts
npm run check
```
