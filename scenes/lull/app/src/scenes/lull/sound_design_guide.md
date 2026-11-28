# Sound Design & Foley Cue Guide — LULL

**Project:** LULL (long form, 216 s)
**Primary sonic atmosphere:** close, dry, embodied first-person sound (breath, footsteps, the torch) inside
very different rooms. The biggest sounds in the film are **music stopping**.
**Master target:**
- **Loudness:** −14 to −16 LUFS integrated, ≤ −1.5 dBTP.
- **Loudness range:** **LRA may exceed the skill's 3–7 LU on purpose** (objection noted: silence and very
  quiet passages are the main weapon of this film, so a broadcast-tight LRA would flatten them).
- **Voice:** none. With no dialogue, the vocal-sanctuary band belongs to the lullaby and to foley.

**Generation:** everything is synthesised in code by a project script (`app/src/scenes/lull/sound.ts`,
run with bun). It reuses the engine's synth primitives (oscillators, SVF filters, noise, convolution IR)
and **imports `lull/timeline.ts`**, so footsteps, flickers, creature cues and thresholds come from the
same functions that drive the picture. The output is `app/public/audio/lull_mix.wav` (gitignored), and the
script is committed. No downloaded audio unless review demands it; any used will be disclosed.

---

## 1. Leitmotif: the lullaby (original)
- **Form:** 8 bars of 6/8 at a dotted-quarter of about 54 bpm, D Dorian (the raised 6th makes it tender
  and slightly wrong). A simple rocking contour that's singable after one hearing.
- **Instruments (one melody, many bodies):**
  - **Hum:** distant (Margin), formant-synthesised closed-mouth voice with breath, vibrato and jitter.
  - **Music box:** inharmonic metal-tine partials and comb clack, slowing and detuning as it winds down
    (Playroom).
  - **Mobile:** sparse chimes, 2–3 notes (Playroom chase).
  - **Gramophone:** band-limited 300 Hz–3.5 kHz, crackle and wow (Library).
  - **Star-light:** soft hum with a toy-box shimmer (Dark).
  - **Host hum:** close, intimate (Home).

## 2. Room tones (bed layer, per zone)

| Zone | Room tone | Spectral notes | Level |
|---|---|---|---|
| Margin | dead HVAC rumble, 120 Hz tube ballast buzz (flicker-gated), damp drip | low-mid, buzz bandpassed | −30 dB |
| Playroom (lit) | big air-handler wash, carousel motor whirr, padded-room deadness | broadband soft | −28 dB |
| Playroom (dark) | the air handler **cut** with the lights; near-silence and our breath | — | −40 dB |
| Pool | huge tiled reverb (RT60 about 4 s), filtration hum, lapping, distant drips | lows + glassy highs | −29 dB |
| Library | fire crackle (left), rain on glass (right), a slow clock, gramophone | warm mids | −27 dB |
| Greenhouse | condensation drips, glass ticking, humid hiss, distant pipe knock | highs soft, wide | −30 dB |
| Snowfield | almost nothing: a soft wind hush, snow ticks on the jacket | air only | −42 dB |
| Dark | absolute silence and a sub-audible 28 Hz pressure | sub only | −50 dB |
| Home | fridge hum, clock tick, TV murmur behind a wall, simmering pot | domestic mids | −30 dB |

## 3. Footsteps (on the visual heel strike, from the shared gait function)

| Surface | Zones | Recipe |
|---|---|---|
| wet carpet | Margin, Dark | soft low thud and a squelch (lowpassed noise burst + short suck) |
| vinyl padding | Playroom | dull foam thump, vinyl squeak on 1 in 3 steps; heavier and faster on the run |
| wet tile / ankle water | Pool | splash: transient + filtered noise tail + droplets; the freeze is silent |
| floorboards / rug | Library | wood knock with a creak on alternate steps; rug-dampened |
| brick + soil | Greenhouse | grit scrape and a soft crunch |
| snow | Snowfield | crisp crunch (granular, compression squeak) |
| carpeted stairs / floorboards | Home | muffled thud, a creak on the 5th stair |

