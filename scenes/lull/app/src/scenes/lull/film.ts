// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL — the one clock. Zone windows, every zone's first-person path, the torch's state (battery, flicker,
// on/off, jolts), exposure targets and named story cues. Pure TS (no three, no DOM): imported by the
// scenes, the transitions and the sound script, so picture and sound are driven by the same functions.
import { DEG, type K, clamp, eased, frameIdx, hash, lerp, near, pulse, sstep, stepped } from './lib/math';
import { type Door, type EyePose, type TorchPose, type V3, type ZoneDef, ZoneEye, mapThrough } from './lib/eye';

export const FILM_END = 216;

// ---------------------------------------------------------------- story cues (film seconds)
export const CUE = {
  hemDrag: [0.0, 1.5] as [number, number], doorShut: 1.65,
  pickUp: 2.2,
  hum0: 3.5,
  footstepBehind: 9.85,
  rainbowOpen: 12.1,
  musicboxSlow: 33.6, musicboxStop: 35.4,
  banks: [37.0, 37.45, 37.9, 38.35] as number[],
  unfold: 38.9, standUp: 40.6,
  mobile: 45.0, mobileStop: 45.9,
  // the set piece: its trunk rears over you, crashes down beside you and throws you; you land hard, scramble up and sprint
  slamWind: 42.15, slam: 42.6, slamLand: 43.3, getUp: 44.35, sprint: 44.9,
  doorHit: 48.55, doorSlam: 49.55, creatureThud: 49.75,
  footbath: 53.1,
  stepIn: 66.2, fringeWake: 66.7, surface: 70.6, fingersOnTile: 72.0, drip: 75.0, dart: 75.3,
  reflection: 78.1,
  quietDoor: 80.8,
  recordEnd: 93.0, lampsOff: [93.6, 94.1, 94.55, 94.95, 95.3, 95.6] as number[],
  shushFound: 97.7, shushFlick1: 99.0, shushFlick2: 104.0, jolt1: 105.0, shushLeap: 105.6, frenchDoors: 107.3, glassPress: 109.1, shushGone: 111.0, shh: 111.1,
  leavesTurn: 118.0, etioleWake: 126.0, etioleLunge: 127.6, etioleFace: 134.62, torchOff: 129.0, growLights: 136.0, smother: 136.6, handprint: 140.6, gardenDoor: 142.5,
  torchOnSnow: 144.1, printsEnd: 152.2, creak: 152.6, cracks: 155.0, fall: 155.45, land: 160.0,
  starLight: 163.2, torchDie: 166.0, darkFace: 167.66, torchDead: 168.4, fingers: 169.6, redDoor: 171.5, doorOpen: 174.6,
  humHome: 176.0, bowl: 181.2, fridge: 183.6, host: 186.4, humStop: 191.0, hostTurn: 191.8, point: 193.6, humResume: 195.6,
  ceilingStars: 201.6, lieDown: 204.0, quilt: 205.6, hand: 207.2, torchSlip: 209.0, torchImpact: 209.75, lastBlink: 215.72,
};

// ---------------------------------------------------------------- zones
export type ZoneId = 'margin' | 'playroom' | 'pool' | 'library' | 'greenhouse' | 'snow' | 'dark' | 'home';

const margin: ZoneDef = {
  id: 'margin', t0: 0, t1: 14.6, surface: 'carpet',
  route: [[0.15, 0.3], [0.1, -0.6], [0.0, -2.0], [0, -3.4], [0.0, -4.4], [0, -5.6], [0, -6.5], [0, -7.7]],
  move: [[0, 0], [2.6, 0], [3.4, 0.3], [5.0, 1.1], [6.5, 1.9], [8.0, 2.7], [9.6, 3.4], [9.9, 3.45], [12.0, 3.45], [12.6, 3.8], [13.4, 4.9], [14.0, 5.9], [14.6, 6.8], [15.3, 7.6]],
  height: [[0, 0.15], [1.7, 0.15], [2.45, 0.9], [2.85, 1.71], [3.2, 1.62], [3.6, 1.65], [13.0, 1.65], [13.8, 0.98], [14.6, 0.95]],
  roll: [[0, -14], [1.7, -14], [2.6, -5], [3.2, 0]],
  // frame 0: the eye is fixed on the doorway (narrow), widening as you get up
  fov: [[0, 27], [1.7, 30], [2.7, 54], [3.5, 58]],   // the eye locked on the doorway: the thing fills it
  fear: [[0, 0.35], [3, 0.15], [9.6, 0.2], [9.95, 0.85], [11.6, 0.6], [13.2, 0.3]],
  gaze: [
    { t: 0, abs: [1, 2.5] },
    { t: 1.75, abs: [0, -6], dur: 0.6 },
    { t: 2.7, rel: [0, -9], dur: 0.6 },
    { t: 3.7, rel: [0, -2] },
    { t: 4.1, at: [-0.2, 2.25, -2.1], dur: 0.6 },
    { t: 5.5, at: [1.1, 0.9, -2.6], dur: 0.6 },
    { t: 5.5, at: [0, 2.3, -4.8], dur: 0.3 },
    { t: 7.9, at: [0.43, 0.95, -6.44], dur: 0.6 },
    { t: 12.0, at: [0, 0.75, -6.5], dur: 0.5 },
    { t: 13.0, at: [0, 0.55, -6.5], dur: 0.5 },
    { t: 13.9, rel: [0, -12], dur: 0.4 },
  ],
  exit: { p: [0, -6.5], yaw: 0 },
};

