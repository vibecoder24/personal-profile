# Working notes for this repo

Read `CONCEPT.md` first. It is the agreed design: one house, seven rooms, a character who walks between them. Do not re-open the concept; build it.

## State

- Branch: `claude/charming-meitner-c5ce93`. Push there.
- Fold 1 (the study) is built and approved: `src/room.js`, `src/person.js`, `src/main.js`.
- Step 1, the spine, is built: `src/house.js` (shell, lazy room loading, moods, the walk path), `src/greybox.js` (placeholder rooms), scroll-driven camera in `src/main.js`, sit/stand/walk poses in `src/person.js`.
- Room order is now study, Foyr studio, living room, renovation, traveller's room, reading corner, contact (`rooms` in `src/content.js`). Only the study keeps the big h1; other folds get a small h2.
- Room two, the design studio, is built: `src/foyr.js`. Scroll-driven assembly (pieces fly from the shelf into the model as the camera glides in) and a "render" (spot + colour) as it settles. A room's `update(t, pointer, local)` receives `local = fCam - index`.
- Open question from the user: "navigation is to be top to bottom". Unclear whether that means the rooms should stack vertically (camera moving down, like floors) or only the nav. Ask before changing the layout.
- Next: the remaining rooms in `CONCEPT.md` order (traveller's room, renovation, living room, reading corner, contact). A room module exports `build({ index, accent })` returning `{ group, spot, update?, leave?, dispose? }`; register it in `registry` in `src/house.js`.

## Rules that came from review, keep them

1. **Check before reporting.** After any scene change, render close-ups of every changed object from at least two angles and a top-down, and check each item the user asked for against the frames. `window.__portfolio.debugCam = { pos, look }` pins the camera. A wide shot alone hides orientation and placement errors; that is how a laptop lid ended up flat, a chair backwards, and hands in the air.
2. **The glance test.** The wide view of a room must say what the room is with nothing to read. Product names, logos, permits, screenshots never go on walls. The product story lives in the hover/click layer: hover for a one-line label, click for a two-sentence card with a link.
3. **Style is soft clay.** Rounded boxes, capsules, spheres, matte materials, cream and orange base with one accent per room, one warm key light with soft shadows, high three-quarter camera with a long lens. No toy studs, no photoreal, no neon.
4. **Primitives, no asset loads**, unless the user explicitly asks for a glTF. Canvas textures for screens and paper.
5. **Copy comes from `src/content.js`** and stays short: headline, one line, one call to action per room. Anything unverified sits in [square brackets].
6. **Small, verified pushes.** Build, screenshot, check, then commit with a message that says what changed and why.

## Tooling that exists

- `npm run dev` / `npm run build` / `npm run preview` (port 4173).
- Headless screenshots run under software GL, so the first frame takes seconds and the loader fade can be caught mid-way; wait ~10 s before capturing. Fonts fall back in headless runs; that is not a bug in the site. Run captures one at a time; several in parallel starve each other and time out.
- Playwright is installed globally at `/opt/node22/lib/node_modules/playwright`, Chromium at `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`, launch with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.
- `tools/shot.mjs` wraps all of that: `node tools/shot.mjs out.png <progress> [px,py,pz,lx,ly,lz] [w,h] [url] [js]` against `npm run preview`. `progress` is a float room index (0.5 is halfway from the study to the living room) pinned via `window.__portfolio.debugProgress`; the camera triple pins `debugCam`; `js` runs with `p = window.__portfolio` before the capture. It prints `debugInfo()`: progress, the figure's placement, which rooms are resident.
- Shadows are VSM. Three draws shadow *receivers* into a VSM map too, and the map is half-float, so: the key light's bias is -0.0012 (a smaller bias made whole floors self-shadow in patches), and side walls have `receiveShadow = false` or a 3 m wall shades half its room.

## File map

```
src/main.js      renderer, lights, camera glide, scroll → progress, mood cross-fade, the fold copy, the debug hooks
src/house.js     the house: W, DOOR, moods, the room registry, lazy load/dispose, the shell, the walk path, figure()
src/room.js      the study: furniture, screens, wall pieces, chair; exports build(), clay(), rb(), sphere(), capsule(), cyl(), C
src/greybox.js   the grey placeholder room every unbuilt room shows
src/person.js    the figure: capsule limbs, face, hair; pose() blends sit → stand → walk, plus rest and cursor look
src/assembly.js  tray → arc → snap engine, for the design studio
src/audio.js     synthesised click and the sound toggle
src/content.js   profile and the rooms' copy (headline, line, cta)
src/styles.css   theme driven by --bg/--ink/--muted from the mood, fold copy, dot nav, phone rules
tools/shot.mjs   headless screenshot harness
```

World layout: room i is centred at x = i·W (W = 6), back wall at z = -1.25, floor to z = 2.6, doorways in the shared walls at z = 0.55. One fold of scroll (100vh) per room; within a fold the figure sets off first and the camera follows (`FIGURE_SPAN`, `CAMERA_START` in `house.js`). A room's `spot` is where the figure rests, in room-local coordinates; `mode: 'sit'` adds the chair swivel and stand-up before the walk.
