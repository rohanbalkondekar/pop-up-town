# Pop-Up Town

Fly a red paper plane through a book at bedtime. Light six houses, collect six lines of poetry and deliver the last seven letters between moving clock hands.

**[Play it in your browser](https://rohanbalkondekar.github.io/pop-up-town/)** · [Prompts and build transcript](TRANSCRIPT.md)

## Play

After each page unfolds, the camera sweeps down behind the plane. Point at the gold rings with the mouse or tap or drag with one thumb. With the arrow keys or WASD, steer left, right, up and down. Follow the gold rings to the sealed envelope. An arrow points to targets around corners.

The plane follows a guided route. You control its height and side-to-side position as it banks through turns. The plane keeps gliding even when you let go. It steers toward each ring on the final approach. Line up early for a burst of sparks and a little more speed. A bump springs you away from the paper.

Look for the eight loose gold stars on each page. Steer into them to light a garland above the town, the tree or the clocks. The plane will keep delivering letters if you miss one. When the book closes, the star count shows how many of the 24 you caught.

The moon counts down four minutes of flight. You can still finish after midnight. Click, tap or press a key to enable sound. **M** toggles sound and **R** restarts the book. Turn on reduced motion in your operating system before loading the game for a fixed view of each spread. The original build is tagged `v1-fixed-camera`. The first chase-camera build is tagged `v2-chase`, and the continuous flight build before the stars is tagged `v3-flow`.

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

Astra helped build the three original Blender scenes *Paper Town*, *Tree* and *Hours*. This game reuses their geometry and palette, including the library shelves, reader, plane, houses, branches, leaves, clock faces, hands and gears.

The original Blender files and their authoring scripts stay outside this repository. The extracted meshes in `public/` are enough to build and play. With the original files available as `source-scenes/{Paper-Town,Tree,Hours}-wide.blend`, run `blender -b -t 3 -P scripts/extract.py` from the project root to regenerate the meshes. The script opens each scene in memory, cuts triangles at fold lines, simplifies bevels, groups parts around their pivots and packs quantized vertices into compressed files.

Three.js builds the book, cover illustration, paper grain, route markers and lighting in the browser. The green enamel lamp and brass stem are new lathed meshes. The street details, extra branches and printed pages fill in areas that were hard to see from the original camera. The outer rows of houses, trees and clockwork reuse those meshes on new hinges. The arched towers, open gears, winding keys and folded stars are new geometry. A vertex shader folds scored panels in opposite directions. Each branch follows its attachment point on the folding trunk. The turning sheet bends in narrow strips around the spine.

Each chapter has a Catmull–Rom curve through the scenery with delivery targets placed along it. The chase camera samples several positions behind the plane, then moves down or closer to avoid obstacles. The plane and camera use small spheres against triangle meshes indexed with `three-mesh-bvh`. Each moving clock hand has its own transform. After the last delivery the camera pulls back to show the whole page.

A screen pass adds soft focus and light spill. The lit poem leaf is drawn separately so the words stay sharp. Slow frames reduce resolution and sampling.

The sounds are field recordings and Foley. See [ASSETS.md](ASSETS.md) for sources and licences. There is no music.

## Check the game

With Chrome installed, run `npm test`. Playwright starts a temporary local Vite server, advances the simulation between inputs and plays to the ending with mouse, emulated touch, keyboard and reduced-motion keyboard controls. It checks delivery counts, the set of recipients on each chase route, mute, restart and replay.

The timing test uses a 1280 × 720 viewport and includes the camera dive at the start of each chapter. The delayed player samples the target every 400 ms and moves the mouse 300 ms later with up to 45 px horizontal and 35 px vertical error. Other runs hold the mouse at the centre, leave the controls untouched or aim accurately. The test prints the time of every delivery and the number of stars collected. It averages four delayed runs with different error sequences and checks the results against accurate and hands-off play. The test checks for stalls, clipped rings, collisions that leave the plane or camera inside the scenery, and clock hands that cross the route.

The test saves 1440 × 900 desktop and 390 × 844 phone captures in the ignored `shots/` directory. Each chapter includes a sequence of 12 flight frames spaced one simulation frame apart at 60 Hz. The phone captures come from Chrome device emulation. These accelerated runs check gameplay and composition. Measure frame rate separately in real time.
