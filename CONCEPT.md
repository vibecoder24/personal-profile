# Portfolio concept v2: "I build spaces"

Status: agreed direction, layout for sign-off. Fold 1 (the desk) is built and is the style reference for everything below.

## Thesis

Prakhar builds spaces. In software (Foyr Neo, a tool for designing rooms; Zermit, an agent for permitting real buildings; TripMello, a planner for going places) and in life (wildlife photography, travel). The site is one small world of rooms, each one a project, and a character who walks between them.

## Tone

Soft clay. Rounded forms, matte materials, a warm cream and orange base with one accent colour per room, soft studio light and long shadows. The figure from fold 1 is the character. Copy is plain sans-serif with one call to action per fold. No free camera, no walking controls: scroll moves between rooms, the cursor nudges things, click zooms in.

## The world

One continuous scene, seen from the same high three-quarter angle throughout. Rooms sit side by side on a floor plan like a dollhouse with the front wall removed. On scroll the camera glides from one room to the next and the character walks through the doorway ahead of it. Rooms not in view are unloaded.

```
[ Desk ]  →  [ Gallery ]  →  [ Foyr studio ]  →  [ Zermit office ]  →  [ Travel diorama ]  →  [ About ]  →  [ Contact ]
```

## The rooms

| # | Room | What you see | Interaction | Copy | Leads to |
| --- | --- | --- | --- | --- | --- |
| 1 | **Desk** (built) | The figure coding at a laptop and a big screen showing a room-design app. | Head follows the cursor. | "Hi, my name is Prakhar." One line. Get in touch. | — |
| 2 | **Photo gallery** | A dark, calm room that reads as photography, not art: wildlife prints with white borders on two walls, a spotlight per print, a camera on a tripod in the corner, a big telephoto lens and a camera bag on the bench. The figure stands looking at one print. | Hover lifts a print's light. Click zooms to the photo with place, species, year. | "I shoot wildlife when I'm not shipping." | Instagram or a photo page |
| 3 | **Foyr studio** | A bright design studio. An empty room model on a table. The figure drags a sofa, lamp, rug and plant from a catalogue shelf into it; the room then "renders" (lighting shifts to photoreal warmth). | Hover any piece to see its catalogue card. Click the table to replay the assembly. | "Co-founded Foyr. Floor plan to 4K render in a browser, in minutes." | foyr.com |
| 4 | **Zermit construction site** | A half-built house: framed walls, a roof truss half on, a scaffold, a small crane, a cement mixer, bricks, a wheelbarrow, a site fence. The figure in a hard hat holding a rolled plan. On the fence, a board with the permit pinned to it, stamped APPROVED in red. | Hover the house: it grows a floor. Click the board: the stamp comes down. | "Zermit files the permit so the build can start. A conversational agent for residential permitting." | Zermit |
| 5 | **Travel: departure** | A plinth that reads as travel from across the room: a short runway with a chunky plane taking off, a sticker-covered suitcase, a passport and boarding pass, a globe. Along the runway edge, the caricature landmarks stand like a skyline of everywhere visited, Charminar at the runway's start as home. The figure stands by the suitcase, phone in hand, the TripMello app large enough to read on the screen. | Click the phone: zoom to the app. Hover a landmark: it lifts and turns with place and year. Click: a postcard flips up. | "I travel a lot. So I built TripMello, one place for a group trip." | TripMello |
| 6 | **About** | The figure on a stool under a single lamp, the toolkit laid out on a low table: a 3D cube, a spec sheet, a chip (Cypress), a book (ISB). | Hover an item for its label. | The bio in four sentences. | LinkedIn |
| 7 | **Contact** | Back at the desk from fold 1, chair turned toward the viewer. Screen shows the email. | — | "Say hello." Email, GitHub, LinkedIn, Build10x. | mailto |

Landmarks for room 5, arranged around the plinth: Eiffel Tower (Paris), Colosseum (Rome), Big Ben (London), Dubrovnik walls (Croatia), Wat Arun (Bangkok), Matterhorn with a chalet (Switzerland), Golden Gate Bridge (California), Marina Bay Sands (Singapore), Taj Mahal (Agra). At the centre of the plinth, slightly larger, the home marker: Charminar (Hyderabad), which the figure stands beside. Years to be supplied.

### The glance test

Every room must say what the project is before any text is read. The checks: Photo gallery = camera and prints. Foyr = a room being furnished. Zermit = a house being built, with paperwork. Travel = plane, suitcase, passport, landmarks, phone with the app. If a room fails this in a wide render, it gets reworked before anything else.

## Transitions

- **Between rooms**: the camera glides sideways; the character walks through a doorway in the shared wall ahead of it. One motion, two to three seconds of scroll.
- **Into a detail**: click zooms the camera toward the object; copy for that object replaces the room copy. Escape or scroll pulls back.
- **Mood per room**: the light and the accent colour change as the camera crosses the threshold: cream and orange at the desk, deep grey and warm spots in the gallery, white and blue in the studio, paper and green at the counter, sand and sea on the diorama.

## Content needed from Prakhar

- 12 to 20 wildlife photographs, 1600px on the long side, with place, species and year.
- Three Foyr Neo screenshots (a plan, the editor, a render).
- The Zermit product link and one screenshot of the eligibility card.
- Years for the eight landmarks, and one photo plus one line per landmark for the postcards.
- The bio in your words.

## Build order

Each step ends with wide and close-up renders for review before the next starts.

1. **World and walk.** Two rooms as grey boxes, the camera glide, the doorway walk, the mood change, lazy loading. Proves the spine.
2. **Travel: departure.** Runway, plane, suitcase, passport, globe, the landmarks, the phone with the app. First real room because it needs no content from you beyond years and the app screenshot.
3. **Zermit construction site.** House under construction, site fence, permit board, stamp.
4. **Foyr studio.** Reuses the assembly engine already in the repo.
5. **Photo gallery.** Prints, tripod, lens, lighting, zoom to photo. Needs the photographs.
6. **About and Contact.** Stool scene, return to the desk.
7. **Polish.** Phone tier (no shadows, half resolution), reduced motion, load time under three seconds on a mid-range phone, copy pass.

## Performance rules

- One room resident at a time plus its two neighbours; others disposed.
- Textures: photos as 1024px JPEG with a 128px blur placeholder; everything else is canvas or flat colour.
- Shadows only from one key light; mobile tier turns them off.
- Target: under 60 draw calls per room, under 200k triangles in view.

## Not doing

- Free walking or first-person controls.
- Photoreal rendering or external engine.
- Long text inside the 3D scene.
