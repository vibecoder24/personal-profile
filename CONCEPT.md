# Portfolio concept: "Assembled, not built"

Status: draft for sign-off. No code until this is agreed.

## Thesis

Good products are assembled from a library of proven parts, not built from scratch. That is how Foyr Neo works (catalogue in, layout out), how Build10x ships AI features (modules in, product out), and how the site itself should behave: every fold starts empty and assembles itself from a library while the viewer watches.

## Tone

Playful, toy-like. An original minifig built from primitives (no logos, no trademarked shapes). Chunky forms, flat colours, soft shadows, a snap on every placement. Text is minimal: heading plus two or three sentences per fold, detail in pop-out cards.

## Interaction model

- **Scroll** moves between folds. Nothing else moves the camera.
- **Cursor** moves the minifig's head and hands and nudges objects on the current screen. Hover lifts library items; click pops a project card.
- **Folds are stacked vertically.** Each fold is a screen the minifig sits at. On scroll the minifig hops down to the next screen; the previous screen recedes above.
- **Library** is part of each fold's screen content. The minifig reaches into it and pulls parts out. A small dot nav on the right edge lists the folds.
- **Sound** (snap on placement and hop) is on but muted by default, with a toggle in the corner.

## The folds

| # | Fold | What assembles | Copy |
| --- | --- | --- | --- |
| 1 | Desk | Minifig at a big screen on a chunky console. Name assembles on the screen from letters pulled off a shelf. Head and hands track the cursor. | Name, role line, one sentence, "scroll" hint |
| 2 | Origin: Foyr Neo | Empty room. Minifig drags sofa, lamp, table, rug, plant from the library and drops them in. Five moves. Then a lighting shift that reads as "render." | Floor plan to photoreal render in minutes, in a browser. Co-founded, led product. |
| 3 | Zermit / Kelly | A permit assembles from form parts: address card, eligibility card, documents, stamp. | Conversational agent that files residential building permits. |
| 4 | Eonverse | A storyboard assembles from script pieces: scene, character, location, frame. | Script intelligence and storyboard generation for film. |
| 5 | TripVault | An itinerary assembles from tickets, hotel, map pin, reminder. | One place for a group trip. Featured in Vibecode 30. |
| 6 | You | The minifig assembles itself from parts: legs, torso, arms, head, hair. Bio beside it. | Foyr, RealtyAI, Cypress, ISB, Build10x. |
| 7 | Skills | The full library laid out on a wall. Hover lifts a part and names it. Grouped by colour: 3D, Product, AI, Engineering. | One line. |
| 8 | Contact | Minifig hops back to the desk. Screen shows the email. | Email, GitHub, LinkedIn, Build10x. |

Folds 3, 4 and 5 use the same mechanic with a different library, on purpose. By fold 4 the viewer already understands the method, which is the pitch.

## What each fold looks like

Fold 1: 3D fills the frame, text sits bottom-left. Fold 2 onward: 3D screen on the right two-thirds, text on the left third, the screen slightly tilted toward the viewer. On phones the screen sits above the text.

## Assets

None. Furniture, minifig, form parts, letters are all primitives and canvas textures. Loads instantly, no pipeline. If Foyr renders turn up later they can go on the screens as textures.

## Open questions for you

1. Do you want a Build10x fold (the consultancy as a product), or is it enough that it appears in the bio and contact?
2. Any project I should drop or add? (RealtyAI, LLM Agent Eval, Location Scout are candidates.)
3. Is the fold order right? Origin first says "3D is where I come from." Alternatively lead with the newest AI work and put Foyr last as the reveal.
4. Do you have a real photo you want on the minifig's screen in fold 6, or keep it fully toy?

## Not doing

- Free camera or first-person movement.
- Loading external 3D models.
- Long paragraphs anywhere in the 3D folds.
- Anything that looks like a real LEGO product.