const playroom: ZoneDef = {
  id: 'playroom', t0: 14.6, t1: 48.7, surface: 'vinyl',
  route: [[0, 0], [0, -1.0], [-0.8, -2.4], [-1.4, -3.8], [-1.1, -5.6], [0.2, -7.2], [1.0, -8.4], [0.6, -9.6], [-2, -8.2], [-6, -7.6], [-10, -8.2], [-13, -10.5], [-16, -13.2], [-19.4, -15.0], [-21, -15.0], [-22.2, -15.0]],
  move: [[14.6, 0], [15.4, 0.45], [16.6, 0.85], [18.6, 1.0], [19.8, 1.3], [22.0, 2.5], [23.6, 3.2], [25.0, 3.9], [26.5, 4.3], [28.5, 5.4], [31.0, 7.4], [33.2, 8.9], [35.4, 10.2], [36.4, 10.5], [41.3, 10.55], [42.3, 11.7], [42.6, 12.6], [43.3, 15.3], [44.35, 15.6], [44.9, 16.1], [45.5, 18.4], [46.3, 22.2], [47.3, 27.2], [48.3, 32.6], [48.7, 35.4], [49.2, 37.0]],
  height: [[14.6, 0.95], [15.5, 1.02], [16.9, 1.65], [42.55, 1.6], [43.3, 0.26], [44.35, 0.3], [44.95, 1.55], [48.7, 1.6]],
  // thrown: an arc through the air on top of the height keys
  drop: (t) => (t > CUE.slam && t < CUE.slamLand ? 1.45 * Math.sin(Math.PI * (t - CUE.slam) / (CUE.slamLand - CUE.slam)) : 0),
  roll: [[14.6, 0], [42.58, 0], [42.95, -60], [43.25, -105], [43.36, -82], [44.3, -72], [44.95, -6], [45.3, 0]],
  bob: [[14.6, 1], [42.55, 1], [42.62, 0], [44.85, 0], [45.05, 1.3], [48.7, 1.2]],
  shakes: [[42.6, 3.2], [43.3, 3.8], [44.4, 0.8], [46.65, 0.6]],
  fov: [[14.6, 58], [16.2, 63], [19.5, 61], [24, 58], [35, 57], [37.2, 53], [41.5, 51], [48.7, 52]],
  fear: [[14.6, 0.1], [18, 0], [31, 0.1], [35.4, 0.45], [37.2, 0.8], [41.5, 1], [48.7, 1]],
  gaze: [
    { t: 14.6, rel: [0, -6] },
    { t: 15.5, at: [-4, 2.5, -12], dur: 0.9 },
    { t: 17.1, at: [6.5, 5.2, -19], dur: 1.1 },
    { t: 19.3, at: [5.5, 1.3, -6.2], dur: 0.7 },
    { t: 20.4, at: [1.6, 3.5, -7], dur: 0.6 },
    { t: 21.3, at: [1.6, 2.0, -7], dur: 0.5 },
    { t: 22.2, at: [-3.5, 1.45, -2.7], dur: 0.6 },
    { t: 24.5, at: [-3.5, 1.0, -4.5], dur: 0.5 },
    { t: 25.9, at: [-3.5, 0.35, -4.3], dur: 0.5 },
    { t: 27.4, rel: [0, -3] },
    { t: 28.45, at: [-2.1, 0.6, -9.2], dur: 0.35 },
    { t: 29.0, at: [-1.3, 0.05, -7.6], dur: 0.6 },
    { t: 29.9, at: [-0.95, 0.04, -6.75], dur: 0.4 },
    { t: 30.9, at: [8, 4.6, -19], dur: 0.8 },
    { t: 32.5, at: [5.4, 1.1, -6.0], dur: 0.5 },
    { t: 33.5, at: [7, 6.5, -19.5], dur: 0.8 },
    { t: 34.8, at: [5.5, 1.2, -6.2], dur: 0.6 },
    { t: 37.05, at: [0, 11, -15], dur: 0.45 },
    { t: 37.6, at: [-4, 5.5, -10], dur: 0.45 },
    { t: 38.15, at: [6.5, 3.2, -19], dur: 0.5 },
    { t: 39.1, at: [8, 4.6, -19], dur: 0.8 },
    { t: 40.5, at: [3.6, 5.6, -13.6], dur: 0.5 },
    { t: 41.0, at: [2.0, 4.2, -11.4], dur: 0.35 },
    { t: 41.35, rel: [0, -6], dur: 0.35 },
    { t: 42.12, rel: [-35, 48], dur: 0.25, damp: 0.6 },    // a glance up: its trunk rearing right over you
    { t: 42.42, rel: [-25, 40], dur: 0.14 },                  // it is coming down
    { t: 42.64, rel: [-110, 70], dur: 0.3, damp: 0.5 },     // thrown: ceiling, lights, spinning
    { t: 42.95, rel: [-210, -20], dur: 0.28, damp: 0.5 },
    { t: 43.3, rel: [-160, -6], dur: 0.12 },                 // slammed onto the mats, looking back along the floor
    { t: 43.55, at: [-3.0, 2.8, -10.2], dur: 0.6 },          // it lifts its trunk out of the wreck of the ball pit
    { t: 44.4, rel: [0, -8], dur: 0.35 },                    // scramble up
    { t: 46.55, rel: [-165, 24], dur: 0.25, damp: 0.6 },    // a look back: it is right behind you
    { t: 46.95, rel: [0, -5], dur: 0.25 },
    { t: 47.5, at: [-21, 2.0, -15], dur: 0.35 },
    { t: 48.05, rel: [0, -2], dur: 0.3 },
  ],
  entry: { p: [0, 0], yaw: 0 },
  exit: { p: [-21, -15.0], yaw: 90 },
};

