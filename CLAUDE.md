# Working notes for this repo

Read `CONCEPT.md` first. It is the agreed design: one house, seven rooms, a character who walks between them. Do not re-open the concept; build it.

## State

- Branch: `claude/charming-meitner-c5ce93`. Push there.
- Fold 1 (the study) is built and approved: `src/room.js`, `src/person.js`, `src/main.js`.
- **Structure (decided by the user, replaces the walk):** the house is a stack of full-screen frames. Scroll snaps frame to frame (`html { scroll-snap-type: y mandatory }`, one `.frame` per room in `#scroller`); the cut is a hard vertical wipe driven from the render loop (`cutTo` / `stepCut` in `src/main.js`), no camera glide, no walking. The figure is parked at each room's `spot`. The walk code stays in `house.js` as `figureWalking()` but is unused.
- **No headlines on the frames.** The only words: the HUD chip bottom-left (`rooms[i].hud`), the nav tooltips, and one caption per room that has one (`rooms[i].caption` + `link`, shown bottom-centre in `#caption` on the frame and in play mode alike; the user asked for it on the main screen, not only in play). The name appears once, on the study's laptop screen.
- **Play mode.** A room may export `play` with `enter()` → `{ modes, mode }`, `exit()`, `setMode(id)`, `camera()` → `{ pos, look }` room-local, `hover(ray)`, `down(ray)`, `move(ray)`, `up()`, `reset()`, and a `dragging` getter. `main.js` shows the Play button when the room on screen has `play`, locks scroll, hands pointer rays to the room, and dollies the camera to `play.camera()`. Escape or Exit leaves.
- Room order: study, Foyr studio, living room, renovation, traveller's room, reading corner, contact (`rooms` in `src/content.js`).
- Room two, the design studio, is built and playable: `src/foyr.js`. **The frame is the room** (no miniature on a table, per the user): full-size sofa, rug, coffee table, floor lamp and plant fly in from a delivery pile at front-right over ~3 s, then the room "renders" (sun through the window + colour). Play: drag the five pieces around the floor (`FLOOR` bounds), click one to select it and drag the knob on its ring to turn it (15° steps), flip to a top-down plan with a drafted grid overlay (`plan` overlay over the whole floor), Reset, Exit. Pieces cannot overlap: `settle()` pushes the moving piece back toward where it came from (`prev`), moves are swept in 0.1 m steps so nothing tunnels, walls win over pushes, and a turn that cannot fit is refused. The rug is not solid. Rooms get `update(t, pointer, local)` with `local = view - index` (0 while on screen); off screen the studio winds back so it replays.
- **The figure rides the sofa** in the studio: `spot` is a getter that reads the sofa mesh's position and rotation (`seatSpot()` in `foyr.js`), so he flies in with it and follows it when dragged. Spots may carry `y`, `type` and `lounge`; `person.pose({ lounge })` is the seated sofa pose (hands on thighs). The studio also has curtains, two paintings (`artTexture`) and the plan sheet pinned on the side wall.
- **The Play button sits in the scene.** A room's `play.anchor` (room-local xyz) is projected each frame and `#play` is placed there with class `anchored` (pulse animation in `styles.css`); without an anchor it falls back to bottom centre.
- **A room may frame its own wide shot** by returning `camera: { pos, look }` (room-local) from `build()`; `main.js` uses it instead of `CAM` and pulls back on phones the same way `CAM_MOBILE` does. The studio uses it so the whole room fits.
- Next: the remaining rooms in `CONCEPT.md` order (traveller's room, renovation, living room, reading corner, contact), each with a playable moment where it makes sense. A room module exports `build({ index, accent })` returning `{ group, spot, camera?, update?, play?, dispose? }`; register it in `registry` in `src/house.js`.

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
- `tools/shot.mjs` wraps all of that: `node tools/shot.mjs out.png <frame> [px,py,pz,lx,ly,lz] [w,h] [url] [js] [waitMs]` against `npm run preview`. `frame` is the room index pinned via `window.__portfolio.debugProgress` (the harness cuts instantly, no wipe); the camera triple pins `debugCam`; `js` runs ~2.6 s later with `p = window.__portfolio` (`p.play()` enters play mode, `p.playing.setMode('plan')` flips the view); `waitMs` is the settle before capture (use 8000+ for play-mode camera dollies, which converge over many slow frames). Use `-` for any argument to skip it. It prints `debugInfo()`: view, playing, the figure's placement, which rooms are resident.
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
