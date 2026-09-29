# Prakhar Goyal — portfolio

A soft-clay Three.js portfolio built on one idea: **I build spaces**. The site is one house; every fold is a room in it, and a character walks from room to room ahead of the camera. The concept, folds and build plan are in [CONCEPT.md](./CONCEPT.md).

Status: the study (fold 1) is built, and the spine of the house is in place: scroll glides the camera from room to room, the figure gets up from the desk and walks through the doorway ahead of it, the light and page colours cross-fade to each room's mood, and only the current room and its two neighbours are resident. Rooms 2 to 7 are grey boxes until their turn in the build order.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static output in dist/
npm run preview    # serve dist/ on :4173
```

Static files only. Deploys to Vercel, Netlify or GitHub Pages with no configuration.

## Edit the content

`src/content.js` holds every string. `profile.first` is the name in the headline; `profile.line` is the sentence under it.

## Structure

```
src/
  main.js        renderer, lights, camera glide, scroll → progress, mood cross-fade, fold copy
  house.js       the house: shell, room registry, lazy load/dispose, moods, the walk path
  content.js     profile and the rooms' copy
  room.js        the study: rug, desk, laptop and big screen, wall pieces, plant, chair
  greybox.js     the grey placeholder room
  person.js      the rounded figure: capsule limbs, big head; sits, stands, walks
  assembly.js    the assembly engine (tray → arc → snap), kept for the design studio
  audio.js       synthesised click and the sound toggle
  util.js        easing and damping helpers
  styles.css     theme, headline and call to action, dot nav, phone rules
tools/
  shot.mjs       headless screenshot harness for review frames
```

## Notes

- No assets are loaded. Everything is primitives and canvas textures, so first paint is immediate.
- The assembly engine is generic on purpose: later folds reuse it for furniture, documents and modules.
- Reduced-motion users see the finished state straight away.
- Sound is synthesised with WebAudio and only starts after the toggle is pressed, which satisfies browser autoplay rules.