const pool: ZoneDef = {
  id: 'pool', t0: 48.7, t1: 81.6, surface: 'tile',
  route: [[0, 0], [0, -0.9], [0.1, -2.2], [0, -3.6], [0, -5.5], [0.3, -9.5], [0.5, -12.0], [0.5, -13.2], [0.5, -14.6], [-0.5, -16.2], [-2.2, -17.2], [-3.8, -17.4], [-5.0, -17.4], [-6.2, -17.4]],
  move: [[48.7, 0], [49.3, 0.9], [50.1, 1.45], [51.7, 1.55], [52.6, 1.9], [53.6, 2.6], [55.0, 3.9], [57, 4.7], [60, 6.6], [63.0, 9.4], [64.8, 12.2], [66.2, 13.2], [67.2, 13.5], [68.8, 14.4], [76.0, 14.45], [77.4, 15.4], [78.6, 16.6], [79.6, 17.8], [80.6, 19.2], [81.6, 20.75], [82.4, 21.6]],
  height: [[48.7, 1.6], [81.6, 1.65]],
  floor: [], // filled below (steps to the QUIET door)
  fov: [[48.7, 52], [51, 56], [54.4, 58], [56.2, 64], [60.5, 60], [66, 58], [68.8, 52], [75.5, 52], [77, 57]],
  fear: [[48.7, 1], [50.4, 0.8], [53, 0.4], [56, 0.05], [66, 0.1], [66.8, 0.6], [69, 0.9], [75.5, 0.9], [77, 0.6], [81, 0.3]],
  bob: [[48.7, 1], [52, 1], [55, 0.8], [61, 0.7], [66, 0.6]],
  gaze: [
    { t: 48.7, rel: [0, -3] },
    { t: 48.9, rel: [180, -2], dur: 0.38, damp: 0.68 },
    { t: 49.95, rel: [0, -4], dur: 0.55 },
    { t: 52.7, rel: [0, -16], dur: 0.4 },
    { t: 54.0, rel: [0, 0], dur: 0.6 },
    { t: 55.6, at: [-10, 3, -24], dur: 1.2 },
    { t: 57.6, at: [8, 6, -24], dur: 1.8 },
    { t: 60.2, at: [1.0, 0.1, -16], dur: 0.7 },
    { t: 61.6, at: [2.0, 2.2, -12.6], dur: 0.6 },
    { t: 63.3, at: [4.5, -2.4, -16.8], dur: 0.7 },
    { t: 65.4, at: [0.6, 0.1, -14.6], dur: 0.5 },
    { t: 66.8, at: [5.5, -2.2, -19], dur: 0.35 },
    { t: 69.0, at: [2.4, 0.0, -15.6], dur: 0.6 },
    { t: 70.45, at: [2.35, 0.25, -15.1], dur: 0.2 },             // the water bulging right in front of you
    { t: 70.66, at: [2.3, 2.05, -15.05], dur: 0.16, damp: 0.55 },  // it stands up out of the water, towering
    { t: 71.98, at: [0.55, 0.0, -13.75], dur: 0.16, damp: 0.6 },  // its hand slaps down right beside your feet
    { t: 72.75, at: [2.2, 1.9, -15.0], dur: 0.7 },                // up at the hair hanging over where its face is
    { t: 75.05, at: [10, 0.1, -26], dur: 0.32 },
    { t: 75.42, at: [2.35, 0.2, -15.1], dur: 0.25 },               // back to where it went under
    { t: 76.6, at: [-0.4, 0.1, -16.2], dur: 0.6 },
    { t: 78.0, at: [2.0, 0.12, -17.4], dur: 0.45 },
    { t: 79.0, at: [14, 4.6, -22], dur: 0.3 },
    { t: 79.9, at: [-5.0, 2.2, -17.4], dur: 0.45 },
    { t: 80.7, rel: [0, -3], dur: 0.4 },
  ],
  entry: { p: [0, 0], yaw: 0 },
  exit: { p: [-5.0, -17.4], yaw: 90, y: 1.2 },
};

const library: ZoneDef = {
  id: 'library', t0: 81.6, t1: 108.6, surface: 'wood',
  route: [[0, 0], [0.8, -1.6], [2.3, -3.4], [2.4, -7], [2.4, -11], [2.4, -13.2], [2.4, -15.5], [2.4, -16.7]],
  move: [[81.6, 0], [83.0, 1.0], [85.5, 3.3], [88, 5.8], [91, 8.6], [93.2, 10.6], [94.0, 10.9], [99.3, 10.9], [100.3, 11.1], [102.2, 11.7], [104, 12.6], [106, 13.8], [107.4, 14.9], [108.6, 16.27], [109.6, 17.2]],
  height: [[81.6, 1.65], [108.6, 1.65]],
  fov: [[81.6, 58], [93, 57], [97.6, 52], [111, 52]],
  fear: [[81.6, 0.15], [84, 0], [87, 0.05], [91, 0.2], [93.2, 0.4], [96, 0.7], [97.8, 1], [111, 0.9]],
  bob: [[81.6, 0.8], [99, 0.8], [100, 0.6]],
  shakes: [[105.0, 1], [107.35, 0.5]],
  gaze: [
    { t: 81.6, rel: [0, -3] },
    { t: 82.4, at: [-4.6, 1.0, -7], dur: 0.9 },
    { t: 84.0, at: [5, 2.6, -6], dur: 0.9 },
    { t: 85.4, at: [3.6, 1.0, -3.4], dur: 0.6 },
    { t: 87.0, at: [0, 0.9, -11], dur: 0.7 },
    { t: 89.4, at: [-3.6, 0.8, -6.6], dur: 0.7 },
    { t: 90.9, at: [-3.8, 1.6, -12.4], dur: 0.6 },
    { t: 92.4, rel: [0, -2], dur: 0.6 },
    { t: 93.6, at: [0, 1.0, -14], dur: 0.6 },
    { t: 94.6, at: [0.3, 0.9, -11.5], dur: 0.5 },
    { t: 95.3, at: [0.6, 0.9, -9.6], dur: 0.45 },
    { t: 96.0, at: [-3.8, 1.6, -12.4], dur: 0.42 },
    { t: 96.8, rel: [95, -2], dur: 0.38 },
    { t: 97.45, at: () => shushHead(97.45), dur: 0.42, damp: 0.65 },
    { t: 98.2, at: (t) => shushHead(t), dur: 0.3 },
  ],
  entry: { p: [0, 0], yaw: 0 },
  exit: { p: [2.4, -15.5], yaw: 0 },
};

