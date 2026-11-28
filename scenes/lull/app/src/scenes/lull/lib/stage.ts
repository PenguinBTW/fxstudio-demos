// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL stage: the base class every zone scene extends. Owns the first-person camera (from film.ts), the
// hand-held torch, the shared camera-sensor layer (exposure adaptation, grain, edge CA, vignette) and the
// render into the engine's HDR target. Zones only build their world and animate it as a function of t.
import * as THREE from 'three';
import { Scene, type Frame, type PostOverrides, type SceneCtx } from '../../../engine/scene';
import { FSPass } from '../../../engine/gl';
import { CUE, adaptedEV, seamSwitch, storyAt, eyeIn, torchIn, torchKelvin, torchLevel, torchObject, zoneIndex, type ZoneId } from '../film';
import { clamp } from './math';
import { Torch } from './torch3';
import { Beam } from './beam';
import type { EyePose, ZoneEye } from './eye';

export abstract class Stage extends Scene {
  abstract readonly zone: ZoneId;
  protected zi = 0;
  readonly world = new THREE.Scene();
  /** doorway holes into the neighbouring zone (alpha 0 while their window is open) */
  readonly portals = new THREE.Scene();
  /** transparent things drawn after the portal pass (glass sheen over a portal) */
  readonly after = new THREE.Scene();
  private alphaOne = new FSPass('void main() { fragColor = vec4(0.0, 0.0, 0.0, 1.0); }');
  private portalMat = new THREE.ShaderMaterial({
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }',
    blending: THREE.NoBlending, depthTest: true, depthWrite: false, side: THREE.DoubleSide,
  });
  readonly cam: THREE.PerspectiveCamera;
  torch!: Torch;
  protected beam!: Beam;
  protected eye!: EyePose;
  /** EV bias for this zone's sensor (how bright the adapted image sits) */
  protected evBias = 0;
  /** hook-test / turntable override: a private eye path, and film time = tw(timeline time) */
  protected hookEye: ZoneEye | null = null;
  protected tw = (t: number) => storyAt(t);

  constructor(ctx: SceneCtx) {
    super(ctx);
    this.cam = new THREE.PerspectiveCamera(58, ctx.W / ctx.H, 0.03, 400);
    this.cam.rotation.order = 'YXZ';
  }

  override async init() {
    this.zi = zoneIndex(this.zone);
    const r = this.ctx.renderer;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.world.add(this.cam);
    this.torch = new Torch(this.world);
    this.beam = new Beam(this.ctx.W, this.ctx.H);
    await this.build();
    // shadow acne guard for every shadow-casting light a zone built (curved walls/ceilings under point lights)
    this.world.traverse((o) => {
      const l = o as THREE.PointLight | THREE.SpotLight | THREE.DirectionalLight;
      if (!(l as THREE.Light).isLight || !l.castShadow || !l.shadow) return;
      if (l.shadow.bias === 0) l.shadow.bias = (l as THREE.DirectionalLight).isDirectionalLight ? -0.0005 : -0.0015;
      if (l.shadow.normalBias === 0) l.shadow.normalBias = (l as THREE.DirectionalLight).isDirectionalLight ? 0.02 : 0.035;
    });
  }

  /** A doorway hole (w × h, bottom centre at p, facing yaw deg) that shows the neighbouring zone during windows. */
  protected portal(w: number, h: number, p: [number, number, number], yawDeg: number, win: [number, number], side: 'entry' | 'exit') {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.portalMat);
    m.position.set(p[0], p[1] + h / 2, p[2]); m.rotation.y = (yawDeg * Math.PI) / 180;
    // a portal only opens while this zone is the seam's base (camera on this side of the door)
    const zi = zoneIndex(this.zone);
    m.userData.win = [side === 'exit' ? [win[0], Math.min(win[1], seamSwitch(zi))] : [Math.max(win[0], seamSwitch(zi - 1)), win[1]]];
    m.frustumCulled = false;
    this.portals.add(m);
    return m;
  }

  /** Build geometry, lights and creatures (once). */
  protected abstract build(): Promise<void> | void;
  /** Animate the world for film time t (pure function of t). */
  protected abstract update(t: number, f: Frame): void;
  /** Per-zone post (merged over the sensor layer). */
  protected post(_t: number): PostOverrides { return {}; }

  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const t = this.tw(f.t);
    const p = (this.eye = this.hookEye ? this.hookEye.pose(t) : eyeIn(this.zi, t));
    this.cam.position.set(p.pos[0], p.pos[1], p.pos[2]);
    this.cam.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ');
    if (Math.abs(this.cam.fov - p.fov) > 1e-4) { this.cam.fov = p.fov; this.cam.updateProjectionMatrix(); }
    this.cam.updateMatrixWorld(true);
    this.torch.update(torchLevel(t), torchKelvin(t), this.hookEye ? this.hookEye.torch(t) : torchIn(this.zi, t), torchObject(this.zone, t));
    this.update(t, f);
    const r = this.ctx.renderer;
    r.setRenderTarget(out);
    r.setClearColor(0x000000, 1);
    r.clear(true, true, true);
    r.render(this.world, this.cam);
    this.beam.render(r, this.world, this.cam, this.torch, out, t);
    // alpha := 1 everywhere, then 0 (and black) where an open portal is visible; glass etc. after
    const gl = r.getContext();
    gl.colorMask(false, false, false, true);
    this.alphaOne.render(r, out);
    gl.colorMask(true, true, true, true);
    let anyPortal = false;
    for (const p of this.portals.children) {
      const win = p.userData.win as [number, number][];
      p.visible = win.some(([a, b]) => t >= a && t < b);
      anyPortal ||= p.visible;
    }
    if (anyPortal) { r.setRenderTarget(out); r.render(this.portals, this.cam); }
    if (this.after.children.length) { r.setRenderTarget(out); r.render(this.after, this.cam); }
    r.resetState();
    return { ...sensor(t), ...this.post(t) };
  }

  override dispose() {
    this.beam.dispose();
    this.world.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
    });
  }
}

/** Shared camera-sensor layer: one pair of eyes across every style. */
export function sensor(t: number): PostOverrides {
  const ev = adaptedEV(t);
  // partial adaptation: dark places stay darker than bright ones; gain raises grain
  const gainEV = clamp(-ev * 0.8, -1.2, 5.2);
  const exposure = Math.pow(2, gainEV);
  const gainK = clamp(gainEV / 5);
  const sleepy = clamp((t - CUE.humResume) / 18);
  return {
    exposure,
    grain: (0.035 + 0.06 * gainK) * (1 - 0.4 * sleepy),
    ca: (1.1 + 0.9 * gainK) * (1 - 0.5 * sleepy),
    vignette: 0.42 + 0.12 * gainK,
    bloom: 0.35, bloomThreshold: 1.1, bloomKnee: 0.6, bloomRadius: 0.7,
    halation: 0.12,
    toneMap: 'agx', toneMapHue: 0.35,
    hud: 0, frame: 0, metricReadout: 0,
  };
}
