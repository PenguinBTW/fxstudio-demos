# fxstudio-demos

Demo scenes and short films made with **[f(x) Studio](https://github.com/PenguinBTW/Fx-Studio)**, a TypeScript + Three.js
engine for procedural motion design, 3D scenes and deterministic headless video rendering (Bun, headless Chrome, FFmpeg).

Each demo lives in its own folder under `scenes/`, laid out exactly like the f(x) Studio `app/` folder, so installing one
is a single copy.

## Scenes

| Scene | What it is | Length |
|---|---|---|
| [`lull`](scenes/lull) | A first-person horror film: one continuous take through comfortable places that turn wrong (a soft play, a pool, a library, a greenhouse, a home), with original Blender-built creatures and fully code-generated sound. | 3:11 |
| [`spiderverse-edit`](scenes/spiderverse-edit) | A Spider-Verse fan edit made by an AI agent entirely in code: cuts on the song's real hits, portal dives, a 24-screen wall, a pop-up comic book, plus a 9:16 short. **Code only, not renderable yet** (needs an unreleased f(x) Studio version; clips not included). | 0:33 |
| [`arcane-edit`](scenes/arcane-edit) | A Jinx-centred Arcane fan edit made by an AI agent: viral-edit pacing, hand-drawn FX generated in code, and set pieces where the 2D cracks become a 3D world. **Code only, not renderable yet** (needs an unreleased f(x) Studio version; clips not included). | 0:44 |

[![lull: the playroom](scenes/lull/samples/01_playroom.jpg)](scenes/lull)

| Spider-Verse edit | Arcane edit |
|---|---|
| [![The pop-up comic book](scenes/spiderverse-edit/samples/02_popup_book.jpg)](scenes/spiderverse-edit) | [![The hex cracks](scenes/arcane-edit/samples/01_hex_cracks.jpg)](scenes/arcane-edit) |

> The two fan edits are published as **raw scene code** so you can read how they were made. They can't be rendered yet: they
> use footage-compositing features from an f(x) Studio version that isn't out, and the copyrighted clips aren't included.
> The full videos are linked in the video description.

## Using a scene

1. **Get f(x) Studio**

   ```bash
   git clone https://github.com/PenguinBTW/Fx-Studio.git
   cd Fx-Studio/app
   bun install
   bun x playwright install chromium   # the headless renderer's browser
   ```

   You also need **FFmpeg** on your `PATH` for video export (`ffmpeg -version`).

2. **Copy the scene in**: merge the scene's `app/` folder into f(x) Studio's `app/` folder. For example, from this repo:

   ```bash
   cp -r scenes/lull/app/* /path/to/Fx-Studio/app/
   ```

   On Windows (PowerShell): `Copy-Item -Recurse -Force scenes\lull\app\* C:\path\to\Fx-Studio\app\`

3. **View or render it**: each scene's README has the exact commands (live preview in the browser, stills, contact sheets,
   1080p / 4K video).

## Requirements

- [Bun](https://bun.sh) (runs the engine scripts and the dev server)
- FFmpeg (video encoding)
- Chromium via Playwright (headless rendering)
- Optional: [Blender](https://www.blender.org) 5.0.1, only if you want to rebuild a scene's 3D assets from their build scripts
  (the built `.glb` models are included)