/** The Shush's head position (library coords) — held poses, jumps only in dark gaps. */
export function shushHead(t: number): V3 {
  if (t >= CUE.glassPress - 0.06) return [2.4, 2.05, -15.45];   // its palm-head flat against the glass, centred in the doors
  // the leap: one more dark blink and it is right in front of your face, reaching (you keep backing away from it)
  if (t >= CUE.shushLeap + 0.04 && t < CUE.frenchDoors) return [2.4, 2.28, -11.6];
  const z = t < CUE.shushFlick1 + 0.03 ? -2.4 : t < CUE.shushFlick2 + 0.04 ? -4.6 : t < CUE.frenchDoors ? -7.8 : -11.6;
  return [2.25, 2.05, z];
}
/** Library → greenhouse coordinates (through the French doors). */
export function libToGreen(p: V3): V3 {
  return [p[0] - 2.4, p[1], p[2] + 15.5];
}

const greenhouse: ZoneDef = {
  id: 'greenhouse', t0: 108.6, t1: 143.6, surface: 'brick',
  // you crawl right in under the potting bench (between its legs), and out past its far end before standing
  route: [[0, 0], [0, -1.0], [-1.5, -2.5], [-4.4, -4.5], [-4.6, -8], [-4.6, -10.6], [-6.35, -12.8], [-5.3, -14.6], [-6.0, -16.2], [-7.0, -17], [-8.2, -17]],
  move: [[108.6, 0], [109.3, 0.9], [110.2, 1.55], [111.3, 1.75], [112.6, 1.85], [114.2, 2.2], [116.8, 3.6], [119.4, 5.9], [121.8, 8.1], [124, 10.1], [125.8, 11.9], [128.2, 11.9], [129.0, 12.1], [129.8, 12.45], [131.2, 13.3], [132.6, 14.9], [136.8, 14.9], [138.2, 16.2], [140.0, 17.64], [141.2, 18.6], [142.4, 19.7], [143.6, 20.67], [144.4, 21.6]],
  height: [[108.6, 1.65], [131.0, 1.65], [132.6, 0.55], [140.2, 0.55], [141.4, 1.65]],
  fov: [[108.6, 52], [112, 54], [114.5, 58], [126, 57], [127.6, 52], [136, 52], [139, 55]],
  fear: [[108.6, 0.9], [113, 0.5], [116, 0.15], [123, 0.25], [126.2, 0.8], [128, 1], [139, 0.8], [143, 0.6]],
  gaze: [
    { t: 108.6, at: (t) => libToGreen(shushHead(Math.min(t, 110.9))) },
    { t: 111.6, rel: [0, 4], dur: 0.6 },
    { t: 112.0, rel: [0, 4], dur: 0.6 },
    { t: 114.3, at: [-2, 7.5, -8], dur: 1.4 },
    { t: 116.6, rel: [0, -8], dur: 0.8 },
    { t: 118.0, at: [-6.2, 1.0, -7.0], dur: 0.6 },
    { t: 120.2, at: [-6.0, 1.3, -9.4], dur: 0.6 },
    { t: 122.0, rel: [0, -4], dur: 0.6 },
    { t: 123.0, at: [-1.2, 6.5, -14], dur: 0.9 },
    { t: 124.3, at: [-0.5, 8.0, -10.2], dur: 0.6 },
    { t: 125.0, at: [-2.6, 0.1, -10.2], dur: 0.5 },
    { t: 125.9, at: [-0.5, 7.8, -10.2], dur: 0.45 },
    { t: 127.0, at: (t) => etioleDisc(t), dur: 0.35 },
    { t: 132.2, at: (t) => etioleDisc(t), dur: 0.5 },
    { t: 136.1, at: [5.5, 1.8, -14], dur: 0.35 },
    { t: 138.0, at: [-6.4, 0.6, -16.0], dur: 0.6 },
    { t: 140.6, at: [-7.0, 1.3, -17], dur: 0.6 },
    { t: 142.4, rel: [0, -2], dur: 0.4 },
  ],
  entry: { p: [0, 0], yaw: 0 },
  exit: { p: [-7.0, -17], yaw: 90 },
};

/** The Etiole's disc centre (greenhouse coords). */
export function etioleDisc(t: number): V3 {
  const rest: V3 = [-0.5, 8.0, -10.2];
  const lunge: V3 = [-3.1, 3.0, -9.6], search: V3 = [-3.4, 3.4, -10.6], bench: V3 = [-5.2, 1.55, -11.6], lamp: V3 = [5.2, 2.1, -14];
  const k1 = sstep(CUE.etioleWake, CUE.etioleLunge + 0.5, t);
  let p = lerpV(rest, lunge, k1 * k1);
  p = lerpV(p, search, sstep(CUE.torchOff, CUE.torchOff + 1.8, t));
  p = lerpV(p, bench, sstep(131.5, 134.5, t));
  // under the bench: it drops down past the edge, right in front of your face (in the dark it cannot find you)
  p = lerpV(p, [-5.3, 0.62, -12.22], sstep(CUE.etioleFace - 0.2, CUE.etioleFace, t) * (1 - sstep(CUE.growLights - 0.6, CUE.growLights, t)));
  p = lerpV(p, lamp, sstep(CUE.growLights + 0.15, CUE.growLights + 0.9, t));
  return p;
}
const lerpV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

