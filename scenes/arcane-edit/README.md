# Arcane edit

**A Jinx-centred Arcane fan edit made by an AI agent in [f(x) Studio](https://github.com/PenguinBTW/Fx-Studio), entirely in
code**, with Fortiche-style hand-drawn FX generated procedurally. 43.7 s, 16:9, 60 fps, to "Dynasties and Dystopia".

| Hex cracks | Chalk memories | Final |
|---|---|---|
| ![Powder running the cracks](samples/01_hex_cracks.jpg) | ![Chalk memories](samples/02_chalk_memories.jpg) | ![Jinx, ARCANE behind her](samples/03_final.jpg) |

> ### ⚠️ You can't render this one yet
> - It needs the **footage-compositing features of an f(x) Studio version that isn't released yet** (footage sources,
>   cut-out mattes, the footage CLI).
> - **The clips are not included.** The edit is built from official Arcane footage, which can't be redistributed, so the
>   footage frames, mattes, song and analysis data are all left out.
>
> This folder is the **raw scene code and project files**, so you can read how it was made. The full videos are linked in
> the video description.

## What's here

| File | What it is |
|---|---|
| `app/src/scenes/arcane/arc.ts` | The edit: shot list (a Jinx story at the pace of viral edits), compositor, camera |
| `app/src/scenes/arcane/crackworld.ts` | Set piece A: the hex cracks peel out of the frame into 3D, Powder runs one, the frame shatters and you fall onto Jinx |
| `app/src/scenes/arcane/worlds.ts` | Set pieces B–D: chalk memories, the memory stack with the monkey bomb, the sisters split with paint droplets |
| `app/src/scenes/arcane/handdrawn.ts` | The hand-drawn FX layer: boiling strokes, doodles, scrawls, chalk outlines from cut-outs, 2D explosions |
| `app/src/scenes/arcane_edit/project.json` | Timeline |

`arc.ts` also imports a canvas-texture helper from another project (`child_lock_lab/lib/kit`) and per-shot analysis JSON
(`accents`, `anchors`, `portals`, `letterbox`, `track`). Those aren't included.

## How it's made

- **Paced like the edits that went viral.** Before the rebuild, three viral Jinx edits were measured: shot lengths, cuts per
  second, and how many cuts land on the beat.
  - The build is long holds on faces.
  - The drop is one burst of tiny shots separated by white flash frames.
  - Elsewhere, each shot lasts a vocal phrase.
- **Set pieces where the 2D becomes 3D:**
  - **Hex cracks:** the drawn cracks become 3D ribbons in a black void, a cut-out Powder runs one, the frame shatters and the
    camera falls through.
  - **Chalk memories:** ghosts float out of a chalk-redrawn frame.
  - **Memory stack:** the camera falls down a column of memories after a hand-drawn bomb.
  - **Sisters split:** paint droplets hang in slow-mo and reform into the last shot.
- **Hand-drawn layer:**
  - Tapered, pressure-varying strokes that draw themselves on, then redraw slightly 12 times a second (the "boil"), with a
    chalk texture.
  - Jinx's doodles and handwriting.
  - Outlines traced from the characters' cut-outs.

