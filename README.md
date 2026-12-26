# Pop-Up Town

Fly a red paper plane through a book at bedtime. Light six houses, collect six lines of poetry and deliver the last seven letters between moving clock hands.

## Play

Move the mouse, drag or tap with one thumb, or use the arrow keys or WASD. Follow the gold stars to the sealed envelope. The plane handles depth. A bump pushes it back for a moment.

The moon counts down four minutes of flight. You can still finish after midnight. Click, tap or press a key to enable sound. **M** toggles sound and **R** restarts the book. The game reads the reduced motion setting at startup.

## Run locally

Use Node.js 22.12 or later, npm and a recent browser with WebGL 2 and DecompressionStream support.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. To try the static build, run `npm run build` followed by `npm run preview`. Serve the contents of `dist/` together over HTTP. Keep the three `.mesh` files as binary assets. The game handles their gzip payloads itself.

## Record a run

Add `?debug` to the development URL. Press **1**, **2** or **3** to jump to a chapter, **H** to hide or show the interface, and **R** to replay the opening. For a clean shot of the tree, start with `?debug&level=2&hide`. These controls are excluded from production.

## How it was made

Astra helped build the three original Blender scenes *Paper Town*, *Tree* and *Hours*. This game reuses their geometry and palette, including the library shelves, desk lamp, reader, plane, houses, branches, leaves, clock faces, hands and gears.

The original Blender files and their authoring scripts stay outside this repository. The extracted meshes in `public/` are enough to build and play. With the original files available as `source-scenes/{Paper-Town,Tree,Hours}-wide.blend`, run `blender -b -t 3 -P scripts/extract.py` from the project root to regenerate the meshes. The script opens each scene in memory, cuts triangles at fold lines, simplifies bevels, groups parts around their pivots and packs quantized vertices into compressed files.

The browser builds the book, cover illustration, paper grain, route markers and lighting in Three.js. A vertex shader folds scored panels in opposite directions. Each branch follows its attachment point on the folding trunk. The turning sheet bends in narrow strips around the spine. The game uses a fixed tabletop perspective with automatic depth, small collision zones and independently moving clock hands. A screen pass adds soft focus and light spill. Slow frames reduce resolution and sampling.

The sounds are field recordings and Foley. See [ASSETS.md](ASSETS.md) for sources and licences. There is no music.

## Check the game

With Chrome installed, run `npm test`. Playwright starts a temporary local Vite server and flies all three routes with mouse and touch input. It advances the simulation between inputs, checks the ending and replay controls, and saves desktop and phone frames in the ignored `shots/` directory. The phone run emulates a 390 × 844 viewport in Chrome.
