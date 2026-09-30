# Portfolio concept v2: "I build spaces"

Status: agreed direction, layout for sign-off. Fold 1 (the desk) is built and is the style reference for everything below.

## Thesis

Prakhar builds spaces. In software (Foyr Neo, a tool for designing rooms; Zermit, an agent for permitting real buildings; TripMello, a planner for going places) and in life (wildlife photography, travel). The site is one small world of rooms, each one a project, and a character who walks between them.

## Tone

Soft clay. Rounded forms, matte materials, a warm cream and orange base with one accent colour per room, soft studio light and long shadows. The figure from fold 1 is the character. Copy is plain sans-serif with one call to action per fold. No free camera, no walking controls: scroll moves between rooms, the cursor nudges things, click zooms in.

## The world: one house

The whole site is Prakhar's house, a narrow tower seen in section from the same high three-quarter angle throughout, like a dollhouse with the front wall removed. Every frame is one floor of it. Scrolling moves the camera down the building, one storey per frame, and snaps to each floor: mid-scroll you see the floor slab above and the next room coming up from below, so it is plainly one house. No walking: the figure pops out of one room and in on the next. A mini-map of the house on the right shows which floor you are on and takes you to any other. Rooms not in view are unloaded.

There is no text on the frames. A small HUD chip names the room; rooms that can be played show a Play button. In play mode the room takes the pointer (drag, flip views, reset) and one short caption carries the fact that matters and the link.

```
[ Study ]  →  [ Living room ]  →  [ Design studio ]  →  [ Room under renovation ]  →  [ Traveller's room ]  →  [ Reading corner ]  →  [ Study, again ]
   desk        photography          Foyr Neo                 Zermit                    travel               about           contact
```

## The rooms

| # | Room | What you see | Interaction | Copy | Leads to |
| --- | --- | --- | --- | --- | --- |
| 1 | **Study** (built) | The figure coding at a laptop and a big screen showing a room-design app. | Head follows the cursor. | "Hi, my name is Prakhar." One line. Get in touch. | — |
| 2 | **Living room** | A calm living room that reads as a photographer's: wildlife prints with white borders on the wall above a sofa, a spotlight per print, a camera on a tripod by the window, a telephoto lens and a camera bag on the coffee table. The figure stands looking at one print. | Hover lifts a print's light. Click zooms to the photo with place, species, year. | "I shoot wildlife when I'm not shipping." | Instagram or a photo page |
| 3 | **Design studio** | A bright workroom. An empty room model on a table. The figure drags a sofa, lamp, rug and plant from a catalogue shelf into it; the model then "renders" (lighting shifts to photoreal warmth). | Hover any piece to see its catalogue card. Click the table to replay the assembly. | "Co-founded Foyr. Floor plan to 4K render in a browser, in minutes." | foyr.com |
| 4 | **Room under renovation** | A room mid-build, nothing more: one wall stripped to studs, a ladder, paint cans, a drop cloth, a new window frame leaning on the wall, tools on a sawhorse, a wheelbarrow of debris, a rolled plan on the floor. The figure in a hard hat, measuring the wall. | The Zermit story is in the details, not on the wall. Hover the stud wall: drywall panels snap on. Hover the rolled plan: it unrolls to show the floor plan. Click it: a card explains that every renovation starts with a permit, and that Zermit is the agent that files it, with the link. | "Rooms don't build themselves." | Zermit, from the plan card only |
| 5 | **Traveller's room** | A bedroom that reads as travel at a glance: an open suitcase on the bed, half packed. A wall map with pins and string between them. Shelves of souvenir landmarks, the caricatures at souvenir size, Charminar in the middle as home. A globe on the desk, boarding passes, a backpack by the door. On the nightstand, a phone with TripMello open, unlabelled and small. The figure sits on the bed folding a shirt into the suitcase. | Hover a souvenir: it lifts and turns with place and year. Click: a postcard flips up with one photo and one line. Hover the map: the pins light in the order visited. | "I travel a lot. Somewhere along the way I built an app for it." | TripMello, from the phone only |
| 6 | **Reading corner** | An armchair under a single lamp, a low table with the toolkit laid out: a 3D cube, a spec sheet, a chip (Cypress), a book (ISB). The figure in the chair. | Hover an item for its label. | The bio in four sentences. | LinkedIn |
| 7 | **Study, again** | Back at the desk from fold 1, chair turned toward the viewer. Screen shows the email. | — | "Say hello." Email, GitHub, LinkedIn, Build10x. | mailto |

Souvenirs for room 5: Eiffel Tower (Paris), Colosseum (Rome), Big Ben (London), Dubrovnik walls (Croatia), Wat Arun (Bangkok), Matterhorn with a chalet (Switzerland), Golden Gate Bridge (California), Marina Bay Sands (Singapore), Taj Mahal (Agra), and Charminar (Hyderabad) at the centre of the shelf as home. Years to be supplied.

### The glance test

Every room must say what it is before any text is read, and must still be a room in the house. The checks: Living room = camera and prints. Design studio = a room being furnished. Renovation = studs, ladder, paint. Traveller's room = suitcase, map, souvenirs, globe.

Two layers, always. The **wide view** shows a room and nothing that needs reading. The **detail layer** is where the product story lives: hover an object for a one-line label, click it for a card with two sentences and a link. Product links stay in that layer. Never a logo, a permit, or a screenshot on the wall. If a room fails the wide-view test in a render, it gets reworked before anything else.

## Transitions

- **Between rooms**: the camera moves down the building with the scroll, one storey per frame, and settles on the next floor. The character pops out and in at the midpoint.
- **Into a detail**: click zooms the camera toward the object; copy for that object replaces the room copy. Escape or scroll pulls back.
- **Mood per room**: the light and the accent colour change as the camera crosses the threshold: cream and orange in the study, dim with warm spots in the living room, white and blue in the design studio, raw plaster and safety-yellow in the renovation, sand and sea-blue in the traveller's room, one warm lamp in the reading corner.

## Content needed from Prakhar

- 12 to 20 wildlife photographs, 1600px on the long side, with place, species and year.
- Three Foyr Neo screenshots (a plan, the editor, a render).
- The Zermit product link and one screenshot of the eligibility card.
- Years for the eight landmarks, and one photo plus one line per landmark for the postcards.
- The bio in your words.

## Build order

Each step ends with wide and close-up renders for review before the next starts.

1. **World and walk.** Two rooms as grey boxes, the camera glide, the doorway walk, the mood change, lazy loading. Proves the spine.
2. **Traveller's room.** Bed, suitcase, map with pins, souvenir shelf with the ten landmarks, globe, backpack, the phone. First real room because it needs no content from you beyond years.
3. **Room under renovation.** Stud wall, ladder, paint, sawhorse, the rolled plan with its card.
4. **Design studio.** Reuses the assembly engine already in the repo.
5. **Living room.** Prints, tripod, lens, lighting, zoom to photo. Needs the photographs.
6. **Reading corner and the return to the study.**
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
