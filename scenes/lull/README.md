# lull

**A first-person horror film made in [f(x) Studio](https://github.com/PenguinBTW/Fx-Studio).** 3:11, 16:9, 60 fps, renders at
1080p or 4K.

> You wake up in an endless building made of comfortable places. Each one has something asleep in it, and each one breaks
> the rule the last one taught you.

One continuous take, seen through your own eyes with a faint torch: no body, no hands, no cuts. Every room is a completely
different visual world, joined by physical doors, and each asks you to survive in a different way.

| Playroom | Library | Pool |
|---|---|---|
| ![The soft play](samples/01_playroom.jpg) | ![The Shush in the library](samples/02_library.jpg) | ![The Drowned](samples/03_pool.jpg) |

## The film

| Place | What happens | You | Creature (its one rule) |
|---|---|---|---|
| **Corridor** | a quilted thing forces itself through a child-size rainbow door; the light dies | look | the Host (glimpsed) |
| **Soft play** | the music box runs down, the lights die, the climbing frame stands up and its trunk throws you across the room | **run** | **the Playmate**: asleep only while the music plays |
| **Pool** | your splash wakes something; it stands up out of the deep end in front of you | **freeze** | **the Drowned**: hunts ripples |
| **Library** | the record ends and the lamps die toward you | **back away** | **the Shush**: moves only when it isn't lit |
| **Greenhouse** | a pale disc on a stalk turns toward your torch | **hide** (torch off) | **the Etiole**: smothers the brightest light |
| **Snowfield** | footprints like yours stop in the middle of nowhere | **fall** | none, on purpose |
| **Dark** | a humming nightlight, carried by a long pale hand | **follow** | the Host's hands |
| **Home** | the Host hums at the sink, turns, points upstairs, and puts you to bed | stay | **the Host** |

The last frame loops back to the first.

## How it's made

- **Everything is code.** Each place is a TypeScript scene class (`z0_margin.ts` … `z7_home.ts`) on a shared first-person
  rig (`lib/stage.ts`, `lib/eye.ts`). `film.ts` is the single clock: every path, gaze, torch flicker, battery level and story
  cue lives there, so picture and sound can never drift.
- **3D assets are built in Blender from scripts.** `assets/<name>/build.py` generates each creature and room kit headlessly
  and exports `model.glb`, with named parts the code animates. The Host's quilt is a real Blender cloth simulation, baked at
  build time.
- **All sound is generated in code**: room tones, footsteps on the visual heel strikes, creature voices, jump-scare stings,
  the lullaby. No samples or downloaded music (`app/scripts/lull/sound.ts`, `sound_lib.ts`).
- **Deterministic:** every frame is a pure function of time, so renders are identical run to run.
- Design documents: `plan.md`, `visual_plan.md`, `storyboard.md`, `sound_design_guide.md`, `thumbnail_plan.md`.

## Files

```
app/
  src/scenes/lull/            the film: scenes, rig, Blender asset scripts + built .glb models, docs
  src/scenes/lull_thumb/      a project that renders the YouTube thumbnail frame
  src/scenes/lull_turntable/  a project for inspecting one asset on a turntable
  scripts/lull/               the sound design + mix generator
  public/audio/lull_mix.wav   the generated mix (rebuild it with the command below)
samples/                      three frames from the film
```

## Install

Copy this folder's `app/` into an [f(x) Studio](https://github.com/PenguinBTW/Fx-Studio) checkout's `app/` folder (see the
[repo README](../../README.md)), then work from `Fx-Studio/app`.

## View it live

```bash
cd Fx-Studio/app
bun run dev
```

Open <http://localhost:5173/?project=lull> and scrub the timeline.

## Render

All commands run from `Fx-Studio/app`. Use absolute paths for `--out`.

```bash
# stills at chosen times (seconds)
bun scripts/render.ts stills --project lull --t 5,40,61.6,93.6 --out "/abs/path/stills"

# a contact sheet
bun scripts/render.ts sheet --project lull --from 0 --to 30 --n 16 --cols 4 --out "/abs/path/sheet.png"

# the full film, 1080p60 with the mix
bun scripts/render.ts video --project lull --from 0 --to 191.4 --fps 60 --out "/abs/path/lull.mp4"

# the full film in 4K
bun scripts/render.ts video --project lull --from 0 --to 191.4 --fps 60 --4k --out "/abs/path/lull_4k.mp4"

# the thumbnail frame
bun scripts/render.ts stills --project lull_thumb --t 0.5 --out "/abs/path/thumb"
```

A full 1080p render takes around 20 minutes on a desktop GPU; 4K takes several times longer. Run one render at a time.

## Rebuild the sound or the models (optional)

```bash
# regenerate app/public/audio/lull_mix.wav (about a minute)
bun scripts/lull/sound.ts

# rebuild one Blender asset (Blender 5.0.1), e.g. the Playmate
blender -b --factory-startup -P src/scenes/lull/assets/playmate/build.py
```

## Credits

Written, staged, modelled, animated and sound-designed by an AI agent (Claude) in f(x) Studio, directed and reviewed by
[PenguinBTW](https://github.com/PenguinBTW). No downloaded music, footage or textures.
