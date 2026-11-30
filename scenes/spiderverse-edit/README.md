# Spider-Verse edit

**A music-driven Spider-Verse fan edit made by an AI agent in [f(x) Studio](https://github.com/PenguinBTW/Fx-Studio), entirely in
code.** 32.8 s, 16:9, 60 fps, to "Superhero (Heroes & Villains)", plus a 22.6 s 9:16 short.

| Screen wall | Pop-up comic book | Final hero |
|---|---|---|
| ![The screen wall](samples/01_screen_wall.jpg) | ![Hobie's pop-up book](samples/02_popup_book.jpg) | ![The final hero shot](samples/03_final.jpg) |

> ### ⚠️ You can't render this one yet
> - It needs the **footage-compositing features of an f(x) Studio version that isn't released yet** (footage sources,
>   cut-out mattes, the footage CLI).
> - **The clips are not included.** The edit is built from official Across the Spider-Verse trailer and scene footage, which
>   can't be redistributed, so the footage frames, mattes, song and analysis data are all left out.
>
> This folder is the **raw scene code and project files**, so you can read how it was made. The full videos are linked in
> the video description.

## What's here

| File | What it is |
|---|---|
| `app/src/scenes/spiderverse/sv4.ts` | The whole edit: shot list, compositor shader, 3D set pieces, camera system |
| `app/src/scenes/spiderverse/sv4_short.ts` | The 9:16 short: re-times the long edit, with the audio kept continuous |
| `app/src/scenes/spiderverse_v4/project.json` | Timeline for the 16:9 edit |
| `app/src/scenes/spiderverse_short/project.json` | Timeline for the 9:16 short |

`sv4.ts` also imports a canvas-texture helper from another project (`child_lock_lab/lib/kit`) and per-shot analysis JSON
(`accents`, `anchors`, `portals`, `letterbox`, `track`). Those aren't included.

## How it's made

- **Cut to the real hits, not a beat grid.** The song is analysed into heavy hits (cuts) and lighter hits (zoom pops, flashes,
  shakes). Every cut snaps to a measured hit, and each clip's measured action peak lands on its hit through a speed ramp.
- **One shot list + one compositor shader.** Each shot names its clips, a source-time curve, a mode and its transitions.
  The modes are:
  - portal dive: the next clip already plays inside a pupil, hole or silhouette;
  - panel break: Miles leaps across the comic gutters;
  - silhouette stencil;
  - claw-slash split;
  - clone echoes;
  - 2.5D parallax;
  - ink impact frame;
  - dimension-hop glitch.
- **3D set pieces on top:**
  - the 24-screen wall that slams together before the drop;
  - Hobie's pop-up comic book with a curling page turn;
  - the chase mosaic;
  - the lens shatter.
- **Vertical short:** `sv4_short.ts` re-times the long edit for 9:16. Characters are tracked by their cut-outs to reframe each
  shot, and the panels stack vertically.

