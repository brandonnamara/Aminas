# three.js 0.170.0 (vendored, Phase 22A)

Copied from the npm package `three@0.170.0` (MIT, see LICENSE), the exact version the game previously
loaded from cdn.jsdelivr.net. Two files differ from the package by one import line each (below). Do not upgrade it here: replace the folder as a whole in a dedicated phase.

| File | From the package | sha256 | Change |
|---|---|---|---|
| build/three.module.min.js | build/three.module.min.js | 08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7 | none |
| examples/jsm/loaders/GLTFLoader.js | same path | 5d1696e320580d02d672a818266f185e9115caa396579e24a562ca01f65f889d | `from 'three'` → `from '../../../build/three.module.min.js'` |
| examples/jsm/utils/BufferGeometryUtils.js | same path | 88cd6d094e1c6bb02ea22540da4b88492b2948d9b6a41421a7a0bf196f1e03c3 | `from 'three'` → `from '../../../build/three.module.min.js'` |

The bare `'three'` import is rewritten to a relative path, so no import map is needed (import maps need iOS 16.4).
Every module therefore shares one three.js instance, as the CDN's `+esm` builds did.