const snow: ZoneDef = {
  id: 'snow', t0: 143.6, t1: 160.0, surface: 'snow',
  route: [[0, 0], [0, -1.2], [-0.2, -3.5], [-0.5, -6.2], [-0.6, -6.6], [-0.6, -6.8]],
  move: [[143.6, 0], [144.6, 0.7], [145.8, 1.0], [148.0, 1.4], [150.0, 3.6], [151.8, 5.6], [152.6, 6.2], [160, 6.2]],
  height: [[143.6, 1.65], [160, 1.65]],
  drop: (t) => (t < CUE.fall ? 0 : -0.5 * 9.81 * Math.pow(t - CUE.fall, 2) * sstep(CUE.fall, CUE.fall + 0.25, t)),
  roll: [[143.6, 0], [155.4, 0], [156.6, -25], [158.2, 40], [160, 70]],
  fov: [[143.6, 55], [144.6, 60], [148, 58], [152.4, 55], [155.4, 50], [157, 62]],
  fear: [[143.6, 0.6], [146, 0.1], [150, 0.15], [152.4, 0.6], [155, 1]],
  bob: [[143.6, 1], [148, 0.9], [152, 0.7]],
  shakes: [[CUE.cracks, 0.6], [CUE.fall, 1]],
  gaze: [
    { t: 143.6, rel: [0, -2] },
    { t: 144.5, at: [0, 14, -16], dur: 1.6 },
    { t: 146.7, rel: [0, -14], dur: 1.0 },
    { t: 148.0, at: [-0.3, 0, -3.5], dur: 0.6 },
    { t: 150.0, rel: [0, -24], dur: 0.8 },
    { t: 152.3, at: [-0.6, 0, -7.3], dur: 0.5 },
    { t: 153.7, abs: [4, -78], dur: 0.6 },
    { t: 155.5, abs: [20, -88], dur: 0.4 },
    { t: 157.0, abs: [-40, -60], dur: 1.2 },
    { t: 158.6, abs: [-120, -30], dur: 1.0 },
  ],
  entry: { p: [0, 0], yaw: 0 },
};

const dark: ZoneDef = {
  id: 'dark', t0: 160.0, t1: 175.6, surface: 'carpet',
  route: [[0, 0], [0, -1], [0, -4], [0, -8.4], [0, -9.6], [0, -10.6]],
  move: [[160, 0], [163.4, 0], [164.4, 0.25], [166, 0.6], [167, 1.1], [169, 3.0], [171, 5.0], [172.4, 6.4], [173.6, 7.3], [174.6, 7.9], [175.6, 9.6], [176.4, 10.4]],
  height: [[160, 0.12], [162.1, 0.12], [162.9, 0.95], [163.4, 1.68], [163.8, 1.63], [175.6, 1.65]],
  roll: [[160, -60], [162.0, -60], [163.0, -4], [163.6, 0]],
  fear: [[160, 0.8], [163, 0.6], [166, 0.3], [171, 0.15]],
  shakes: [[160.0, 1.2]],
  gaze: [
    { t: 160, abs: [10, 4] },
    { t: 162.1, abs: [0, -8], dur: 0.6 },
    { t: 163.2, at: [0.2, 0.7, -8], dur: 0.8 },
    { t: 166.0, at: (t) => starLight(t), dur: 0.5 },
    { t: 167.3, at: [0.05, 0.09, -6.1], dur: 0.5 },   // it lights the same crayon drawing, lying on the path
    { t: 168.4, at: (t) => starLight(t), dur: 0.6 },
    { t: 174.3, at: [0, 1.5, -9.6], dur: 0.5 },
    { t: 175.0, rel: [0, -2], dur: 0.4 },
  ],
  entry: { p: [0, 0], yaw: 0 },
  exit: { p: [0, -9.6], yaw: 0 },
};

/** The star nightlight carried by the Host's hand (dark coords). */
export function starLight(t: number): V3 {
  const z = lerp(-5, -9.0, sstep(165.6, 171.5, t));
  const bob = 0.03 * Math.sin(t * 2.1);
  const y = lerp(0.7, 0.18, sstep(172.0, 173.6, t)) + bob;
  return [lerp(0.2, 0.45, sstep(171.5, 173.6, t)), y, z];
}

