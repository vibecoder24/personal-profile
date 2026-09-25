# Prakhar Goyal — portfolio

A soft-clay Three.js portfolio built on one idea: **assembled, not built**. Every fold starts empty and assembles itself from a library of parts while you watch. The concept, folds and build plan are in [CONCEPT.md](./CONCEPT.md).

Status: **step 1 of 6**. Fold 1 is a working prototype: a rounded figure coding at a two-monitor desk in a warm corner of a room, headline and call to action on the left, sound behind a toggle.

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
  main.js        renderer, lights, camera, the fold-1 loop
  content.js     copy and fold list
  room.js        the corner: rug, desk, two monitors with scrolling code, wall pieces, plant, chair
  person.js      the rounded figure: capsule limbs, big head, typing and glancing
  assembly.js    the assembly engine (tray → arc → snap), kept for later folds
  audio.js       synthesised click and the sound toggle
  util.js        easing and damping helpers
  styles.css     cream theme, headline and call to action, dot nav, phone rules
```

`office.js` (grey product-shot version), `desk.js` and `minifig.js` (toy version) are earlier fold-1 explorations and are not imported.

## Notes

- No assets are loaded. Everything is primitives and canvas textures, so first paint is immediate.
- The assembly engine is generic on purpose: later folds reuse it for furniture, documents and modules.
- Reduced-motion users see the finished state straight away.
- Sound is synthesised with WebAudio and only starts after the toggle is pressed, which satisfies browser autoplay rules.
