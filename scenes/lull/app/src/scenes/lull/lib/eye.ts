// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL first-person eye: pure evaluation of the head pose, gait, gaze and the hand-held torch pose from a
// zone's authored path. No three.js, no DOM: scenes, transitions and the sound script all call this.
import { DEG, type K, Pchip, Route, TAU, clamp, eased, fbm, lagged, lerp, near, springStep } from './math';

export type V3 = [number, number, number];
export interface Door { p: [number, number]; yaw: number; y?: number }
export type GazeKey = {
  t: number;
  /** look at a world point (zone coords), or a moving point */
  at?: V3 | ((t: number) => V3);
  /** yaw/pitch (deg) relative to the walking heading */
  rel?: [number, number];
  /** absolute yaw/pitch (deg), yaw 0 = looking down -z, +yaw turns left */
  abs?: [number, number];
  /** saccade settle time (s); default from the angle */
  dur?: number;
  /** spring damping (0.5 = big overshoot, 1 = none); default 0.72 */
  damp?: number;
};
export interface ZoneDef {
  id: string;
  /** authoritative window [t0, t1): door crossings into and out of this zone */
  t0: number; t1: number;
  route: [number, number][];
  /** [t, s] distance along the route (monotone), or use moveP */
  move?: K[];
  /** [t, route point index (fractional)] — resolved to distances at compile time */
  moveP?: K[];
  /** [t, eye height above the floor] eased */
  height: K[];
  /** [s, floor y] eased along the route (stairs, steps); default 0 */
  floor?: K[];
  /** [t, roll deg] eased */
  roll?: K[];
  /** [t, vertical fov deg] eased; default 58 */
  fov?: K[];
  /** [t, fear 0..1] eased: tremor, breath rate, tunnel */
  fear?: K[];
  /** [t, gait bob multiplier] eased; default 1 */
  bob?: K[];
  gaze: GazeKey[];
  entry?: Door; exit?: Door;
  /** extra head shakes (jolts, impacts): [t, strength] */
  shakes?: K[];
  /** free vertical offset (falls) added to eye y: eased keys [t, dy] or a function of t */
  drop?: K[] | ((t: number) => number);
  /** footstep surface name for the sound script */
  surface?: string;
}

export interface EyePose { pos: V3; yaw: number; pitch: number; roll: number; fov: number; speed: number; phase: number; fear: number; heading: number }
export interface TorchPose { pos: V3; yaw: number; pitch: number }

const STEP_LEN = (v: number) => clamp(0.35 + 0.28 * v, 0.4, 1.6);