const home: ZoneDef = {
  id: 'home', t0: 175.6, t1: FILM_END + 1, surface: 'house',
  route: [[0, 0], [-0.35, -1.0], [-0.35, -3.0], [-0.2, -5.0], [0.05, -6.4], [0.2, -5.6], [0.55, -4.9], [0.6, -3.2], [0.6, -1.5], [0.2, -0.9], [-1.2, -0.8], [-2.5, -1.2], [-3.05, -1.5]],
  move: [[175.6, 0], [176.4, 0.5], [178.5, 1.3], [181, 2.0], [183.5, 3.4], [186, 5.1], [187.6, 5.9], [189.2, 6.45], [190, 6.5], [191.7, 6.5], [192.7, 7.05], [195.4, 7.1], [196.2, 7.4], [197, 8.0], [199, 10.0], [200.2, 11.3], [201.4, 12.3], [202.8, 13.6], [203.6, 14.4], [204.3, 15.0], [205.4, 15.85], [208.6, 15.85], [209.4, 15.42], [FILM_END + 1, 15.42]],
  height: [[175.6, 1.65], [203.9, 1.65], [204.5, 0.95], [205.4, 0.72], [208.6, 0.72], [209.4, 0.64], [FILM_END + 1, 0.64]],
  floor: [],
  roll: [[175.6, 0], [208.6, 0], [209.3, -14], [FILM_END + 1, -14]],   // the same tilt as frame 0
  fov: [[175.6, 58], [191, 56], [191.8, 52], [195, 56], [204, 58]],
  fear: [[175.6, 0.2], [178, 0], [186.4, 0.2], [191, 0.7], [194, 0.9], [196, 0.4], [204, 0]],
  bob: [[175.6, 0.8], [195, 0.8], [196, 1.2], [203, 1.2]],
  gaze: [
    { t: 175.6, rel: [0, -3] },
    { t: 177.2, at: [0.6, 1.8, -3.5], dur: 1.0 },
    { t: 179.4, rel: [0, -2], dur: 0.8 },
    { t: 181.0, at: [-0.8, 0.95, -1.4], dur: 0.6 },
    { t: 183.4, at: [-0.1, 1.4, -8.6], dur: 0.6 },
    { t: 186.0, at: [1.0, 1.5, -8.7], dur: 0.7 },
    { t: 189.2, at: [1.15, 0.0, -7.2], dur: 0.7 },   // the water reaches your feet
    { t: 190.5, at: [1.0, 1.8, -8.5], dur: 0.6 },
    { t: 191.8, at: [1.0, 1.9, -8.4], dur: 0.6 },
    { t: 192.9, at: [1.0, 2.15, -7.5], dur: 0.55 },   // it has turned round: where its face should be, a hollow
    { t: 193.95, at: [0.2, 3.2, -4.0], dur: 0.5 },
    { t: 195.5, at: [0.6, 2.6, -1.0], dur: 0.6 },
    { t: 199.6, at: [-1.4, 3.6, -0.6], dur: 0.6 },
    { t: 200.8, at: [-3.2, 3.2, -2.4], dur: 0.6 },
    { t: 201.4, at: [-2.4, 5.2, -1.2], dur: 0.9 },
    { t: 203.0, at: [-3.0, 3.0, -1.6], dur: 0.6 },
    { t: 204.4, abs: [60, 78], dur: 1.0 },
    { t: 206.0, abs: [40, 68], dur: 0.9 },
    { t: 208.7, at: [-1.35, 2.8, -1.42], dur: 0.9 },   // torch lower-right, beam across the boards: frame 0's composition
  ],
  entry: { p: [0, 0], yaw: 0 },
};

// steps up to the QUIET door (5 × 0.24 m) and the home stairs (13 × 0.2 m), as floor keys along the route
{
  const pe = new ZoneEye(pool); const s0 = pe.route.sAtPoint(10), s1 = pe.route.sAtPoint(11.1);
  const f: K[] = [[0, 0], [s0, 0]];
  for (let i = 1; i <= 5; i++) { const s = s0 + ((s1 - s0) * i) / 5; f.push([s - 0.08, (i - 1) * 0.24], [s, i * 0.24]); }
  pool.floor = f;
  const he = new ZoneEye(home); const a = he.route.sAtPoint(6), b = he.route.sAtPoint(8);
  const g: K[] = [[0, 0], [a, 0]];
  for (let i = 1; i <= 13; i++) { const s = a + ((b - a) * i) / 13; g.push([s - 0.1, (i - 1) * 0.2], [s, i * 0.2]); }
  g.push([999, 2.6]);
  home.floor = g;
}

export const ZONES: ZoneDef[] = [margin, playroom, pool, library, greenhouse, snow, dark, home];
export const EYES: ZoneEye[] = ZONES.map((z) => new ZoneEye(z));
const INDEX = new Map(ZONES.map((z, i) => [z.id, i]));
export const zoneIndex = (id: ZoneId) => INDEX.get(id)!;
const linked = (i: number) => i >= 0 && i < ZONES.length - 1 && !!ZONES[i]!.exit && !!ZONES[i + 1]!.entry;

/**
 * Time the threshold seam switches its base scene for the door out of zone i: when the camera is 12 cm short
 * of the door plane (the doorway then fills the whole view, so neither side's wall can pop).
 */
const SWITCH = ZONES.map((z, i) => {
  if (i >= ZONES.length - 1) return z.t1;
  const e = EYES[i]!, target = e.move.at(z.t1) - 0.12;
  let lo = z.t1 - 3, hi = z.t1;
  for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (e.move.at(m) < target) lo = m; else hi = m; }
  return hi;
});
export const seamSwitch = (i: number) => SWITCH[i]!;

/** Index of the zone whose own path drives the camera at t. */
export function authority(t: number): number {
  for (let i = ZONES.length - 1; i >= 0; i--) if (t >= ZONES[i]!.t0) return i;
  return 0;
}

type Mapper = { pt: (p: V3) => V3; yaw: (y: number) => number };
const ID: Mapper = { pt: (p) => p, yaw: (y) => y };
/** Mapper from zone a's coordinates to zone b's (adjacent, door-linked), or identity. */
function mapper(a: number, b: number): Mapper {
  if (a === b) return ID;
  if (b === a + 1 && linked(a)) return mapThrough(ZONES[a]!.exit as Door, ZONES[b]!.entry as Door);
  if (b === a - 1 && linked(b)) return mapThrough(ZONES[a]!.entry as Door, ZONES[b]!.exit as Door);
  return ID;
}
const mapPose = (p: EyePose, m: Mapper): EyePose => ({ ...p, pos: m.pt(p.pos), yaw: m.yaw(p.yaw), heading: m.yaw(p.heading) });

