# Working notes for this repo

Read `CONCEPT.md` first. It is the agreed design: one house, seven rooms, a character who walks between them. Do not re-open the concept; build it.

## State

- Branch: `claude/charming-meitner-c5ce93`. Push there.
- Fold 1 (the study) is built and approved: `src/room.js`, `src/person.js`, `src/main.js`.
- Next: build step 1 in `CONCEPT.md`, the spine (two grey-box rooms, the camera glide, the doorway walk, the mood shift, lazy loading). Then the rooms in the order listed there.

## Rules that came from review, keep them

1. **Check before reporting.** After any scene change, render close-ups of every changed object from at least two angles and a top-down, and check each item the user asked for against the frames. `window.__portfolio.debugCam = { pos, look }` pins the camera. A wide shot alone hides orientation and placement errors; that is how a laptop lid ended up flat, a chair backwards, and hands in the air.
2. **The glance test.** The wide view of a room must say what the room is with nothing to read. Product names, logos, permits, screenshots never go on walls. The product story lives in the hover/click layer: hover for a one-line label, click for a two-sentence card with a link.
3. **Style is soft clay.** Rounded boxes, capsules, spheres, matte materials, cream and orange base with one accent per room, one warm key light with soft shadows, high three-quarter camera with a long lens. No toy studs, no photoreal, no neon.
4. **Primitives, no asset loads**, unless the user explicitly asks for a glTF. Canvas textures for screens and paper.
5. **Copy comes from `src/content.js`** and stays short: headline, one line, one call to action per room. Anything unverified sits in [square brackets].
6. **Small, verified pushes.** Build, screenshot, check, then commit with a message that says what changed and why.

## Tooling that exists

- `npm run dev` / `npm run build` / `npm run preview` (port 4173).
- Headless screenshots run under software GL, so the first frame takes seconds and the loader fade can be caught mid-way; wait ~10 s before capturing. Fonts fall back in headless runs; that is not a bug in the site.
- Playwright is installed globally at `/opt/node22/lib/node_modules/playwright`, Chromium at `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`, launch with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.

## File map

```
src/main.js      renderer, lights, camera, the loop, the debug camera hook
src/room.js      the study: furniture, screens, wall pieces, chair; exports clay(), rb(), sphere(), capsule(), cyl(), C
src/person.js    the figure: capsule limbs, face, hair, typing pose, cursor look
src/assembly.js  tray → arc → snap engine, for the design studio
src/audio.js     synthesised click and the sound toggle
src/content.js   copy, room list
src/styles.css   cream theme, headline, call to action, dot nav, phone rules
```

`src/office.js`, `src/desk.js`, `src/minifig.js` are earlier fold-1 explorations, not imported. Delete them when convenient.
