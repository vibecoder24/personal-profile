# Portfolio concept v3: the dollhouse

Status: agreed direction (after kriss.ai). All six rooms are built and playable.

## Thesis

Prakhar builds spaces. In software (Foyr Neo, a tool for designing rooms; Zermit, an agent for permitting real buildings; TripVault, a planner for going places) and in life (wildlife photography, travel). The site is his house, seen all at once as a cutaway dollhouse, and every room is something he has made.

## Tone

Soft clay. Rounded forms, matte materials, cream and orange with one accent per room, one warm key light with soft shadows, a long lens. The backdrop is a dusty pink sky with slow clouds (kriss.ai's palette). Copy is plain sans-serif and short. No free camera, no walking.

## The page

One long scroll in beats, one screen each:

```
0  Landing        "Hi, I'm Prakhar." + one line + Look around. The roof peeks in at the bottom.
1  Second line    "This is my house..." as the house rises into view.
2  The house      The whole dollhouse, a + hotspot on every room. Click one to fly there.
3..8 The rooms    The camera glides into each room in turn; a glass card beside it tells the story
                  (title, two lines, three bullets, Step inside, link). Prev / next / house pager.
9  The house      Back out to the wide view.
   Flat sections  Things I've shipped (six cards), The toolkit, How I got here, Say hello, footer.
```

Rooms follow content, not a fixed grid. Six rooms on three staggered floors:

| Floor | Left | Right |
| --- | --- | --- |
| top | **The study** (desk, the figure coding) | **Design studio** (Foyr: furnish the room) |
| middle | **Under renovation** (Zermit: studs, drywall, paint, ladder) | **The traveller's room** (TripVault: map with pins, souvenirs, suitcase) |
| ground | **Living room** (photography: prints, lens, tripod) | **Reading corner** (about: books, armchair, the toolkit table) |

Contact is a flat section after the house, not a room.

## Interaction

- **Hotspots** in the wide view, one per room, labelled on hover.
- **Card** per room beat. "Step inside" enters the room's play mode when it has one.
- **Play mode**: the room takes the pointer. Studio: drag, turn and swap furniture (picture picker), orbit the camera, flip to plan. Traveller's room: pack souvenirs into the suitcase. Escape, "Back to the house" or scrolling on leaves.
- The glance test still holds: every room says what it is with nothing to read. Product names live in the cards, never on walls.

Each room shows two walls (the back and the outer side); the inner side opens onto the stair core. Rooms push forward by different depths, with terraces, pillars and a bullnose roof where that leaves them exposed, and a closed room on the middle floor at the back right. No figure.

## Content needed from Prakhar

- Places, species and years for the living room prints (the prints stay drawn, by decision: real photographs would break the style).
- Years for the landmarks. The bio lines in brackets in `src/content.js`.
- A TripVault link, the Zermit link.

## Not doing

- Free walking or first-person controls. Photoreal rendering. Asset loads (glTF) unless asked.