const BLEND = 0.3;
/** Camera pose at film time t, expressed in zone `zi`'s coordinates (continuous across door crossings). */
export function eyeIn(zi: number, t: number): EyePose {
  const a = authority(t);
  let p = mapPose(EYES[a]!.pose(t), mapper(a, zi));
  const t0 = ZONES[a]!.t0;
  if (a > 0 && linked(a - 1) && t - t0 < BLEND) {
    const q = mapPose(EYES[a - 1]!.pose(t), mapper(a - 1, zi));
    const k = sstep(0, BLEND, t - t0) * 0.5 + 0.5;
    p = blendPose(q, p, k);
  }
  if (a < ZONES.length - 1 && linked(a) && ZONES[a + 1]!.t0 - t < BLEND) {
    const q = mapPose(EYES[a + 1]!.pose(t), mapper(a + 1, zi));
    const k = 0.5 - 0.5 * sstep(0, BLEND, ZONES[a + 1]!.t0 - t);
    p = blendPose(p, q, k);
  }
  return p;
}
function blendPose(a: EyePose, b: EyePose, k: number): EyePose {
  const yaw = near(a.yaw, b.yaw);
  return {
    ...b,
    pos: [lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k)],
    yaw: lerp(a.yaw, yaw, k), pitch: lerp(a.pitch, b.pitch, k), roll: lerp(a.roll, b.roll, k), fov: lerp(a.fov, b.fov, k),
  };
}

/** Torch (hand) pose in zone zi's coordinates; null while the torch is an object on the floor (see torchObject). */
export function torchIn(zi: number, t: number): TorchPose {
  const a = authority(t);
  const m = mapper(a, zi);
  const tp = EYES[a]!.torch(t);
  // the hand can't go through the floor: when you lie face-down the torch rests on the floor beside your face
  const floor = EYES[a]!.floorAt(t);
  const p: V3 = [tp.pos[0], Math.max(tp.pos[1], floor + 0.06), tp.pos[2]];
  return { pos: m.pt(p), yaw: m.yaw(tp.yaw), pitch: tp.pitch };
}

// ---------------------------------------------------------------- torch state
const ON: K[] = [[0, 1], [CUE.torchOff, 0], [CUE.torchOnSnow, 1], [CUE.torchDead, 0], [CUE.torchImpact, 1]];
const BATTERY: K[] = [[0, 1], [48, 0.95], [82, 0.8], [100, 0.66], [114, 0.6], [144, 0.42], [159.9, 0.3], [160.1, 0.24], [165.5, 0.1], [168.4, 0.04], [209.7, 0.06], [209.8, 0.75]];
type Flicker = { t: number; d: number; k: 'stutter' | 'gap' | 'sputter' };
export const FLICKERS: Flicker[] = [
  { t: 0.62, d: 0.1, k: 'stutter' },
  { t: 9.88, d: 0.14, k: 'stutter' },
  { t: 37.5, d: 0.16, k: 'stutter' },
  { t: 39.2, d: 0.12, k: 'stutter' },
  { t: 66.75, d: 0.12, k: 'stutter' },
  { t: 71.2, d: 0.08, k: 'stutter' },
  { t: CUE.shushFlick1, d: 0.05, k: 'gap' },
  { t: 101.4, d: 0.07, k: 'stutter' },
  { t: CUE.shushFlick2, d: 0.067, k: 'gap' },
  { t: CUE.shushLeap, d: 0.09, k: 'gap' },
  { t: CUE.frenchDoors - 0.03, d: 0.05, k: 'gap' },
  { t: CUE.glassPress - 0.12, d: 0.08, k: 'gap' },
  { t: CUE.shushGone, d: 0.1, k: 'gap' },
  { t: 127.2, d: 0.08, k: 'stutter' },
  { t: 152.55, d: 0.22, k: 'stutter' },
  { t: 160.3, d: 1.6, k: 'sputter' },
  { t: CUE.torchDie, d: 2.4, k: 'sputter' },
];
export const JOLTS = [CUE.jolt1, CUE.torchImpact];

/** 0..1+ torch output at t (on/off, battery, flicker, jolt surge). */
export function torchLevel(t: number): number {
  const on = stepped(ON, t, 1);
  if (!on) return 0;
  const bat = eased(BATTERY, t);
  let f = 1;
  const fi = frameIdx(t);
  for (const fl of FLICKERS) {
    if (t < fl.t || t >= fl.t + fl.d) continue;
    const r = hash(fi, 71);
    if (fl.k === 'gap') f = 0;
    else if (fl.k === 'stutter') f = Math.min(f, r < 0.35 ? 0.04 : 0.25 + 0.5 * r);
    else f = Math.min(f, r < 0.45 ? 0.02 : r < 0.7 ? 0.3 : 0.75 + 0.25 * r);
  }
  let surge = 0;
  for (const j of JOLTS) surge = Math.max(surge, pulse(t, j + 0.06, 0.25) * (t >= j + 0.06 ? 1 : 0));
  const pre = JOLTS.some((j) => t >= j && t < j + 0.06) ? 0.1 : 1;
  return bat * f * pre * (1 + 0.45 * surge);
}
/** Colour temperature (K) of the filament: warms as the battery dies. */
export const torchKelvin = (t: number) => 1900 + 1250 * Math.pow(clamp(eased(BATTERY, t)), 0.55);

/** The torch as a visible object (rolling at frame 0 and at the end). Returns its world transform in zone coords. */
export function torchObject(zone: ZoneId, t: number): { pos: V3; yaw: number; roll: number; held: number } | null {
  if (zone === 'margin' && t < 2.6) {
    const u = clamp(t / 1.65), e = 1 - Math.pow(1 - u, 2.2);
    const yaw = lerp(-8, 6, e) * DEG + 2.5 * DEG * Math.sin(t * 9) * (1 - u);   // the dropped torch's beam lands on the thing in the doorway
    const pos: V3 = [lerp(0.55, 0.12, e), 0.026, lerp(-0.5, -0.66, e)];
    return { pos, yaw, roll: lerp(0, 5.2, e), held: sstep(CUE.pickUp, CUE.pickUp + 0.35, t) };
  }
  if (zone === 'home' && t >= CUE.torchSlip) {
    const u = clamp((t - CUE.torchImpact) / 3.6), e = 1 - Math.pow(1 - u, 2.4);
    const fallK = clamp((t - CUE.torchSlip) / (CUE.torchImpact - CUE.torchSlip));
    const yaw = lerp(70, -10, e) * DEG;
    const y = t < CUE.torchImpact ? 2.6 + 0.5 * (1 - fallK * fallK) + 0.026 : 2.626;
    const pos: V3 = [lerp(-2.2, -1.2, e), y, lerp(-1.3, -1.0, e)];
    return { pos, yaw, roll: lerp(0, 4.6, e), held: 0 };
  }
  return null;
}

