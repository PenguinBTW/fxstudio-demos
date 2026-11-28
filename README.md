# fxstudio-demos

Demo scenes and short films made with **[f(x) Studio](https://github.com/PenguinBTW/Fx-Studio)**, a TypeScript + Three.js
engine for procedural motion design, 3D scenes and deterministic headless video rendering (Bun, headless Chrome, FFmpeg).

Each demo lives in its own folder under `scenes/`, laid out exactly like the f(x) Studio `app/` folder, so installing one
is a single copy.

## Scenes

| Scene | What it is | Length |
|---|---|---|
| [`lull`](scenes/lull) | A first-person horror film: one continuous take through comfortable places that turn wrong (a soft play, a pool, a library, a greenhouse, a home), with original Blender-built creatures and fully code-generated sound. | 3:11 |

[![lull: the playroom](scenes/lull/samples/01_playroom.jpg)](scenes/lull)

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
