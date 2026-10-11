# Working notes for this repo

Read `CONCEPT.md` first. It is the agreed design: one cutaway dollhouse, six rooms on three floors, a scroll in beats, flat sections after. Do not re-open the concept; build it. Brainstorm before big changes and push back when an idea is wrong; the user asked for both.

## State

- Branch: `claude/charming-meitner-c5ce93`. Push there.
- **Structure (fourth version, agreed after kriss.ai):** the whole house is one cutaway dollhouse, three floors, two rooms per floor either side of a stair core, seen from a three-quarter angle. All six rooms build up front (`house.buildAll(onProgress)`, loader percent). `SLOTS[id]` in `house.js` gives each room its floor, side and `dz` (how far it pushes forward, world z), plus `curved` (a quarter-round front corner on the outer wall) and `bull` (a bullnose roof). Room-local coordinates are unchanged (x in [-3, 3], back wall z = -1.25, floor to z = 2.6, door in the outer side wall); `slotOrigin(id)` = side · (W/2 + WALL_T/2 + GAP/2), floor · H, dz. **The frame** (`buildFrame`): per side one thick rounded plate per level running to whichever of the two rooms it joins pushes further (`plate()`, an extruded rounded shape; `beam()` for the bullnose), a terrace railing where the lower room sticks out, round pillars down to the first plate or the ground under an overhang, a solid "wing" block behind every room back to `ZB` with a window on its end, the stair core (floor, back wall with a tall window, a landing per upper floor, a flight of 13 steps with a handrail), one roof plate with a chimney, a ground plinth. Each room's shell builds both its side walls in its own colour (the inner one is its half of the shared wall), skirting, door, and dark gradient strips where walls meet the floor. `hideAbove(i)` hides every room, plate and the roof above room i on its side (for the plan camera).
- **No figure.** The user dropped the character ("I don't need to be there"); `person.js` stays in the repo unused. Rooms still carry `spot` getters, ignored.
- **Scroll is beats**, one screen each: 0 landing, 1 second line, 2 the house, 3..8 the six rooms, 9 the house again (`BEATS = 3 + N + 1` in `main.js`), then the flat HTML sections. `s = scrollY / vh()` damped; the camera lerps between keyframes `K[]` with smoothstep. `scroll-snap-type: y proximity`. Past the last beat (`body.past`) every fixed HUD piece hides and `#after` (opaque sheet) takes over.
- **UI:** nav (Home, The house, Work, Story, Contact, Say hello), hero copy on beats 0 and 1, `#hint`, one `+` hotspot per room in the wide view (projected from `house.hotspot(i)`, near the ceiling so it never covers a face), a glass `#card` per room beat (title, body, three bullets, Step inside, link), a `#pager` (house / prev / next). No mini-map, no headlines on the 3D beats.
- **Flat sections** (`index.html` + `content.js`): Things I've shipped (six cards: Foyr Neo, Zermit, TripVault, Eonverse AI, LLM Agent Eval, Build10x), The toolkit (four chip rows), How I got here (four steps, two still bracketed), Say hello (three cards), footer.
- **Play mode** API: a room exports `play` with `enter({ renderer })` → `{ modes, mode }`, `exit()`, `setMode(id)`, `camera()` → `{ pos, look, orbit? }` room-local, `hover(ray)`, `down(ray)`, `move(ray)`, `up()`, optional `selection()` / `swapTo(i)` (picture picker), a `dragging` getter. `main.js` adds the room's origin, dollies the camera, hands pointer rays over, shows `#tools` only with 2+ modes or a picker, swaps the caption to `rooms[i].playCaption`, shows `#leave`. Escape, the Back button, or scrolling on (wheel / touchmove) leaves. An orbit camera turns round the look point (yaw ±0.6, pitch -0.2..0.35) and `house.openSide(i, side)` drops the wall the camera swings past; a plan camera above `WALL_H` calls `house.hideAbove(i, true)` so the floor above (or the roof) does not block the view.
- **Rooms built:** the study (`src/room.js`), the design studio (`src/foyr.js`: furniture flies in from a delivery pile, play = drag / turn by knob / swap from pictures / orbit / plan; the figure lounges on the sofa with a mug and a sip every 9 s), the traveller's room (`src/travel.js`: bed, open suitcase, map with pins and string from Hyderabad, ten souvenir landmarks, globe, phone; play = drag souvenirs into the suitcase, Charminar always flies home). `greybox.js` stands in for renovation, living room and reading corner.
- **Surfaces and light:** `plaster()` and `planks()` textures tinted by the room's mood; every room has its own saturated wall colour (`moods`: peach, sage, sand, sea, rose, green); things that touch the floor get a contact pool (`contactPool` in `room.js`). The key light is low and warm from the front-left, a pink hemisphere bounce, a cool fill from the right. The studio's garden is a sealed diorama box behind the window so it never pokes out of the dollhouse.
- Room order and copy: `rooms` in `src/content.js` (desk, foyr, zermit, travel, gallery, about). A room module exports `build({ index, accent })` returning `{ group, spot, camera?, update?, play?, dispose? }`; register it in `registry` in `src/house.js`.
- Next: renovation, living room, reading corner, each with a playable moment where it makes sense (see `CONCEPT.md`).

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
- Headless frames are slow enough that CSS transitions never finish, so the harnesses inject `* { transition: none }` before capturing; a ghosted hero in a screenshot is that, not the site.
- `tools/shot.mjs` wraps all of that: `node tools/shot.mjs out.png <beat> [px,py,pz,lx,ly,lz] [w,h] [url] [js] [waitMs]` against `npm run preview`. It waits for `house.ready`. `beat` is the scroll beat pinned via `window.__portfolio.debugProgress` (floats allowed: 3.5 is halfway from the study to the studio); the camera triple pins `debugCam`; `js` runs ~2.6 s later with `p = window.__portfolio` (`p.play(1)` enters the studio's play mode, `p.playing.setMode('plan')` flips the view); `waitMs` is the settle before capture (use 8000+ for play-mode camera dollies). Use `-` for any argument to skip it. It prints `debugInfo()`: s, playing, playRoom, the camera, room states. Pinning `debugProgress` skips the `past` check, so shoot the flat sections by scrolling (`scrollIntoView`) instead.
- Shadows are VSM. Three draws shadow *receivers* into a VSM map too, and the map is half-float, so: the key light's bias is -0.0012 (a smaller bias made whole floors self-shadow in patches), and side walls have `receiveShadow = false` or a 3 m wall shades half its room.

## File map

```
src/main.js      renderer, lights, clouds, scroll beats → camera keyframes, hotspots, card, pager, play mode, the debug hooks
src/house.js     the dollhouse: W, H, SLOTS, FLOOR_SHIFT, moods, the room registry, buildAll, the shell per room, the frame (slabs, walls, pillars, roof, plinth), hotspot()/centre()/figure(), hideAbove(), openSide()
src/room.js      the study: furniture, screens, wall pieces, chair; exports build(), clay(), rb(), sphere(), capsule(), cyl(), contactPool(), C
src/foyr.js      the design studio: furniture builders and VARIANTS, delivery, play (drag / turn / swap / plan), garden diorama
src/travel.js    the traveller's room: bed, suitcase, map, souvenirs, globe, play (pack)
src/greybox.js   the grey placeholder room every unbuilt room shows
src/person.js    the figure: capsule limbs, face, hair; pose() blends sit → stand → walk → lounge, plus cursor look
src/assembly.js  tray → arc → snap engine (older, kept for reference)
src/audio.js     synthesised click
src/content.js   profile, hero, the rooms' cards and play captions, shipped, toolkit, story, contact
src/styles.css   pink theme, glass pieces (nav, card, pager, tools, picker), flat sections, phone rules
tools/shot.mjs   headless screenshot harness
```

World layout: three floors, floor f at y = f·H (H = 3.85: 3.4 m walls + 0.45 m plate); two rooms per floor at x = ±(W/2 + WALL_T/2 + GAP/2) either side of a 1.5 m stairwell, each pushed forward by its own `dz`; the back plane of everything is z = -4.4. Room-local: x in [-3, 3], back wall at z = -1.25, floor to z = 2.6, the door in the outer side wall. One beat of scroll (100vh) per room. A room's `spot` is where the figure rests, in room-local coordinates (it may be a getter).
