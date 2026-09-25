# Prakhar Goyal — portfolio

A quiet Three.js portfolio built on one idea: **assembled, not built**. Every fold starts empty and assembles itself from a library of parts while you watch. The concept, folds and build plan are in [CONCEPT.md](./CONCEPT.md).

Status: **step 1 of 6**. Fold 1 (the desk) is a working prototype in the product-shot register: a desk with a CRT under soft studio light, the name typing itself onto the screen, mono labels in the corner, sound behind a toggle.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static output in dist/
npm run preview    # serve dist/ on :4173
```

Static files only. Deploys to Vercel, Netlify or GitHub Pages with no configuration.

## Edit the content

`src/content.js` holds every string. `profile.screenLine` is what types itself onto the CRT.

## Structure

```
src/
  main.js        renderer, lights, camera, the fold-1 loop
  content.js     copy and fold list
  office.js      the desk: furniture, CRT with a typed screen, plant, chair
  assembly.js    the assembly engine (tray → arc → snap), kept for later folds
  audio.js       synthesised click and the sound toggle
  util.js        materials, rounded boxes, easing
  styles.css     grey studio gradient, mono slate labels, dot nav, phone rules
  minifig.js     the earlier toy figure, unused; kept until the character decision
```

## Notes

- No assets are loaded. Everything is primitives and canvas textures, so first paint is immediate.
- The assembly engine is generic on purpose: later folds reuse it for furniture, documents and modules.
- Reduced-motion users see the finished state straight away.
- Sound is synthesised with WebAudio and only starts after the toggle is pressed, which satisfies browser autoplay rules.