// ---------------------------------------------------------------- doors (0 = shut, 1 = open), shared by both sides of each seam
/** Rainbow door: open at frame 0 (the quilt goes through), clicks shut, opens again by itself. */
export const rainbowDoor = (t: number) => Math.max(1 - sstep(CUE.hemDrag[1] - 0.05, CUE.doorShut, t), Math.pow(sstep(CUE.rainbowOpen, CUE.rainbowOpen + 0.9, t), 1.6));
/** Fire exit: shoved open as we hit it, slammed shut on the Playmate. */
export const fireDoor = (t: number) => sstep(CUE.doorHit - 0.05, CUE.doorHit + 0.08, t) * (1 - sstep(CUE.doorSlam - 0.25, CUE.doorSlam, t));
export const quietDoor = (t: number) => sstep(CUE.quietDoor, CUE.quietDoor + 0.8, t);
export const frenchDoors = (t: number) => sstep(CUE.frenchDoors + 0.2, CUE.frenchDoors + 0.9, t) * (1 - sstep(CUE.glassPress - 0.5, CUE.glassPress - 0.1, t));
export const gardenDoor = (t: number) => sstep(CUE.gardenDoor, CUE.gardenDoor + 0.9, t);
export const redDoor = (t: number) => sstep(CUE.doorOpen, CUE.doorOpen + 0.9, t);
/** Portal windows (doorway open and visible) per seam, by the outgoing zone. */
export const PORTALS: Partial<Record<ZoneId, [number, number]>> = {
  margin: [CUE.rainbowOpen, 15.2],
  playroom: [CUE.doorHit - 0.04, CUE.doorSlam + 0.02],
  pool: [CUE.quietDoor, 82.0],
  library: [CUE.frenchDoors + 0.2, CUE.glassPress],
  greenhouse: [CUE.gardenDoor, 144.2],
  dark: [CUE.doorOpen, 176.0],
};

// ---------------------------------------------------------------- exposure (eye adaptation targets, EV)
const SCENE_EV: K[] = [
  [0, -5.6], [14.0, -5.6], [14.6, 0.2], [36.9, 0.2], [38.5, -6.6], [48.6, -6.6], [49.0, -2.8], [54.6, -2.6], [55.6, 0.9], [81.2, 0.9],
  [81.8, -4.0], [93.4, -4.0], [96.0, -6.4], [108.6, -6.2], [109.5, -5.4], [129.0, -5.4], [129.2, -6.6], [135.9, -6.6], [136.2, -4.6], [142.4, -4.6],
  [143.4, -5.0], [155.4, -5.0], [158, -5.4], [159.6, -9], [163.0, -8.5], [174.4, -8.5], [175.6, -2.4], [199.6, -2.4], [200.6, -3.4], [216, -3.6],
];
/** Adapted exposure (EV the eye is set for) — simulated deterministically over the last 6 s (fast to bright, slow to dark). */
export function adaptedEV(t: number): number {
  const dt = 1 / 30; let a = eased(SCENE_EV, t - 6);
  for (let x = t - 6 + dt; x <= t + 1e-6; x += dt) {
    const target = eased(SCENE_EV, x);
    const tau = target > a ? 0.45 : 1.3;
    a += (target - a) * (1 - Math.exp(-dt / tau));
  }
  return a;
}
export const sceneEV = (t: number) => eased(SCENE_EV, t);

// ---------------------------------------------------------------- retime (film time <-> story time)
// Every key, cue and path in this file is in STORY time. The film plays story time through a piecewise map that
// tightens the calm walks (x1.25-1.5) and skips one dead beat in the corridor (the camera state matches either side).
const RETIME: [number, number, number][] = [   // [storyStart, storyEnd, speed] - speed 0 = skip
  [0, 2.6, 1], [2.6, 9.85, 1.5], [9.85, 11.75, 0], [11.75, 16.6, 1], [16.6, 28.4, 1.4], [28.4, 55.6, 1], [55.6, 63.3, 1.35],
  [63.3, 78.0, 1], [78.0, 80.6, 1.3], [80.6, 83.0, 1], [83.0, 92.0, 1.25], [92.0, 112.6, 1], [112.6, 124.0, 1.5], [124.0, 145.0, 1],
  [145.0, 152.4, 1.3], [152.4, 163.5, 1], [163.5, 171.0, 1.25], [171.0, 176.3, 1], [176.3, 186.0, 1.45], [186.0, 196.2, 1],
  [196.2, 203.4, 1.3], [203.4, 212.0, 1], [212.0, 400, 1.3],
];
const RT = (() => { let tf = 0; return RETIME.map(([a, b, v]) => { const f0 = tf; tf += v > 0 ? (b - a) / v : 0; return { a, b, v, f0, f1: tf }; }); })();
/** Story time at a film time. */
export function storyAt(tf: number): number {
  for (const r of RT) { if (r.v === 0) continue; if (tf < r.f1 || r === RT[RT.length - 1]) return r.a + (Math.max(tf, r.f0) - r.f0) * r.v; }
  return tf;
}
/** Film time at a story time (a skipped story moment maps to the cut point). */
export function filmAt(ts: number): number {
  for (const r of RT) if (ts <= r.b) return r.v === 0 ? r.f0 : r.f0 + (Math.max(ts, r.a) - r.a) / r.v;
  return RT[RT.length - 1]!.f1;
}