## 4. SFX cue sheet

| Time | Visual trigger | SFX | Category | Pan / space | Level |
|---|---|---|---|---|---|
| 0.00 | torch rolling on carpet | rolling rattle of metal on nap, slowing | micro foley | L→C | −14 dB |
| 0.60 | quilt hem dragged around the corner | heavy cloth drag, far | meso | R far, reverb | −24 dB |
| 1.5 | sit up, grab the torch | body rustle, breath intake, torch knock | micro | C | −16 dB |
| 3.5 | far tube flickers | ballast tick and buzz bursts | micro | far C | −26 dB |
| 3.5 | humming begins | lullaby hum bars 1–2, very distant | leitmotif | far, wet | −34 dB |
| 9.5 | extra footstep behind | single wet-carpet step, closer than it should be | micro | rear-R (wide) | −18 dB |
| 9.7 | torch stutter | filament buzz + contact crackle | micro | hand position R | −20 dB |
| 12.0 | rainbow door | music box leaking (lowpassed), warm | leitmotif | C ahead | −26 dB |
| 14.0 | push through the door | door creak + air-pressure change, opening into a bright wash | meso | C | −16 dB |
| 15–35 | playroom | music box carousel (lullaby), air handler | leitmotif + bed | C, room | −22 dB |
| 31.0 | structure breathes | low vinyl creak in time with the music | meso | R | −26 dB |
| 35.0 | music box winds down | slowing, pitch sag, last two tines, mechanical clunk | leitmotif | C | −22 dB |
| 35.6–37.0 | — | **silence** (room tone cut to the breath) | — | — | — |
| 37.0 | bank lights off | three heavy contactor CLUNKs approaching, the air handler spinning down | macro | far → near | −10 dB |
| 39.0 | it unfolds | joint pops, vinyl stretch, foam groan, tube breath | macro | C-R, huge | −12 dB |
| 41.5–48 | run | heavy breath, fast steps, its footfalls (foam boom), nets snapping, balls bouncing | all | wide | −12 dB |
| 45.0 | mobile | 3 chime notes; its thumping stops for 1 beat | leitmotif | rear | −20 dB |
| 48.6 | fire door | push-bar clack, door boom, slam + creature impact thud | macro | C | −6 dB (peak of film) |
| 52.0 | corridor | ringing tile silence; a drip | bed | — | −34 dB |
| 52.5 | foot-bath | splash steps | micro | C | −18 dB |
| 55.0 | pool reveal | room bloom into a big reverb, filtration hum | bed | wide | −28 dB |
| 66.0 | step in, ripples | splash; ripples "lapping" outward | micro | C → front | −16 dB |
| 66.5 | fringe lifts | wet slap under water (lowpassed), torch stutter | meso | front-R | −22 dB |
| 69–75 | freeze | heartbeat (felt, 55 Hz), held breath, water sheeting, fingernails tapping tile | micro | R close | −20 dB |
| 75.0 | drip far away | plink + ring (tile reverb) | micro | far L | −18 dB |
| 75.2 | it darts | water rush moving L | meso | R → L | −18 dB |
| 80.5 | QUIET door | brass handle, wood creak, warmth (fire rises) | micro | C | −18 dB |
| 82–93 | library | gramophone lullaby, fire, rain, clock | leitmotif + bed | gramophone R | −24 dB |
| 93.0 | record ends | needle into the run-out groove: hiss and a thump per rotation | micro | R | −24 dB |
| 93.5–96 | lamps off in sequence | pull-chain clicks approaching, each one closer and drier | micro | far → near | −18 dB |
| 96.0 | found: *shh* | nothing. Silence under the beam | — | — | — |
| 99.0 | flicker 1 | paper rustle **only inside the dark frames** | micro | C ahead | −20 dB |
| 104.0 | flicker 2 | rustle + a book falling off a shelf | micro | C | −18 dB |
| 105.0 | jolt the torch | battery rattle, contact snap, filament ping | micro | hand R | −12 dB |
| 107.0 | back hits the French doors | glass pane rattle, latch | micro | rear | −14 dB |
| 109.0 | hand-head on glass | paper squeak on glass | micro | C | −18 dB |
| 111.0 | flicker, it's gone | a breathy "shhh" from nowhere (left), then silence | micro | L wide | −22 dB |
| 114.0 | greenhouse | humid hiss, drips, glass ticks | bed | wide | −30 dB |
| 118.0 | leaves turn | soft leaf rustle following the beam's direction | micro | follows beam | −28 dB |
| 126.0 | the head opens | fibrous creak (stressed rope), leaf hiss, pane rattle | meso | top | −16 dB |
| 129.0 | torch OFF | **click**, then the beam-hum disappears | micro | hand R | −14 dB |
| 132–136 | hide | held breath, drips on the bench, the disc brushing leaves above | micro | top, close | −24 dB |
| 136.0 | grow-light timer | relay clunk + ballast hum | micro | R | −18 dB |
| 136.4 | it smothers the lamp | moist seal + hum muffled to nothing | meso | R | −16 dB |
| 142.6 | garden door | swollen-wood door judder; cold air in (pressure drop, hiss) | meso | C | −18 dB |
| 144.0 | snow | silence; snow ticks; the torch click on | bed | — | −40 dB |
| 148–152 | footprints | snow crunch steps | micro | C | −18 dB |
| 152.0 | prints stop | **hollow creak under us** (sub + wood-like groan), stutter | macro | below | −14 dB |
| 155.0 | crust cracks | ice cracking network racing outward, collapse whoomph | macro | everywhere | −8 dB |
| 155.5–160 | fall | rushing snow/air, beam spin whoosh, cut to silence | meso | C | −12 dB → silence |
| 160.0 | impact | body-on-carpet thud (dull), breath knocked out | macro | C | −10 dB |
| 163.0 | star-light | lullaby hum + shimmer, far ahead | leitmotif | C far | −28 dB |
| 166.0 | torch dies | click… click… click (nothing) | micro | hand R | −16 dB |
| 174.6 | red door opens | latch, door swing, warm interior noise blooms (clock, fridge, TV) | meso | C | −20 dB |
| 176–191 | home | the Host's hum from the kitchen (close-miked warmth), domestic bed | leitmotif | C-L | −22 dB |
| 186.0 | at the sink | running tap, plate rubbing, steam | micro | C | −24 dB |
| 191.0 | it stops humming | **silence** (tap off, room tone drops 6 dB) | — | — | — |
| 192.0 | it turns | heavy cloth turning, knuckle pops | micro | C | −20 dB |
| 195–200 | stairs | heavy steps, creak; the hum resumes behind | micro | C / rear | −20 dB |
| 204.0 | lie down | mattress, pillow, a quilt sliding over (huge, close) | micro | C close | −16 dB |
| 206–213 | the Host's hand | hum very close, both ears; breath slowing | leitmotif | C intimate | −18 dB |
| 209.0 | torch slips, rolls | knock, roll on boards, **jolt click on** | micro | R low | −16 dB |
| 213–216 | last blink | everything ducks to the hum and a single heartbeat, then cut | — | — | — |

## 5. Mixing & mastering instructions
1. **Silences are designed, not empty:** at 35.6, 96.0, 129.0 and 191.0, drop the room tone completely
   except the breath, so the absence is felt.
2. **No sub-collisions:** the fire door slam (48.6), crust collapse (155.0) and impact (160.0) each sit
   alone in the low end. Nothing else under 120 Hz within ±300 ms.
3. **The torch is always close and right** (hand position), panned with the hand rig, so it becomes the
   viewer's body.
4. **Creature sounds** are spatialised from their screen positions (the scenes publish positions through
   the shared timeline module; the sound script reads the same functions).
5. **Loudness:** master to about −15 LUFS integrated and −1.5 dBTP with a true-peak limiter. Check the
   loudest moments (slam, collapse) aren't limited by more than 2 dB.

---

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