/** Per-zone compiled data: route, distance profile, gait phase table, heel strikes. */
export class ZoneEye {
  readonly route: Route; readonly move: Pchip;
  private phaseT0: number; private phaseDt = 1 / 480; private phase: Float64Array;
  readonly strikes: { t: number; foot: 0 | 1; speed: number }[] = [];
  constructor(readonly z: ZoneDef) {
    this.route = new Route(z.route);
    const mk = z.move ?? (z.moveP ?? [[z.t0, 0]]).map(([t, i]) => [t, this.route.sAtPoint(i)] as K);
    this.move = new Pchip(mk);
    // gait phase = ∫ v / stepLen(v) dt, tabulated over the zone's keyed span (+ margins)
    const a = Math.min(this.move.start, z.t0) - 3, b = Math.max(this.move.end, z.t1) + 3;
    this.phaseT0 = a;
    const n = Math.ceil((b - a) / this.phaseDt) + 1;
    this.phase = new Float64Array(n);
    let prevV = Math.abs(this.move.d(a));
    for (let i = 1; i < n; i++) {
      const t = a + i * this.phaseDt, v = Math.abs(this.move.d(t));
      const vm = 0.5 * (v + prevV);
      this.phase[i] = this.phase[i - 1]! + (vm > 0.05 ? vm / STEP_LEN(vm) : 0) * this.phaseDt;
      prevV = v;
      if (Math.floor(this.phase[i]!) > Math.floor(this.phase[i - 1]!) && t >= z.t0 - 1.5 && t < z.t1 + 1.5)
        this.strikes.push({ t, foot: (Math.floor(this.phase[i]!) & 1) as 0 | 1, speed: v });
    }
  }
  phaseAt(t: number) {
    const x = (t - this.phaseT0) / this.phaseDt, i = Math.floor(x);
    if (i < 0) return 0;
    if (i >= this.phase.length - 1) return this.phase[this.phase.length - 1]!;
    return lerp(this.phase[i]!, this.phase[i + 1]!, x - i);
  }
  /** body (no gaze, no bob) */
  base(t: number) {
    const s = this.move.at(t), v = this.move.d(t);
    const [x, z] = this.route.at(s);
    const fy = this.z.floor ? eased(this.z.floor, s) : 0;
    return { s, v, x, z, fy, heading: this.route.heading(s) };
  }
  gaze(t: number, pos: V3, heading: number): [number, number] {
    const ks = this.z.gaze;
    const tgt = (g: GazeKey): [number, number] => {
      if (g.at) {
        const p = typeof g.at === 'function' ? g.at(t) : g.at;
        const dx = p[0] - pos[0], dy = p[1] - pos[1], dz = p[2] - pos[2];
        return [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))];
      }
      if (g.rel) return [heading + g.rel[0] * DEG, g.rel[1] * DEG];
      if (g.abs) return [g.abs[0] * DEG, g.abs[1] * DEG];
      return [heading, 0];
    };
    let cur = tgt(ks[0]!);
    for (let i = 1; i < ks.length; i++) {
      const k = ks[i]!;
      if (k.t > t) break;
      const g = tgt(k); g[0] = near(cur[0], g[0]);
      const ang = Math.hypot(g[0] - cur[0], g[1] - cur[1]) / DEG;
      const dur = k.dur ?? 0.28 + 0.0045 * ang;
      const u = springStep(t - k.t, 0.9 / dur, k.damp ?? 0.72);
      cur = [lerp(cur[0], g[0], u), lerp(cur[1], g[1], u)];
    }
    return cur;
  }
  /** Floor height under the eye (plus any fall drop), for keeping the hand-held torch above the floor. */
  floorAt(t: number): number {
    const z = this.z, drop = typeof z.drop === 'function' ? z.drop(t) : z.drop ? eased(z.drop, t) : 0;
    return this.base(t).fy + drop;
  }
  /** Full head pose in this zone's coordinates. */
  pose(t: number): EyePose {
    const z = this.z, b = this.base(t), speed = Math.abs(b.v);
    const ph = this.phaseAt(t), fear = z.fear ? eased(z.fear, t) : 0;
    const bobK = z.bob ? eased(z.bob, t) : 1, mv = clamp(speed / 0.4);
    const run = clamp((speed - 1.8) / 2.0);
    const amp = (0.010 + 0.016 * Math.min(speed, 1.6) + 0.02 * run) * bobK * mv;
    const c = Math.cos(TAU * ph), sn = Math.sin(Math.PI * ph);
    const h = eased(z.height, t);
    const drop = typeof z.drop === 'function' ? z.drop(t) : z.drop ? eased(z.drop, t) : 0;
    // head lowest just after each heel strike; small extra impact dip when running
    const frac = ph - Math.floor(ph);
    const impact = run * 0.014 * Math.exp(-frac * 9) * bobK * mv;
    const y = b.fy + h - amp * (0.5 + 0.5 * c) - impact + drop;
    const lat = (0.012 + 0.012 * run) * sn * bobK * mv;
    const rx = Math.cos(b.heading), rz = -Math.sin(b.heading); // body right vector
    const pos: V3 = [b.x + rx * lat, y, b.z + rz * lat];
    let [yaw, pitch] = this.gaze(t, pos, b.heading);
    // breath, handheld drift, fear tremor, gait nod
    const br = 0.27 + 0.25 * fear;
    pitch += (0.22 + 0.3 * fear) * DEG * Math.sin(TAU * br * t + 0.7);
    yaw += (0.45 * fbm(t * 0.35, 11) + 0.18 * fbm(t * 1.3, 12)) * DEG;
    pitch += (0.35 * fbm(t * 0.4, 13) + 0.15 * fbm(t * 1.5, 14)) * DEG;
    yaw += fear * 0.22 * DEG * fbm(t * 7.0, 15, 2);
    pitch += fear * 0.22 * DEG * fbm(t * 7.3, 16, 2);
    pitch -= (0.5 + 1.6 * run) * DEG * (0.5 + 0.5 * c) * bobK * mv;
    let roll = (z.roll ? eased(z.roll, t) : 0) * DEG + (0.5 + 1.2 * run) * DEG * sn * bobK * mv + 0.35 * DEG * fbm(t * 0.3, 17);
    if (z.shakes) for (const [ts, k] of z.shakes) {
      const d = t - ts; if (d < 0 || d > 0.6) continue;
      const e = Math.exp(-d * 9) * k;
      yaw += e * 1.6 * DEG * Math.sin(d * 70); pitch += e * 1.2 * DEG * Math.sin(d * 83 + 1); roll += e * 1.0 * DEG * Math.sin(d * 61 + 2);
      pos[1] -= e * 0.02 * Math.abs(Math.sin(d * 50));
    }
    const fov = (z.fov ? eased(z.fov, t) : 58) - 4 * fear;
    return { pos, yaw, pitch, roll, fov, speed, phase: ph, fear, heading: b.heading };
  }
  /** Torch (hand) position and aim in this zone's coordinates: held low-right, aim lags the gaze. */
  torch(t: number, aimDown = 4): TorchPose {
    const p = this.pose(t);
    const gy = (x: number) => near(p.yaw, this.pose(x).yaw);
    const gp = (x: number) => this.pose(x).pitch;
    const w = TAU * 2.1, zeta = 0.55;
    let yaw = lagged(gy, t, w, zeta, 0.7, 20), pitch = lagged(gp, t, w, zeta, 0.7, 20) - aimDown * DEG;
    const run = clamp((p.speed - 1.8) / 2.0), sp = clamp(p.speed / 0.4);
    yaw += (1.4 + 3.5 * run) * DEG * Math.sin(Math.PI * p.phase + 0.9) * sp;
    pitch += (0.8 + 3.0 * run) * DEG * Math.cos(TAU * p.phase + 0.5) * sp;
    if (this.z.shakes) for (const [ts, k] of this.z.shakes) {
      const d = t - ts; if (d < 0 || d > 0.8) continue;
      const e = Math.exp(-d * 7) * k; yaw += e * 4 * DEG * Math.sin(d * 55); pitch += e * 3 * DEG * Math.sin(d * 47 + 1);
    }
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const right: V3 = [cy, 0, -sy], fwd: V3 = [-sy, 0, -cy];
    const pos: V3 = [
      p.pos[0] + right[0] * 0.22 + fwd[0] * 0.18,
      p.pos[1] - 0.32 - 0.02 * Math.cos(TAU * p.phase + 1.2) * sp,
      p.pos[2] + right[2] * 0.22 + fwd[2] * 0.18,
    ];
    return { pos, yaw, pitch };
  }
}

/** Map points/yaws from one zone's coordinates into another's through a shared door. */
export function mapThrough(from: Door, to: Door) {
  const dy = (to.yaw - from.yaw) * DEG, c = Math.cos(dy), s = Math.sin(dy), yo = (to.y ?? 0) - (from.y ?? 0);
  const pt = (p: V3): V3 => {
    const x = p[0] - from.p[0], z = p[2] - from.p[1];
    // rotation about +y by dy (+yaw turns left = counter-clockwise seen from above, x→-z)
    return [to.p[0] + c * x + s * z, p[1] + yo, to.p[1] - s * x + c * z];
  };
  return { pt, yaw: (y: number) => y + dy };
}
