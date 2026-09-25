# Portfolio concept: "Assembled, not built"

Status: agreed. Decisions: Build10x gets its own fold, Location Scout dropped, Foyr first as the origin, fold "You" stays fully toy (no photo).

## Thesis

Good products are assembled from a library of proven parts, not built from scratch. That is how Foyr Neo works (catalogue in, layout out), how Build10x ships AI features (modules in, product out), and how the site itself should behave: every fold starts empty and assembles itself from a library while the viewer watches.

## Tone

Revised after the fold-1 prototype: the toy look read as a gimmick. The register is now **quiet and product-shot**: real proportions, muted greys with one or two natural colours, soft studio light and long shadows, a single detailed object per fold, and small mono labels in black boxes for UI. Motion is restrained: things type, slide and settle rather than bounce.

Open decision: whether a character returns. In this register a figure needs a proper model (a licensed low-poly glTF), not primitives. Until decided, the desk stands in for the person: chair pulled out, screen on, name typing itself.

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
| 6 | Build10x | The consultancy as a product: an AI feature assembles from modules (spec, model, eval, UI) onto a client's existing app. RealtyAI and LLM Agent Eval appear as small side builds. | AI product practice. Domain knowledge in, shipped feature out. |
| 7 | You | The minifig assembles itself from parts: legs, torso, arms, head, hair. Bio beside it. No photo. | Foyr, RealtyAI, Cypress, ISB, Build10x. |
| 8 | Skills | The full library laid out on a wall. Hover lifts a part and names it. Grouped by colour: 3D, Product, AI, Engineering. | One line. |
| 9 | Contact | Minifig hops back to the desk. Screen shows the email. | Email, GitHub, LinkedIn, Build10x. |

Folds 3 to 6 use the same mechanic with a different library, on purpose. By fold 4 the viewer already understands the method, which is the pitch.

## Build plan

Each step ends with screenshots for review before the next starts.

1. **Minifig and desk.** The character (proportions, face, cursor tracking for head and hands), the console, the big screen, the name assembling from letters. Fold 1 complete on its own.
2. **The hop.** Vertical fold system, the jump animation, the screen recede, snap sound with mute toggle, dot nav. Two placeholder folds to prove the rhythm.
3. **Assembly engine.** One generic "library to placement" system: parts lift from a tray, fly to a slot, snap. Fold 2 (Foyr room) built on it, including the render lighting shift.
4. **Project folds.** Zermit, Eonverse, TripVault, Build10x on the same engine with their own part sets and pop-out cards.
5. **You, Skills, Contact.** Self-assembly, the library wall, the return to the desk.
6. **Polish.** Phone layout, reduced motion, load time, copy pass.

## What each fold looks like

Fold 1: 3D fills the frame, text sits bottom-left. Fold 2 onward: 3D screen on the right two-thirds, text on the left third, the screen slightly tilted toward the viewer. On phones the screen sits above the text.

## Assets

None. Furniture, minifig, form parts, letters are all primitives and canvas textures. Loads instantly, no pipeline. If Foyr renders turn up later they can go on the screens as textures.

## Not doing

- Free camera or first-person movement.
- Loading external 3D models.
- Long paragraphs anywhere in the 3D folds.
- Anything that looks like a real LEGO product.
