# Fired-brick whole envelope, specimen 17

Detached architectural interpretation in Three.js. Exact inherited virtual proportions: ten exterior walls, eight authored original **flat** cap triangles, 290.472294 m² source plan, the same .350804m variation in the old toes. Never substitutes a pitched roof or assigns a property/street identity. The unseen underside just closes the old toe curve. No world transform, true foundation/floor or grade, modern color/survey inference, or app installation.

The finished major face retains its 27 illustrative physical .22m recesses, .115m maximum sill projections, old long-face positions, normals, and baked material maps exactly. Different returns use a metre-based stretcher-and-header brick bond, warm-buff weathered mortar and cut stone, three quieter staggered stories of timber sash and genuine .22m shadowed recesses. The taller West return and larger rear have distinct groupings. Five existing-layout openings receive seven-piece segmental voussoir **ornament above the rectangular reveal**, not a claimed historically arched window. Low-profile quoins, two sandstone stringcourses, and a paired shallow cornice remain below the original flat roof line; all newly projected return accessories ≤.091m with source prism and physical enclosure tests. Graphite matte material is on the original exact roof triangles only; no parapet, roof pitch, invented wing, artificial lighting in the map, or photo assets. The separate original-only wide flight projection is not an invitation to install or a guarantee of visibility.

The GLBs in dist/models are standalone opaque glTF 2.0; nine embedded sampled images total. brick-17-envelope.glb has 4,728 triangles, 19 material primitives and 4.74MB. brick-17-control.glb has 36 pure reference triangles, old catalogue base pigments, and no texture maps. Control is **not the live stock lighting/window shader**. The tiny neutral cut-section base in the gallery is display-only and not in either GLB.
Optional served dist view: ?mode=finish|control&lens=front|wing|roof|detail. Exact scene matrices/actual loaded GL resource minimal metadata exposed via window.envelopeStudyReady. Device and human optics untested on this build here.

Recipe: Node 24 with exact Three.js r187 plus current pinned Vite and strict TypeScript:
- node --experimental-transform-types --no-warnings export-envelope.mjs finish EMPTY-OUTPUT.glb
- node --experimental-transform-types --no-warnings export-envelope.mjs control DIFFERENT-OUTPUT.glb
- node_modules/.bin/tsc && node_modules/.bin/vite build
- node --experimental-transform-types --no-warnings --test envelope.test.mjs
- Optional signed old source replay: node extract-envelope.mjs ORIGINAL-Q-OWNER-DIR CANONICAL-owner.generated.ts EMPTY-LOCAL-SHELL.ts && node --experimental-transform-types --no-warnings verify-body.mjs ORIGINAL-Q-OWNER-DIR

Integer original-row metrics and independent physical/typed checks complement each other. The earlier two failed /73 ordinary families and opposite Wide /73 experiment remain untouched.
