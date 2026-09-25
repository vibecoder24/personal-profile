# Prakhar Goyal — portfolio

A toy-like Three.js portfolio built on one idea: **assembled, not built**. Every fold starts empty and assembles itself from a library of parts while you watch. The concept, folds and build plan are in [CONCEPT.md](./CONCEPT.md).

Status: **step 1 of 6**. Fold 1 (the desk) is a working prototype: the minifig at the console, the name assembling on the big screen from tiles in the tray, head and hands following the cursor, snap sounds behind a mute toggle.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static output in dist/
npm run preview    # serve dist/ on :4173
```

Static files only. Deploys to Vercel, Netlify or GitHub Pages with no configuration.

## Edit the content

`src/content.js` holds every string and the palette. `profile.screenName` is what assembles on the screen; keep it to one word.

## Structure

```
src/
  main.js        renderer, lights, camera, the fold-1 choreography
  content.js     copy, fold list, toy palette
  minifig.js     the figure: primitives only, printed face, blink, cursor look
  desk.js        console, keyboard, dials, tray, stool, big screen
  assembly.js    the assembly engine (tray → arc → snap) and letter tiles
  audio.js       synthesised snap sound and the mute toggle
  util.js        materials, rounded boxes, easing
  styles.css     paper theme, header, dot nav, fold copy, phone rules
```

## Notes

- No assets are loaded. Everything is primitives and canvas textures, so first paint is immediate.
- The assembly engine is generic on purpose: later folds reuse it for furniture, documents and modules.
- Reduced-motion users see the finished state straight away.
- Sound is synthesised with WebAudio and only starts after the toggle is pressed, which satisfies browser autoplay rules.
