// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL turntable: preview a Blender asset the way the film sees it — lit by the hand-held torch rig plus a dim
// fill, on a floor for contact shadows. t: angle = floor(t) % 6 (60° steps), ring = floor(t / 6) (far, mid, near).
// params: { asset, fit (m), pose?: string, silhouette?: bool }. Review tool only (not in the film's timeline).
import * as THREE from 'three';
import { Scene, type Frame, type PostOverrides, type SceneCtx } from '../../engine/scene';
import type { GLTFInstance } from '../../engine/gltf';
import { loadAsset } from './lib/mats';
import { Torch } from './lib/torch3';
import { deckHeight, posePlaymate } from './lib/playmate';

export default class Turntable extends Scene {
  private world = new THREE.Scene(); private cam: THREE.PerspectiveCamera; private torch!: Torch; private inst!: GLTFInstance;
  constructor(ctx: SceneCtx) { super(ctx); this.cam = new THREE.PerspectiveCamera(50, ctx.W / ctx.H, 0.05, 200); }
  override async init() {
    const r = this.ctx.renderer; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.inst = await loadAsset(this.ctx.params.asset);
    this.world.add(this.inst.root);
    const show = this.ctx.params.show as string | undefined;
    if (show) for (const k of ['pose0', 'pose1', 'pose2', 'pose3', 'pose4']) { try { this.inst.part(k).visible = k === show; } catch { /* asset without poses */ } }
    const sil = !!this.ctx.params.silhouette;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: sil ? 0xd8d8d8 : 0x3a3632, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.world.add(floor);
    if (sil) {
      this.inst.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = new THREE.MeshBasicMaterial({ color: 0 }); });
      this.world.background = new THREE.Color(0xd8d8d8); this.world.add(new THREE.AmbientLight(0xffffff, 1));
    } else {
      this.torch = new Torch(this.world); this.torch.peak = 40;
      this.world.add(new THREE.HemisphereLight(0x8899aa, 0x221a14, 0.25));
      const key = new THREE.DirectionalLight(0xffe8d0, 0.4); key.position.set(6, 10, 4); this.world.add(key);
    }
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const t = f.t - this.ctx.start, a = (Math.floor(t) % 6) * Math.PI / 3 + 0.4, ring = Math.min(2, Math.floor(t / 6));
    const fit = this.ctx.params.fit ?? 4, h = this.ctx.params.height ?? fit * 0.5;
    if (this.ctx.params.pose === 'playmate-stand') { posePlaymate(this.inst, 1, 0); this.inst.root.position.y = deckHeight(1); }
    if (this.ctx.params.pose === 'playmate-fold') { posePlaymate(this.inst, 0, 0); this.inst.root.position.y = deckHeight(0); }
    const d = fit * [2.4, 1.5, 0.85][ring]!;
    this.cam.position.set(Math.sin(a) * d, Math.max(1.65, h * 0.6), Math.cos(a) * d);
    this.cam.lookAt(0, h, 0); this.cam.updateMatrixWorld();
    if (this.torch) {
      const p = this.cam.position.clone().add(new THREE.Vector3(0.3, -0.35, 0).applyQuaternion(this.cam.quaternion));
      const dir = new THREE.Vector3(0, h * 0.8, 0).sub(p).normalize();
      this.torch.update(1, 3000, { pos: [p.x, p.y, p.z], yaw: Math.atan2(-dir.x, -dir.z), pitch: Math.asin(dir.y) }, null);
    }
    const r = this.ctx.renderer; r.setRenderTarget(out); r.setClearColor(0, 1); r.clear(true, true, true); r.render(this.world, this.cam); r.resetState();
    return { exposure: this.ctx.params.silhouette ? 1 : 1.6, grain: 0.02, vignette: 0.2, bloom: 0.2, toneMap: 'agx', hud: 0 };
  }
}
