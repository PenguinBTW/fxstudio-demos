// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL full sound design + mix, generated in code: room tone per zone, surface footsteps on the visual heel
// strikes (same gait function as the picture), torch foley, breath/heartbeat, creature sounds, door/threshold
// foley and the original lullaby (hum, music box, mobile, gramophone). Reads the one clock (film.ts).
//   bun scripts/lull/sound.ts   →  app/public/audio/lull_mix.wav (gitignored)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodeWav, SVF, Noise } from '../sfx/synth';
import { CUE, EYES, FILM_END, FLICKERS, JOLTS, ZONES, authority, eyeIn, filmAt, storyAt } from '../../src/scenes/lull/film';
import { Bus, CHIME, LULLABY, LULL_BASS, MUSICBOX, N, SR, db, expEnv, fnoise, freeverb, gen, hum, limit, lufs, mtof, rngOf, struck, thud } from './sound_lib';

// all cue times below are STORY time; the mix is laid out in FILM time (the picture's retime map)
const T = filmAt(FILM_END) + 0.6, LEN = N(T);
const dry = new Bus(LEN);
const REV: Record<string, [number, number, number]> = { margin: [0.7, 0.5, 0.55], playroom: [0.82, 0.4, 0.6], pool: [0.93, 0.2, 1.0], library: [0.62, 0.7, 0.35], greenhouse: [0.8, 0.45, 0.5], snow: [0.3, 0.8, 0.12], dark: [0.9, 0.5, 0.45], home: [0.5, 0.7, 0.28] };
const wet: Record<string, Bus> = Object.fromEntries(ZONES.map((z) => [z.id, new Bus(LEN)]));
const zoneAt = (t: number) => ZONES[authority(t)]!.id;
let seed = 1; const R = () => rngOf(seed++);
/** Place a mono voice: dry + send to the reverb of the zone it happens in. */
function put(sig: Float32Array, t: number, gainDb: number, pan = 0, send = 0.35) { putF(sig, filmAt(t), gainDb, pan, send); }
/** Place at a FILM time (for things that keep real-time pacing: music, clocks). */
function putF(sig: Float32Array, tf: number, gainDb: number, pan = 0, send = 0.35) {
  const g = db(gainDb); dry.put(sig, tf, g, pan); wet[zoneAt(Math.max(0, storyAt(tf)))]!.put(sig, tf, g * send, pan);
}
const near = (a: number, b: number, x: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
/** Friction creak (stick-slip): an irregular train of tiny slips exciting the material's body resonances.
 *  f0→f1 sets the slip rate sweep (higher = tighter squeak); the body resonance follows the material. */
const creak = (t: number, dur: number, f0: number, f1: number, g: number, pan = 0, send = 0.4) => {
  const r = R(), b1 = new SVF(), b2 = new SVF(), b3 = new SVF(), body = 300 + 3.2 * (f0 + f1) / 2; let ph = 0, slow = 0;
  put(gen(dur, (x) => {
    slow += ((r() - 0.5) * 2 - slow) * 0.0008;
    const rate = (20 + 0.35 * (f0 + (f1 - f0) * x / dur)) * (1 + 0.6 * slow);
    ph += rate / SR; let imp = 0;
    if (ph >= 1) { ph -= 1; if (r() > 0.18) imp = (0.35 + 0.65 * r()) * (r() < 0.5 ? 1 : -1); }
    const env = Math.sin(Math.PI * Math.min(1, x / dur)) ** 0.7;
    return (b1.process(imp, body, 9, 'bp') + 0.6 * b2.process(imp, body * 2.27, 12, 'bp') + 0.3 * b3.process(imp, body * 4.1, 14, 'bp')) * env * 6;
  }), t, g, pan, send);
};
/** Rattle: a quick cluster of small noise-grain knocks (glass in a frame, a pane in its glazing bars). */
const rattle = (t: number, dur: number, fc: number, g: number, pan = 0, send = 0.3) => {
  const r = R(); for (let k = 0, x = 0; x < dur; k++, x += 0.012 + 0.03 * r()) put(fnoise(r, 0.02, () => fc * (0.8 + 0.4 * r()), 3, 'bp', expEnv(0.0004, 0.004)), t + x, g - 6 * (x / dur) - 3 * r(), pan, send);
};

// ---------------------------------------------------------------- room tones (per zone, crossfaded at the doors)
function bed(z: string, a: number, b: number, f: (t: number) => number, gainDb: number, send = 0.2, panW = 0) {
  const fa = filmAt(a), fb = filmAt(b), t0 = Math.max(0, fa - 0.4), t1 = Math.min(T, fb + 0.4);
  const s = gen(t1 - t0, (lt) => { const tf = lt + t0; return f(storyAt(tf)) * near(fa - 0.4, fa + 0.4, tf) * (1 - near(fb - 0.4, fb + 0.4, tf)); });
  dry.put(s, t0, db(gainDb), panW); wet[z]!.put(s, t0, db(gainDb) * send, -panW);
}
const zw = (id: string) => ZONES.find((z) => z.id === id)!;
{
  // margin: dead HVAC rumble + flickering ballast buzz
  const nz = new Noise(R(), 'brown'), f = new SVF(), bz = new SVF(); let ph = 0;
  bed('margin', 0, zw('margin').t1, (t) => { ph += 120 / SR; const buzz = bz.process(((ph % 1) * 2 - 1), 240, 3, 'bp') * (0.6 + 0.4 * Math.sin(t * 2.3)); return f.process(nz.next(), 140, 0.7, 'lp') * 0.8 + buzz * 0.12 * (t < 6.1 ? 1 : 0); }, -30, 0.3);
}
{
  // playroom: big air handler + carousel motor while lit; spins down when the banks die
  const nz = new Noise(R(), 'pink'), f = new SVF(); let ph = 0;
  bed('playroom', zw('playroom').t0, zw('playroom').t1, (t) => {
    const on = 1 - near(CUE.banks[0]!, CUE.banks[0]! + 1.6, t), mot = t < CUE.musicboxStop ? 1 : 0;
    ph += (55 + 3 * Math.sin(t)) / SR;
    return f.process(nz.next(), 200 + 500 * on, 0.7, 'lp') * (0.15 + 0.85 * on) + Math.sin(ph * Math.PI * 2) * 0.08 * mot * on;
  }, -27, 0.25);
}
{
  // pool: filtration hum, lapping water, the tiled hush (huge reverb)
  const nz = new Noise(R(), 'pink'), f = new SVF(), g = new SVF(); let ph = 0;
  bed('pool', zw('pool').t0 + 2.5, zw('pool').t1, (t) => { ph += 60 / SR; const lap = g.process(nz.next(), 380, 1.2, 'bp') * (0.5 + 0.5 * Math.sin(t * 0.9) * Math.sin(t * 0.37)); return f.process(lap, 900, 0.7, 'lp') + Math.sin(ph * Math.PI * 2) * 0.05; }, -28, 0.8);
}
{
  // library: fire (left), rain on the windows (right), slow clock
  const nz = new Noise(R(), 'pink'), f = new SVF(), r = new SVF(), nz2 = new Noise(R(), 'white');
  bed('library', zw('library').t0, zw('library').t1, (t) => {
    const fire = f.process(nz.next(), 700, 0.9, 'bp') * (t < CUE.lampsOff[5]! ? 1 : 0.25);
    const rain = r.process(nz2.next(), 5000, 0.7, 'hp') * 0.12;
    return fire * 0.7 + rain;
  }, -28, 0.15, 0.1);
  for (let tf = filmAt(zw('library').t0) + 0.3; tf < filmAt(zw('library').t1); tf += 1.0) putF(fnoise(R(), 0.03, () => 2600, 2.5, 'bp', expEnv(0.0005, 0.005)), tf, -42, 0.4, 0.3);
  for (let k = 0; k < 160; k++) { const rr = R(), t = zw('library').t0 + rr() * (zw('library').t1 - zw('library').t0); put(fnoise(rr, 0.02, () => 3000, 1, 'bp', expEnv(0.001, 0.004)), t, (t < CUE.lampsOff[5]! ? -30 : -40), -0.6, 0.2); }
}
{
  // greenhouse: humid hiss, condensation drips, glass ticks
  const nz = new Noise(R(), 'pink'), f = new SVF();
  const f2 = new SVF();
  bed('greenhouse', zw('greenhouse').t0, zw('greenhouse').t1, () => f2.process(f.process(nz.next(), 3500, 0.6, 'hp'), 9000, 0.6, 'lp') * 0.6, -37, 0.3);
  for (let k = 0; k < 14; k++) { const rr = R(), t = zw('greenhouse').t0 + 2 + k * 2.4 + rr() * 1.2; put(fnoise(rr, 0.06, (x) => 1400 - 6000 * x, 1.2, 'bp', expEnv(0.001, 0.012)), t, -40 - rr() * 5, (rr() - 0.5) * 0.8, 0.5); }
}
{
  // snow: almost nothing — a soft hush
  const nz = new Noise(R(), 'pink'), f = new SVF();
  bed('snow', zw('snow').t0, CUE.fall, (t) => f.process(nz.next(), 350 + 100 * Math.sin(t * 0.4), 0.6, 'lp') * (0.7 + 0.3 * Math.sin(t * 0.21)), -40, 0.05);
}
{
  // dark: pressure only
  let ph = 0; bed('dark', zw('dark').t0 + 0.3, CUE.doorOpen, () => { ph += 28 / SR; return Math.sin(ph * Math.PI * 2); }, -44, 0);
  // home: fridge hum, clock, TV murmur behind a wall
  const nz = new Noise(R(), 'pink'), f = new SVF(); let p2 = 0;
  bed('home', CUE.doorOpen, T, (t) => { p2 += 50 / SR; const tv = f.process(nz.next(), 900, 1.4, 'bp') * (0.5 + 0.5 * Math.sin(t * 7.3) * Math.sin(t * 3.1)); const sleepy = 1 - 0.7 * near(205, 214, t); return (Math.sin(p2 * Math.PI * 2) * 0.12 + Math.sin(p2 * Math.PI * 4) * 0.05 + tv * 0.25) * sleepy; }, -31, 0.2, -0.2);
  for (let tf = filmAt(CUE.doorOpen) + 0.5; tf < T - 1; tf += 1.0) putF(fnoise(R(), 0.03, () => 2200, 2.5, 'bp', expEnv(0.0005, 0.005)), tf, -40 - 6 * near(205, 214, storyAt(tf)), 0.3, 0.2);
}

// ---------------------------------------------------------------- footsteps on the heel strikes
function step(surface: string, t: number, speed: number, foot: number, k: number) {
  const r = R(), run = Math.min(1, Math.max(0, (speed - 1.8) / 2)), g = -22 + 6 * run + 3 * Math.min(1, speed / 1.3), pan = foot ? 0.1 : -0.1;
  const body = thud(r, 150 + 30 * run, 85 + 10 * run, 0.022 + 0.012 * run, 0.25);   // a heel knock, not a kick drum
  if (surface === 'carpet') { put(body, t, g - 2, pan); put(fnoise(r, 0.12, (x) => 1400 - 4000 * x, 2, 'bp', expEnv(0.01, 0.035), 'pink'), t + 0.01, g - 8, pan); }
  else if (surface === 'vinyl') { put(body, t, g, pan); put(fnoise(r, 0.06, () => 2500, 0.8, 'lp', expEnv(0.002, 0.02)), t, g - 6, pan); if (k % 3 === 0) put(gen(0.07, (x) => Math.sin(Math.PI * 2 * (1900 - 3000 * x) * x) * Math.exp(-x / 0.025)), t + 0.02, g - 14, pan); }
  else if (surface === 'tile') { put(fnoise(r, 0.03, () => 3500, 0.8, 'hp', expEnv(0.0005, 0.006)), t, g - 4, pan, 0.6); put(body, t, g - 6, pan, 0.6); }
  else if (surface === 'water') { put(fnoise(r, 0.3, (x) => 2200 - 1500 * x, 0.9, 'bp', expEnv(0.006, 0.07)), t, g, pan, 0.7); for (let d = 0; d < 4; d++) put(struck(1800 + 1600 * r(), [[1, 1, 0.02]], 0.06, r, 0), t + 0.05 + 0.1 * r(), g - 14, pan + (r() - 0.5) * 0.4, 0.7); }
  else if (surface === 'wood') { put(thud(r, 160, 110, 0.03, 0.4), t, g - 3, pan); put(fnoise(r, 0.05, () => 1800, 1.0, 'bp', expEnv(0.001, 0.012)), t, g - 10, pan); if (k % 5 === 2) creak(t + 0.03, 0.22, 60, 80, g - 14, pan, 0.3); }
  else if (surface === 'brick') { put(thud(r, 140, 95, 0.02, 0.3), t, g - 9, pan); put(fnoise(r, 0.09, () => 2600, 0.9, 'bp', expEnv(0.002, 0.03)), t, g - 9, pan); }
  else if (surface === 'snow') { for (let c = 0; c < 22; c++) put(fnoise(r, 0.012, () => 2500 + 2500 * r(), 1.5, 'bp', expEnv(0.0005, 0.003)), t + c * 0.006 + 0.004 * r(), g - 6, pan, 0.1); put(thud(r, 95, 70, 0.035, 0), t, g - 12, pan, 0.1); }
  else { put(body, t, g - 3, pan); put(fnoise(r, 0.08, () => 900, 0.7, 'lp', expEnv(0.005, 0.03), 'pink'), t, g - 10, pan); }
}
ZONES.forEach((z, i) => {
  EYES[i]!.strikes.forEach((s, k) => {
    if (s.t < z.t0 || s.t >= Math.min(z.t1, T)) return;
    if (z.id === 'playroom' && s.t > CUE.slam - 0.03 && s.t < CUE.sprint - 0.05) return;   // thrown / on the floor
    let surf = z.surface ?? 'carpet';
    if (z.id === 'pool') surf = s.t < 52.6 ? 'tile' : s.t < 54.1 ? 'water' : s.t >= CUE.stepIn - 0.1 && s.t < 80.0 ? 'water' : 'tile';
    if (z.id === 'home' && s.t > 196 && s.t < 200.5 && k % 5 === 4) put(gen(0.35, (x) => Math.sin(Math.PI * 2 * (140 + 60 * x) * x + Math.sin(x * 70)) * Math.exp(-x / 0.12) * 0.5), s.t + 0.03, -26, 0.1);
    step(surf, s.t, s.speed, s.foot, k);
  });
});

// ---------------------------------------------------------------- breath and heartbeat (driven by fear and speed)
{
  const nz = new Noise(R(), 'pink'), f = new SVF(); let ph = 0;
  const held = (t: number) => (t > 69.2 && t < 75.4) || (t > 132.0 && t < 136.4) || (t > 191.1 && t < 192.6);
  let curF = 0, curV = 0;
  const s = gen(T, (tf, i) => {
    const t = storyAt(tf);
    if (i % 480 === 0) { const e = eyeIn(authority(t), t); curF = e.fear; curV = e.speed; }
    const fear = curF, v = curV, run = Math.min(1, Math.max(0, (v - 1.8) / 2));
    ph += (0.24 + 0.2 * fear + 0.45 * run) / SR;
    const c = ph % 1, inh = c < 0.4 ? Math.sin(Math.PI * c / 0.4) : 0, exh = c >= 0.45 ? Math.sin(Math.PI * (c - 0.45) / 0.55) * 0.8 : 0;
    const amp = (0.25 + 0.5 * fear + 0.9 * run) * (held(t) ? 0.05 : 1) * (1 - near(213, 215.5, t) * 0.6);
    return f.process(nz.next(), inh > 0 ? 1500 : 900, 0.9, 'bp') * (inh + exh) * amp;
  });
  putF(s, 0, -24, 0, 0.05);
  const beats: [number, number, number][] = [[69.4, 75.4, 1.35], [131.6, 136.6, 1.5], [191.0, 195.0, 1.3], [212.5, 216.4, 0.9]];
  // heard from inside: a muffled lub-dub — a short low body plus the chest-wall thump in the 100–250 Hz band (audible on phones)
  const beat = (t: number, g: number) => { const r = R(); put(thud(r, 85, 62, 0.04, 0), t, g, 0, 0); put(fnoise(r, 0.09, () => 160, 1.2, 'bp', expEnv(0.006, 0.03), 'pink'), t, g + 2, 0, 0); };
  for (const [a, b, hz] of beats) for (let t = a; t < b; t += 1 / hz) { beat(t, -31); beat(t + 0.17, -35); }
}

// ---------------------------------------------------------------- torch foley
{
  const click = (t: number, g = -22) => { put(fnoise(R(), 0.02, () => 4000, 1.2, 'bp', expEnv(0.0005, 0.004)), t, g, 0.35, 0.1); put(struck(2600, [[1, 1, 0.01], [2.3, 0.6, 0.006]], 0.05, R(), 0.5), t, g - 6, 0.35, 0.1); };
  for (const t of [CUE.torchOff, CUE.torchOnSnow, 166.6, 167.4, 168.2, CUE.torchImpact + 0.02]) click(t);
  for (const fl of FLICKERS) {
    const d = Math.max(0.08, fl.d), r = R(); let ph = 0;
    put(gen(d + 0.05, (x) => { ph += 100 / SR; return (Math.sin(ph * Math.PI * 2) * 0.3 + (r() * 2 - 1) * 0.7) * (r() < 0.3 ? 1 : 0.2) * Math.min(1, x / 0.005) * Math.exp(-Math.max(0, x - d) / 0.01); }), fl.t, fl.k === 'gap' ? -32 : -27, 0.35, 0.1);
  }
  for (const j of JOLTS) for (let c = 0; c < 7; c++) { const r = R(); put(struck(2500 + 3000 * r(), [[1, 1, 0.012], [2.4, 0.5, 0.008]], 0.05, r, 0.4), j + c * 0.022 + 0.01 * r(), -20 - c, 0.35, 0.1); }
  // frame 0: the torch rolling on the carpet, slowing
  for (let c = 0; c < 14; c++) { const t = 1.65 * (1 - Math.pow(1 - c / 14, 0.6)); put(struck(1900 + 300 * Math.sin(c), [[1, 1, 0.015], [2.6, 0.4, 0.01]], 0.05, R(), 0.6), t, -24 - c * 0.4, 0.2, 0.3); }
  put(fnoise(R(), 1.7, () => 2200, 1.3, 'bp', (x) => Math.max(0, 1 - x / 1.7) * 0.5), 0, -28, 0.2, 0.3);
  // the final shot: the torch slips off the bed, hits the boards, clicks on, rolls
  put(thud(R(), 210, 120, 0.04, 0.6), CUE.torchImpact, -18, 0.3, 0.3);
  for (let c = 0; c < 18; c++) { const t = CUE.torchImpact + 0.1 + 3.4 * (1 - Math.pow(1 - c / 18, 0.6)); put(struck(1700 + 200 * Math.sin(c * 2), [[1, 1, 0.012]], 0.04, R(), 0.5), t, -27 - c * 0.3, 0.3, 0.2); }
}

// ---------------------------------------------------------------- the lullaby
const EIGHTH = 0.37;
function musicBox(t0: number, t1: number, gainDb: number, pan: number, opts: { muffle?: (t: number) => number; slow?: [number, number]; send?: number } = {}) {
  // local clock: rate 1, slowing to 0.3 across `slow`, pitch sagging; notes stop at the end of `slow`
  const loopLen = 48;
  let tau = 0; const dt = 0.005;
  for (let tf = filmAt(t0); tf < filmAt(t1); tf += dt) {
    const t = storyAt(tf);
    const sl = opts.slow ? near(opts.slow[0], opts.slow[1], t) : 0;
    const rate = 1 - 0.7 * sl, pitch = 1 - 0.035 * sl * sl;
    const e0 = Math.floor(tau / EIGHTH), e1 = Math.floor((tau + rate * dt) / EIGHTH);
    if (e1 > e0 && !(opts.slow && t >= opts.slow[1])) {
      const e = e1 % loopLen;
      for (const [s, , m] of LULLABY) if (s === e) putF(muff(struck(mtof(m + 12) * pitch, MUSICBOX, 2.2, R()), opts.muffle?.(t)), tf, gainDb - 6 * sl, pan, opts.send ?? 0.4);
      for (const [s, m] of LULL_BASS) if (s === e) putF(muff(struck(mtof(m + 12) * pitch, MUSICBOX, 2.6, R(), 0.08), opts.muffle?.(t)), tf, gainDb - 7 - 6 * sl, pan - 0.1, opts.send ?? 0.4);
    }
    tau += rate * dt;
  }
}
function muff(sig: Float32Array, fc?: number) { if (!fc) return sig; const f = new SVF(); return sig.map((x) => f.process(x, fc, 0.7, 'lp')) as Float32Array; }
function hummed(t0: number, bars: number, tempo: number, gainDb: number, pan: number, send: number, opts: { bright?: number; fadeOut?: [number, number] } = {}) {
  const e = EIGHTH / tempo, notes: { t: number; d: number; m: number }[] = [];
  for (let k = 0; k * 48 < bars * 6; k++) for (const [s, d, m] of LULLABY) { const st = (k * 48 + s) * e; if (st < bars * 6 * e) notes.push({ t: st, d: d * e * 0.96, m: m - 12 }); }
  let sig = hum(notes, bars * 6 * e + 0.6, R(), { bright: opts.bright });
  if (opts.fadeOut) { const f0 = filmAt(t0); sig = sig.map((x, i) => x * (1 - near(filmAt(opts.fadeOut![0]) - f0, filmAt(opts.fadeOut![1]) - f0, i / SR))) as Float32Array; }
  put(sig, t0, gainDb, pan, send);
}
hummed(CUE.hum0, 4, 0.85, -38, -0.5, 1.2, { bright: 0.3 });                                   // distant hum in the margin
musicBox(CUE.rainbowOpen - 1.2, CUE.musicboxStop + 0.1, -21, 0.25, { muffle: (t) => (t < CUE.rainbowOpen ? 900 : t < 14.6 ? 3000 : 0), slow: [CUE.musicboxSlow, CUE.musicboxStop] });
put(thud(R(), 160, 90, 0.05, 0.9), CUE.musicboxStop + 0.05, -24, 0.25, 0.5);                  // the mechanism's last clunk
[[81, 0], [77, 0.25], [86, 0.55]].forEach(([m, d]) => put(struck(mtof(m), CHIME, 3, R(), 0.2), CUE.mobile + d, -20, -0.4, 0.6));
{ // gramophone: music box + hum "recording", band-limited, crackle, wow; then the run-out groove
  const g0 = zw('library').t0 + 0.2;
  const rec = new Bus(N(CUE.recordEnd - g0 + 1));
  const e = EIGHTH * 1.1; let n = 0;
  for (let k = 0; k < 2; k++) for (const [s, , m] of LULLABY) { const st = (k * 48 + s) * e; if (g0 + st < CUE.recordEnd) { rec.put(struck(mtof(m + 12) * (1 + 0.004 * Math.sin(st * 3.5)), MUSICBOX, 1.8, R()), st, 0.5, 0); n++; } }
  const bp1 = new SVF(), bp2 = new SVF(), r = R();
  const sig = rec.l.map((x, i) => { const y = bp2.process(bp1.process(x, 3200, 0.7, 'lp'), 350, 0.7, 'hp'); return y + (r() < 0.0006 ? (r() - 0.5) * 0.6 : 0) + (r() - 0.5) * 0.004; }) as Float32Array;
  put(sig.map((x, i) => x * (1 - near(filmAt(CUE.recordEnd) - filmAt(g0) - 0.3, filmAt(CUE.recordEnd) - filmAt(g0), i / SR))) as Float32Array, g0, -20, 0.55, 0.3);
  for (let t = CUE.recordEnd; t < 97.5; t += 1.3) put(fnoise(R(), 0.05, () => 1500, 0.8, 'bp', expEnv(0.002, 0.015)), t, -32, 0.55, 0.3);
  put(fnoise(R(), 97.5 - CUE.recordEnd, () => 3000, 0.7, 'bp', () => 0.25), CUE.recordEnd, -36, 0.55, 0.2);
}
hummed(CUE.starLight, 3, 0.8, -27, 0, 0.9, { bright: 0.5 });                                    // the star-light
hummed(CUE.humHome, 2.6, 0.9, -24, -0.35, 0.5, { bright: 0.7, fadeOut: [CUE.humStop - 0.1, CUE.humStop + 0.05] });
hummed(CUE.humResume, 4, 0.75, -22, -0.1, 0.3, { bright: 0.8 });                               // closer and closer
hummed(206.5, 3, 0.72, -17, 0, 0.15, { bright: 0.9 });

// ---------------------------------------------------------------- events
const boom = (t: number, g: number, pan = 0, f = 52, dec = 0.35) => put(thud(R(), f * 1.6, f, dec, 0.5), t, g, pan, 0.6);
const whoosh = (t: number, dur: number, g: number, pan = 0) => put(fnoise(R(), dur, (x) => 300 + 2200 * Math.sin(Math.PI * x / dur), 0.8, 'bp', (x) => Math.sin(Math.PI * x / dur)), t, g, pan, 0.3);
// margin
{ let ph = 0; const r = R(); put(gen(0.6, (x) => { ph += 120 / SR; return (((ph % 1) * 2 - 1) * 0.6 + (r() - 0.5) * 0.5) * (r() < 0.45 ? 1 : 0.1); }), 5.5, -24, 0.0, 0.4); }   // the tube strobing
put(thud(R(), 900, 300, 0.012, 1.0), 6.1, -20, 0.0, 0.5);
// the sting when the flashes show it in front of you: a hit (low boom + bright scrape) and a breath snatched in
boom(5.64, -9, 0, 55, 0.5); put(fnoise(R(), 0.5, (x) => 5000 - 7000 * x, 0.8, 'bp', expEnv(0.002, 0.12)), 5.64, -14, 0, 0.6);
put(fnoise(R(), 0.35, () => 1400, 1.0, 'bp', (x) => Math.sin(Math.PI * x / 0.35)), 5.7, -20, 0, 0.05); put(fnoise(R(), 0.25, () => 6000, 0.7, 'hp', expEnv(0.001, 0.05)), 6.1, -24, 0, 0.5);   // ...and pops
put(fnoise(R(), 1.0, () => 500, 0.7, 'lp', (x) => Math.sin(Math.PI * x)), CUE.hemDrag[0], -26, -0.1, 0.6);   // cloth drag through the door
put(thud(R(), 180, 110, 0.04, 0.8), CUE.doorShut, -24, 0, 0.6); creak(CUE.rainbowOpen, 0.9, 210, 260, -30, 0, 0.5);
step('carpet', CUE.footstepBehind, 1.0, 1, 0);                                                          // the extra footstep (behind)
put(fnoise(R(), 0.5, () => 600, 0.7, 'lp', (x) => Math.sin(Math.PI * x / 0.5)), 14.0, -26, 0, 0.4);      // pushing through
// playroom
for (let t = 31.0; t < CUE.musicboxStop; t += 1 / 0.43) creak(t, 0.9, 70, 85, -34, 0.4, 0.5);             // the frame breathing
CUE.banks.forEach((t, k) => { boom(t, -16 + k * 2, -0.5 + k * 0.3, 60, 0.18); put(fnoise(R(), 0.05, () => 3000, 1, 'bp', expEnv(0.001, 0.02)), t, -20 + k * 2, -0.5 + k * 0.3); });
for (let k = 0; k < 7; k++) { const t = CUE.unfold + 0.24 * k + 0.05 * Math.sin(k); boom(t, -18, 0.4, 70 + 10 * (k % 3), 0.15); creak(t, 0.6, 60 + 15 * k, 90 + 10 * k, -24, 0.4, 0.5); }
put(fnoise(R(), 1.6, () => 230, 3, 'bp', (x) => Math.sin(Math.PI * x / 1.6)), CUE.standUp - 0.3, -20, 0.2, 0.6);   // tube breath
// THE SLAM: it rears (vinyl groaning, air dragged through its tube), a held breath of near-silence, then the trunk
// crashes down: a sub hit, the crunch of padding, a shattering of plastic, and the whole ball pit raining down;
// the rush of air as you are thrown, the thud of you hitting the mats, the wind knocked out of you, ears ringing
creak(CUE.slamWind, 0.45, 70, 45, -14, -0.2, 0.5); put(fnoise(R(), 0.45, (x) => 200 + 700 * x, 2.5, 'bp', (x) => Math.sin(Math.PI * x / 0.45)), CUE.slamWind, -16, -0.2, 0.6);
boom(CUE.slam, -2, 0, 34, 1.1); put(thud(R(), 130, 48, 0.3, 0.9), CUE.slam, -5, 0, 0.6);
put(fnoise(R(), 0.5, () => 1400, 0.8, 'lp', expEnv(0.002, 0.12), 'pink'), CUE.slam, -6, 0, 0.6);
for (let c = 0; c < 40; c++) { const r = R(); put(fnoise(r, 0.02, () => 3000 + 4000 * r(), 2, 'bp', expEnv(0.0003, 0.004)), CUE.slam + 0.12 * Math.pow(r(), 2), -14 - 6 * r(), -0.5 + r(), 0.5); }
for (let c = 0; c < 320; c++) { const r = R(), dt = 0.15 + 2.4 * Math.pow(r(), 1.6); put(fnoise(r, 0.016, () => 2000 + 3000 * r(), 2.2, 'bp', expEnv(0.0003, 0.004)), CUE.slam + dt, -20 - 10 * dt / 2.5 - 6 * r(), -0.7 + 1.4 * r(), 0.45); }
put(fnoise(R(), 0.7, (x) => 300 + 1600 * Math.sin(Math.PI * x / 0.7), 1.6, 'bp', (x) => Math.sin(Math.PI * x / 0.7)), CUE.slam + 0.02, -14, 0, 0.1);   // air rushing past
put(fnoise(R(), 0.22, () => 1150, 2.0, 'bp', (x) => Math.sin(Math.PI * x / 0.22)), CUE.slam + 0.05, -17, 0, 0.05);                                   // a gasp
boom(CUE.slamLand, -6, 0, 60, 0.4); put(thud(R(), 170, 70, 0.08, 0.6), CUE.slamLand, -7, 0, 0.3);                                                    // you hit the floor
put(fnoise(R(), 0.35, () => 650, 2.5, 'bp', (x) => Math.min(1, x / 0.03) * Math.exp(-x / 0.12)), CUE.slamLand + 0.06, -15, 0, 0.05);                // the wind knocked out
// scrambling up: hands and knees squealing on the vinyl, ragged breaths
for (let k = 0; k < 4; k++) creak(CUE.getUp + 0.12 * k, 0.12, 300 + 60 * k, 380, -24, (k % 2 ? 0.3 : -0.3), 0.3);
for (let k = 0; k < 3; k++) put(fnoise(R(), 0.28, () => 1000 + 150 * k, 1.8, 'bp', (x) => Math.sin(Math.PI * x / 0.28)), CUE.getUp - 0.3 + 0.34 * k, -19, 0, 0.05);
// it bellows as it comes after you: a huge hoarse roar through its tube, deep thuds closing in
{ const r = R(); let ph = 0; const fl = [new SVF(), new SVF(), new SVF()];
  put(gen(1.8, (x) => { ph += (62 - 14 * x) / SR; const src = ((ph % 1) * 2 - 1) * 0.5 + (r() - 0.5) * 0.9; const v = fl[0]!.process(src, 330, 4, 'bp') + 0.7 * fl[1]!.process(src, 880, 5, 'bp') + 0.35 * fl[2]!.process(src, 2400, 6, 'bp'); return v * Math.min(1, x / 0.08) * Math.exp(-Math.max(0, x - 0.9) * 2.5); }), CUE.sprint + 0.15, -7, 0, 0.6); }
for (const tt of [45.6, 46.05, 46.5, 46.95, 47.4, 47.85]) boom(tt, -14 + 4 * near(45.6, 47.9, tt), 0, 44, 0.35);
// the Playmate's run: padded feet slamming the mats, vinyl squealing and stretching at the joints, nets twanging
for (let t = 41.4, k = 0; t < 49.6; t += 0.46, k++) {
  if (t > CUE.slamWind - 0.05 && t < CUE.getUp + 0.4) continue;
  const close = near(41.4, 48.6, t), pan = Math.sin(k * 1.3) * 0.3;
  boom(t, -22 + 8 * close, pan, 46, 0.3);
  put(fnoise(R(), 0.06, () => 900, 0.9, 'lp', expEnv(0.002, 0.02), 'pink'), t, -24 + 6 * close, pan, 0.4);       // the pad slapping down
  if (k % 2 === 0) creak(t + 0.05, 0.32, 260 + 40 * Math.sin(k), 320, -27 + 5 * close, pan, 0.4);              // vinyl squeal at a joint
  if (k % 3 === 1) creak(t + 0.12, 0.7, 50, 40, -26 + 5 * close, -pan, 0.5);                                   // padding stretching
}
// balls kicked out of the pit: a dry plastic clatter (noise grains), not tuned notes
for (let c = 0; c < 70; c++) { const r = R(); put(fnoise(r, 0.018, () => 2200 + 2600 * r(), 2.2, 'bp', expEnv(0.0004, 0.004)), 42.4 + 1.5 * Math.pow(r(), 0.7), -31 - 5 * r(), -0.4 + 0.8 * r(), 0.4); }
put(fnoise(R(), 0.9, () => 260, 3, 'bp', (x) => Math.sin(Math.PI * x / 0.9)), CUE.mobile + 0.1, -26, 0, 0.6);
put(struck(900, [[1, 1, 0.03], [2.4, 0.5, 0.02]], 0.1, R(), 0.8), CUE.doorHit, -18, 0, 0.4); whoosh(CUE.doorHit - 0.2, 0.5, -24);
boom(CUE.doorSlam, -10, 0, 48, 0.45); put(fnoise(R(), 0.3, () => 2500, 0.8, 'bp', expEnv(0.001, 0.06)), CUE.doorSlam, -16, 0, 0.6);
boom(CUE.creatureThud, -6, 0, 38, 0.7);
// pool
put(struck(2300, [[1, 1, 0.05]], 0.3, R(), 0.1), 52.2, -30, 0.3, 1);
put(gen(0.25, (x) => Math.sin(Math.PI * 2 * (2400 - 400 * x) * x) * Math.exp(-x / 0.05) * 0.3), 61.8, -36, 0.2, 0.8);  // the whistle's chain
put(fnoise(R(), 0.6, (x) => 300 - 150 * x, 1.2, 'bp', expEnv(0.02, 0.2)), CUE.fringeWake, -24, 0.3, 0.8);
// THE DROWNED stands up out of the deep end: a heavy surge, an eruption of water, then water pouring off it
boom(CUE.surface, -4, 0.3, 40, 0.8); put(fnoise(R(), 0.9, () => 2400, 0.7, 'lp', expEnv(0.003, 0.28), 'pink'), CUE.surface, -5, 0.3, 0.8);
put(fnoise(R(), 1.1, () => 5000, 0.8, 'hp', expEnv(0.004, 0.35)), CUE.surface + 0.03, -13, 0.3, 0.7);
put(fnoise(R(), 3.2, () => 1300, 0.9, 'bp', (x) => Math.min(1, x / 0.2) * Math.exp(-x / 0.9)), CUE.surface + 0.25, -19, 0.35, 0.8);     // water sheeting off it
for (let k = 0; k < 32; k++) { const r = R(); put(fnoise(r, 0.03, () => 1500 + 1600 * r(), 2.5, 'bp', expEnv(0.001, 0.012)), CUE.surface + 0.6 + 4.4 * r(), -29 - 5 * r(), 0.3 + 0.2 * (r() - 0.5), 0.6); }   // its hair dripping
// its hands slap down at your feet: two wet slaps
for (const pan of [-0.25, 0.45]) put(fnoise(R(), 0.16, () => 1500, 0.8, 'lp', expEnv(0.001, 0.05), 'pink'), CUE.fingersOnTile, -9, pan, 0.6);
// while you freeze: slow wet gurgling breaths above you
for (let k = 0; k < 4; k++) { const t0 = CUE.fingersOnTile + 0.5 + 0.72 * k; put(fnoise(R(), 0.62, () => 360 + 40 * k, 3, 'bp', (x) => Math.sin(Math.PI * x / 0.62) * (0.6 + 0.4 * Math.sin(x * 140))), t0, -17, 0.3, 0.5); }
// the drip: its neck snaps round; then it drops back under
put(fnoise(R(), 0.09, () => 900, 2, 'bp', expEnv(0.001, 0.03)), CUE.drip + 0.08, -15, 0.3, 0.4); creak(CUE.drip + 0.08, 0.2, 90, 60, -18, 0.3, 0.4);
boom(CUE.dart, -8, 0.3, 45, 0.5); put(fnoise(R(), 0.7, () => 2000, 0.7, 'lp', expEnv(0.003, 0.2), 'pink'), CUE.dart, -9, 0.3, 0.8);
// STINGS: the first fingers slap onto the tile beside your feet; the Shush's last jump lands right at the glass
boom(CUE.glassPress, -10, 0, 60, 0.4); put(fnoise(R(), 0.4, (x) => 6000 - 8000 * x, 0.8, 'bp', expEnv(0.002, 0.1)), CUE.glassPress, -14, 0, 0.3);
// JUMPSCARE STINGS (a hit: sub boom + bright tearing scrape, then a snatched breath)
const sting = (t: number, g: number, pan = 0) => { boom(t, g, pan, 58, 0.5); put(fnoise(R(), 0.55, (x) => 6500 - 8000 * x, 0.8, 'bp', expEnv(0.002, 0.14)), t, g - 4, pan, 0.5); put(fnoise(R(), 0.3, () => 1400, 1.0, 'bp', (x) => Math.sin(Math.PI * x / 0.3)), t + 0.08, g - 10, 0, 0.05); };
sting(CUE.surface + 0.04, -6, 0.3);                     // the Drowned stands up out of the water in front of you
sting(CUE.fingersOnTile, -5, 0.1);                       // its hands slap down at your feet
sting(41.0, -9, 0.1);                                   // the Playmate's tunnel mouth swings down into your face
sting(CUE.sprint + 1.7, -11, 0);                       // the look back: it is right behind you
sting(CUE.shushLeap + 0.05, -8, 0);   // the Shush, suddenly at arm's length
sting(CUE.etioleLunge + 0.15, -10, 0.2);                // the Etiole lunges at the torch
sting(192.85, -9, 0);                                   // the Host turns and lurches at you: a hollow where its face should be
boom(192.7, -10, 0, 50, 0.3); put(fnoise(R(), 0.5, () => 600, 0.8, 'lp', (x) => Math.sin(Math.PI * x / 0.5)), 192.62, -15, 0, 0.3);   // its heavy step, the quilt swinging
sting(CUE.etioleFace, -7, 0.15);                        // the Etiole drops down in front of your face under the bench
for (let k = 0; k < 3; k++) put(fnoise(R(), 0.35, () => 5200, 0.8, 'hp', (x) => Math.sin(Math.PI * x / 0.35)), CUE.etioleFace - 0.05 + 0.35 * k, -24, 0.15, 0.3);   // its petals brushing the bench
sting(CUE.darkFace, -3, 0); boom(CUE.darkFace, -6, 0, 36, 0.7);                             // in the last flicker its hood is right in front of you
put(fnoise(R(), 0.45, () => 950, 2.2, 'bp', (x) => Math.sin(Math.PI * x / 0.45)), CUE.darkFace + 0.06, -14, 0, 0.1);   // a breath out of the hollow
put(struck(2500, [[1, 1, 0.25], [2.76, 0.3, 0.1]], 1.0, R(), 0.2), CUE.drip, -20, -0.7, 1.4);
whoosh(CUE.dart, 1.6, -22, 0.2);
creak(CUE.quietDoor, 0.8, 190, 230, -26, -0.3, 0.3);
// library
CUE.lampsOff.forEach((t, k) => put(struck(1500, [[1, 1, 0.02], [3.1, 0.5, 0.01]], 0.06, R(), 0.8), t, -30 + k * 2, 0.2 - k * 0.05, 0.3));
// the Shush: each time it moves in the dark, a dry crumple of pasted paper, and under it a whispered shh
const crinkle = (t: number, dur: number, g: number, pan = 0) => { const r = R(); for (let x = 0; x < dur; x += 0.004 + 0.012 * r()) put(fnoise(r, 0.008 + 0.01 * r(), () => 1500 + 5000 * r(), 1.8, 'bp', expEnv(0.0003, 0.003)), t + x, g - 8 * r() - 6 * Math.abs(x / dur - 0.4), pan + 0.2 * (r() - 0.5), 0.35); };
crinkle(CUE.shushLeap + 0.02, 0.4, -14, 0);   // its paper body slamming to a stop in front of you
for (const t of [CUE.shushFlick1, CUE.shushFlick2, CUE.frenchDoors - 0.03, CUE.glassPress - 0.12]) { crinkle(t - 0.02, 0.32, -20, 0.1); put(fnoise(R(), 0.45, () => 3400, 1.4, 'bp', (x) => Math.sin(Math.PI * x / 0.45) ** 2), t + 0.05, -32, 0.1, 0.5); }
boom(CUE.shushFlick2 + 0.25, -26, -0.2, 120, 0.08);
rattle(CUE.frenchDoors, 0.25, 2200, -22, 0, 0.3);
creak(CUE.glassPress, 0.45, 500, 700, -32, 0, 0.2);
put(fnoise(R(), 0.9, () => 3200, 1.0, 'bp', (x) => Math.sin(Math.PI * Math.min(1, x / 0.9)) * (x < 0.15 ? x / 0.15 : 1)), CUE.shh, -24, -0.6, 0.6);
// greenhouse
put(fnoise(R(), 2.5, () => 6000, 0.7, 'hp', (x) => Math.sin(Math.PI * x / 2.5)), CUE.leavesTurn, -34, 0, 0.3);
creak(CUE.etioleWake, 1.8, 40, 70, -22, 0.1, 0.5); creak(CUE.etioleWake + 0.5, 1.4, 80, 60, -28, -0.2, 0.5);
rattle(CUE.etioleWake + 0.2, 0.5, 2600, -26, 0.3, 0.5);
whoosh(CUE.etioleLunge, 1.1, -20, 0);
put(fnoise(R(), 3.0, () => 5000, 0.7, 'hp', (x) => Math.sin(Math.PI * x / 3) * 0.6), 132.5, -32, 0.1, 0.3);
boom(CUE.growLights, -24, 0.6, 90, 0.06); { let ph = 0; put(gen(1.0, (x) => { ph += 100 / SR; return Math.sin(Math.PI * 2 * ph) * 0.2 * (1 - x); }), CUE.growLights, -30, 0.6, 0.3); }
// the Etiole smothers the grow light: wet suction as the disc seals over it, a pop, the ballast dying under the flesh
put(fnoise(R(), 0.7, (x) => 300 + 900 * x, 2.0, 'bp', (x) => Math.min(1, x / 0.5) * (x < 0.62 ? 1 : 0)), CUE.smother, -22, 0.6, 0.4); put(thud(R(), 220, 120, 0.02, 0.6), CUE.smother + 0.62, -24, 0.6, 0.4);
for (let k = 0; k < 5; k++) put(fnoise(R(), 0.4, () => 5500, 0.8, 'hp', (x) => Math.sin(Math.PI * x / 0.4) * 0.6), CUE.etioleWake + 0.6 + k * 0.9, -34, (k % 2 ? 0.3 : -0.3), 0.4);   // leaves brushed aside as it moves
creak(CUE.gardenDoor, 0.5, 120, 160, -26, -0.5, 0.3); put(fnoise(R(), 1.5, () => 4000, 0.7, 'hp', (x) => Math.sin(Math.PI * x / 1.5)), CUE.gardenDoor + 0.4, -30, 0, 0.1);
// snow → fall
creak(CUE.creak, 1.4, 60, 48, -14, 0, 0.1);
for (let c = 0; c < 60; c++) { const r = R(), t = CUE.cracks + 0.5 * Math.pow(c / 60, 0.7); put(fnoise(r, 0.02, () => 3000 + 3000 * r(), 1.5, 'bp', expEnv(0.0003, 0.004)), t, -16 - 6 * r(), r() * 1.6 - 0.8, 0.1); }
boom(CUE.fall, -10, 0, 40, 0.6);
put(fnoise(R(), CUE.land - CUE.fall, (x) => 400 + 2400 * x / 4.5, 0.6, 'bp', (x) => Math.min(1, x / 1.5) * (1 - near(4.3, 4.55, x))), CUE.fall, -16, 0, 0.05);
boom(CUE.land, -6, 0, 42, 0.4);
// dark → home
creak(CUE.doorOpen, 0.9, 200, 240, -28, 0, 0.3);
put(fnoise(R(), 4.6, () => 1500, 0.8, 'bp', (x) => (x < 4.4 ? 0.3 : 0)), 186.4, -34, -0.2, 0.3);                     // the tap running
put(fnoise(R(), 1.8, () => 420, 0.7, 'lp', (x) => Math.sin(Math.PI * x / 1.8)), CUE.hostTurn, -21, -0.1, 0.3); creak(CUE.hostTurn + 0.3, 1.2, 45, 35, -27, -0.1, 0.3);   // a heavy quilt dragging round, the floor taking its weight
for (let c = 0; c < 4; c++) put(struck(800, [[1, 1, 0.01]], 0.03, R(), 0.6), CUE.hostTurn + 0.6 + c * 0.17, -30, -0.1, 0.2);
put(fnoise(R(), 0.8, () => 300, 0.7, 'lp', expEnv(0.05, 0.3)), CUE.lieDown, -22, 0, 0.1);
put(fnoise(R(), 2.0, () => 700, 0.7, 'lp', (x) => Math.sin(Math.PI * x / 2)), CUE.quilt, -20, 0.2, 0.05);
put(fnoise(R(), 1.2, () => 900, 0.7, 'lp', (x) => Math.sin(Math.PI * x / 1.2) * 0.6), CUE.hand, -24, 0.3, 0.05);

// ---------------------------------------------------------------- ducks: held breaths before scares, ears ringing after impacts
const DUCKS: [number, number, number][] = [[5.3, 5.62, -14], [CUE.shushLeap - 0.3, CUE.shushLeap + 0.03, -16], [CUE.etioleFace - 0.35, CUE.etioleFace - 0.01, -16], [CUE.darkFace - 0.35, CUE.darkFace - 0.02, -20], [CUE.fingersOnTile - 0.3, CUE.fingersOnTile - 0.01, -16], [192.45, 192.7, -12], [CUE.surface - 0.3, CUE.surface - 0.01, -18], [CUE.slam - 0.24, CUE.slam - 0.01, -16], [CUE.slamLand + 0.03, CUE.slamLand + 1.5, -15]];
for (const [a, b, d] of DUCKS) {
  const fa = filmAt(a), fb = filmAt(b), i0 = Math.max(0, N(fa)), i1 = Math.min(LEN, N(fb) + N(0.4)), g = db(d);
  const buses = [dry, ...Object.values(wet)];
  for (let i = i0; i < i1; i++) { const t = i / SR, k = t < fb ? Math.min(1, (t - fa) / 0.03) : Math.max(0, 1 - (t - fb) / 0.4), m = 1 - (1 - g) * k; for (const bus of buses) { bus.l[i]! *= m; bus.r[i]! *= m; } }
}
// tinnitus after the landing (on top of the muffled mix)
putF(gen(1.6, (x) => Math.sin(Math.PI * 2 * 3600 * x) * (0.6 + 0.4 * Math.sin(x * 9)) * Math.min(1, x / 0.08) * Math.exp(-x / 0.6)), filmAt(CUE.slamLand) + 0.05, -32, 0, 0);
// ---------------------------------------------------------------- reverbs, sleep duck, master
for (const z of ZONES) { const [room, damp, w] = REV[z.id]!; const [l, r] = freeverb(wet[z.id]!.l, wet[z.id]!.r, room, damp, w); for (let i = 0; i < LEN; i++) { dry.l[i] += l[i]!; dry.r[i] += r[i]!; } }
// the very end: everything ducks under the hum as the eyes close; the final blink cuts to silence-as-loop
{ const fb = filmAt(CUE.lastBlink); for (let i = 0; i < LEN; i++) { const t = i / SR; const k = t > fb + 0.25 ? Math.max(0, 1 - (t - fb - 0.25) / 0.2) : 1; dry.l[i]! *= k; dry.r[i]! *= k; } }
const hp = [new SVF(), new SVF()]; for (let i = 0; i < LEN; i++) { dry.l[i] = hp[0]!.process(dry.l[i]!, 28, 0.7, 'hp'); dry.r[i] = hp[1]!.process(dry.r[i]!, 28, 0.7, 'hp'); }
// gentle upward levelling of the quietest passages (silence stays a weapon, but stays audible on a phone)
{
  const win = N(3), env = new Float32Array(LEN); let acc = 0;
  for (let i = 0; i < LEN; i++) { acc += dry.l[i]! * dry.l[i]! + dry.r[i]! * dry.r[i]!; if (i >= win) acc -= dry.l[i - win]! * dry.l[i - win]! + dry.r[i - win]! * dry.r[i - win]!; env[i] = acc; }
  const ref = Math.sqrt(Math.max(...Array.from({ length: 200 }, (_, k) => env[Math.floor((k + 0.5) / 200 * LEN)]! / win)) || 1e-9);
  let g = 1; const a = 1 - Math.exp(-1 / N(1.5));
  for (let i = 0; i < LEN; i++) {
    const ri = Math.max(1e-7, Math.sqrt(Math.max(0, env[Math.min(LEN - 1, i + (win >> 1))]!) / win)), dbBelow = 20 * Math.log10(ref / ri);
    const want = db(Math.min(9, Math.max(0, (dbBelow - 14) * 0.45)));
    g += (want - g) * a; dry.l[i]! *= g; dry.r[i]! *= g;
  }
}
const L0 = lufs(dry.l, dry.r), target = -15.5, gain = db(target - L0);
for (let i = 0; i < LEN; i++) { dry.l[i]! *= gain; dry.r[i]! *= gain; }
limit(dry.l, dry.r, -1.8);
const out = join(import.meta.dir, '../../public/audio'); mkdirSync(out, { recursive: true });
const st = { l: Float64Array.from(dry.l), r: Float64Array.from(dry.r) };
writeFileSync(join(out, 'lull_mix.wav'), encodeWav(st));
console.log(`[lull sound] ${T.toFixed(1)} s, loudness before gain ${L0.toFixed(1)} LUFS → target ${target}; after limiter ${lufs(dry.l, dry.r).toFixed(1)} LUFS → ${join(out, 'lull_mix.wav')}`);
