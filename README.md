# Prakhar Goyal — portfolio

A scroll-driven Three.js portfolio. It opens on a low-poly character working at a desk whose monitor shows a live 3D scene. Scrolling stands the character up, dives the camera through the screen into that scene, and walks through the work: a corridor of project panels, a particle relief of a photo, a skills constellation, a career path, and a contact stage. One continuous camera, no page loads.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static output in dist/
npm run preview    # serve dist/ on :4173
```

Deploys anywhere that serves static files (Vercel, Netlify, GitHub Pages). No server, no environment variables.

## Edit the content

Everything you would want to change lives in one file: `src/content.js`.

| Export | What it drives |
| --- | --- |
| `profile` | Name, role line, intro, links, photo path |
| `about` | Heading, paragraphs, the six fast-fact tiles |
| `projects` | The corridor panels and the card text, in order |
| `skills` | The four orbits and their nodes |
| `timeline` | The path markers and the bottom strip |
| `contact` | Closing copy and email |
| `sections` | Where each section starts and ends on the scroll axis |

Anything in `[square brackets]` is a placeholder for a value I could not verify publicly (years for the earlier roles, a RealtyAI detail). Replace it in place.

### Your face in particles

Drop a square, front-facing photo at `public/me.jpg` (a plain background helps). The About section samples it into a point cloud where brightness drives depth and colour. Until the file exists a generated placeholder head is used.

### Project shapes

Each project has a `shape` that picks the floating object above its panel: `room`, `stack`, `film`, `map`, `graph`, `pin`. Add new ones in `shapeFor()` in `src/world/Inner.js`.

## How it is built

```
src/
  main.js           renderer, both worlds, camera choreography, the dive seam
  content.js        all copy
  scroll.js         smoothed scroll → t ∈ [0,1], section helpers, easing
  Character.js      procedural low-poly humanoid: sit / stand / walk / wave / dissolve
  util.js           label sprites, materials, the shader grid floor
  world/Desk.js     the opening room; the monitor is a render-target plane
  world/Inner.js    corridor, skills orbits, timeline path, contact stage
  world/Face.js     photo → particle relief with assemble/scatter
  ui/overlay.js     fixed HTML per section, HUD, side nav
  styles.css        theme tokens, layout, mobile rules
```

Notes on the tricky bits:

- **The dive.** While at the desk, the inner world is rendered every frame into a render target that textures the monitor. Both cameras share a vertical field of view. The dive dollies the main camera to the exact distance where the monitor fills the viewport, then the loop switches to rendering the inner world directly from the same pose. A brief white flash covers the cut.
- **Character continuity.** There are two instances of the same character class, one per world. The desk one stands, steps onto the desk and leaps into the glass, bursting into particles. The inner one materialises from particles at the corridor start, walks ahead of the camera (its walk cycle is driven by scroll velocity), dissolves into the particle face, and reappears to walk the timeline and wave at the end.
- **No assets.** Furniture, character, labels and icons are all primitives and canvas textures, so first paint is fast and nothing needs a loader.
- **Performance.** Pixel ratio is capped at 2 (1.5 on phones), the render target is smaller on phones, and the particle counts are fixed. Reduced-motion users get instant scroll positioning instead of smoothing.

## Stack

Three.js 0.186, Vite 8, vanilla JavaScript. Fonts from Google Fonts (Syne, IBM Plex Mono, Inter).
