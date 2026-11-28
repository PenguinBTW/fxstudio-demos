// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL zone 0 — MARGIN (0:00–0:15): the damp corridor you wake up in. Frame 0: your torch rolling on the
// carpet, its beam sweeping the corridor while a patchwork quilt hem is dragged round the far corner.
// Grey-box pass: real camera rig and timing, blocking geometry only.
import * as THREE from 'three';
import type { PostOverrides } from '../../engine/scene';
import { punch } from './lib/scare';
import type { Frame, SceneCtx } from '../../engine/scene';
import { Stage } from './lib/stage';
import { box, canvasTex, card, glow, std } from './lib/kit';
import { CUE, PORTALS, rainbowDoor } from './film';
import { ZoneEye } from './lib/eye';
import { TitleCard } from './lib/title';
import { loadAsset } from './lib/mats';
import type { GLTFInstance } from '../../engine/gltf';
import { clamp, frameIdx, hash, lerp, sstep } from './lib/math';

const H = 2.4;

export default class Margin extends Stage {
  protected override post(t: number): PostOverrides { return punch(t, [[5.64, 1.1]]); }
  readonly zone = 'margin' as const;
  private scrap!: THREE.Mesh;
  private tube!: THREE.PointLight; private tubeMat!: THREE.MeshStandardMaterial;
  private door!: THREE.Group; private spill!: THREE.SpotLight; private underDoor!: THREE.PointLight; private beyond!: THREE.MeshStandardMaterial;
  private host!: GLTFInstance; private grip!: GLTFInstance;

  constructor(ctx: SceneCtx) {
    super(ctx);
    const hook = ctx.params?.hook as string | undefined;
    if (hook === 'H2') {
      // hook test: already crouched at the rainbow door; it swings open by itself
      const t0 = CUE.rainbowOpen - 0.5;
      this.tw = (t) => t - ctx.start + t0;
      this.hookEye = new ZoneEye({
        id: 'h2', t0, t1: t0 + 6, route: [[0, -4.7], [0, -5.7], [0, -6.9]],
        move: [[t0, 0], [t0 + 2.2, 0], [t0 + 3.6, 1.0], [t0 + 5, 1.9]],
        height: [[t0, 1.0], [t0 + 6, 0.98]], fear: [[t0, 0.5], [t0 + 1, 0.7]],
        gaze: [{ t: t0, rel: [0, -10] }, { t: t0 + 1.4, rel: [3, -4], dur: 0.6 }],
      });
    }
  }

  private kitDoor!: THREE.Object3D;
  private title?: TitleCard;
  protected async build() {
    const w = this.world;
    if (!this.hookEye) this.title = new TitleCard(this.cam);
    this.beam.haze = { density: 0.06, noise: 0.9, drift: [0.03, 0.02, -0.04], scale: 0.9, g: 0.25 };
    const wall = std(0x8c7a3c, 0.85, 0, { map: wallpaper() });
    const carpet = std(0x4a3b24, 0.95);
    const ceil = std(0xb8b29a, 0.9, 0, { map: ceilingTiles() });
    // one straight corridor x −1.1..1.1, z 2..−6.5; the child-size rainbow door (0.8 × 1.25) in the end wall
    const kit = await loadAsset('margin_kit'); w.add(kit.root); this.kitDoor = kit.part('rainbowdoor');
    const rb = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.18), std(0xf0ead8, 0.6, 0, { map: rainbow() })); rb.position.set(-0.39, 0.615, 0.025); this.kitDoor.add(rb);
    // beyond the door: the playroom's light (the transition replaces it with the real room)
    this.beyond = glow(0xfff1d8, 0.0);
    box(w, [-1.0, -0.1, -9.0], [1.0, 2.5, -8.9], this.beyond);
    this.portal(0.8, 1.25, [0, 0, -6.51], 0, PORTALS.margin!, 'exit');
    this.underDoor = new THREE.PointLight(0xffc98a, 0.25, 0, 2); this.underDoor.position.set(0, 0.04, -6.4); w.add(this.underDoor);
    this.spill = new THREE.SpotLight(0xfff0d8, 0, 0, 0.9, 0.8, 2); this.spill.position.set(0, 0.8, -7.2);
    this.spill.target.position.set(0, 0.3, -2); w.add(this.spill, this.spill.target);
    // a torn scrap of patchwork snagged on the door frame (it went through here)
    this.scrap = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.46, 4, 6), std(0xffffff, 0.95, 0, { map: patchwork(), side: THREE.DoubleSide }));
    this.scrap.position.set(0.5, 1.05, -6.45); w.add(this.scrap);
    // drawing + tallies on the right wall at child height
    card(w, crayonHouse(), 0.95, 0.78, [1.095, 0.9, -2.6], -Math.PI / 2);
    // the flickering tube near the door, and a dead one
    this.tubeMat = glow(0xd8f0d0, 1);
    box(w, [-0.06, H - 0.075, -5.35], [0.06, H - 0.055, -4.25], this.tubeMat);
    this.tube = new THREE.PointLight(0xcfe6c8, 0.4, 0, 2); this.tube.position.set(0, H - 0.15, -4.8); w.add(this.tube);
    w.add(new THREE.HemisphereLight(0x55604a, 0x1a140c, 0.012));
    // something big under a patchwork quilt squeezing through the little door at frame 0
    // frame 0: the Host itself, squashed and heaving, forcing its quilted bulk through the child-size door;
    // one long pale hand grips the jamb from the far side and lets go last
    this.host = await loadAsset('host'); w.add(this.host.root);
    this.host.root.rotation.y = Math.PI; this.host.part('hood').visible = false;
    this.grip = await loadAsset('host'); w.add(this.grip.root);
    for (const k of ['body', 'hood', 'armL']) this.grip.part(k).visible = false;
    this.grip.part('armR').rotation.x = -Math.PI / 2;
  }

  protected update(t: number, _f: Frame) {
    // tube: mostly on (dim), stutters
    const fi = frameIdx(t);
    // the title lives off the tube: it flickers when the tube stutters and strobes, and dies with it
    if (this.title) { const st = t > 5.5 && t < 6.1 ? (hash(fi, 5) < 0.55 ? 0.08 : 1) : t > 3.4 && t < 4.2 ? (hash(fi, 2) < 0.5 ? 0.3 : 1) : 1; this.title.update(t, st, t >= 6.1); }
    const flick = hash(Math.floor(t * 7), 5) < 0.18 ? (hash(fi, 9) < 0.5 ? 0.15 : 1) : 1;
    // 7.0–7.6 s the tube near the door buzzes, strobes and dies to a faint orange glow (the corridor ahead goes dark)
    const strobe = t > 5.5 && t < 6.1 ? (hash(fi, 5) < 0.55 ? 0.03 : 1.2) : 1, dead = t >= 6.1 ? 0.015 : 1;
    const tubeK = (0.85 + 0.15 * Math.sin(t * 2.3)) * flick * (t > 3.4 && t < 4.2 ? (hash(fi, 2) < 0.5 ? 0.1 : 1) : 1) * strobe * dead;
    this.tube.intensity = 0.42 * tubeK; this.tubeMat.emissiveIntensity = 2.2 * tubeK;
    // the quilted shape squeezes through the open door, then the door clicks shut behind it
    const u = clamp((t - CUE.hemDrag[0]) / (CUE.hemDrag[1] - CUE.hemDrag[0]));
    const e = u * (2 - u);
    const heave = 1 + 0.12 * Math.sin(t * 9.0) * (1 - u);
    this.host.root.position.set(0.02 * Math.sin(t * 7), 0, lerp(-5.55, -8.6, e));
    this.host.root.scale.set(0.4 * heave * lerp(1.15, 0.9, e), 0.6 * lerp(1.0, 0.92, e), 0.8);
    this.host.root.rotation.z = 0.05 * Math.sin(t * 5.5) * (1 - u);
    this.host.root.visible = t < CUE.hemDrag[1] + 0.1;
    // JUMPSCARE: as the tube strobes and dies, the flashes show it standing right in front of you; then it's gone
    const flashOn = t > 5.62 && t < 6.08 && hash(fi, 5) >= 0.55;
    if (flashOn) {
      this.host.root.visible = true; this.host.root.position.set(0.05, 0, -4.9); this.host.root.rotation.set(0, 0, 0);
      this.host.root.scale.set(0.72, 0.88, 0.8);
    }
    // the hand: fingers curled round the left jamb (x −0.4, y 0.8, z −6.5), pulled back through as the bulk clears
    const let_go = sstep(CUE.hemDrag[1] - 0.45, CUE.hemDrag[1], t);
    this.grip.root.position.set(-1.34, -0.84, -9.52 - 1.4 * let_go);
    this.grip.root.visible = t < CUE.hemDrag[1] + 0.05;
    const o = rainbowDoor(t);
    this.kitDoor.rotation.y = -1.6 * o;
    this.scrap.rotation.set(0.1 * Math.sin(t * 1.7), -0.4 + 0.15 * Math.sin(t * 1.1), 0.08 * Math.sin(t * 2.3));
    const late = sstep(CUE.rainbowOpen, CUE.rainbowOpen + 2.4, t);
    this.beyond.emissiveIntensity = (1.1 + 22 * late) * o;   // warm, not blown out, while the Host is in the doorway
    this.spill.intensity = (0.12 + 2.4 * late) * o;
    this.underDoor.intensity = 0.25 * (1 - o) + 0.05;
  }
}

function wallpaper() {
  const t = canvasTex(256, 512, (g) => {
    g.fillStyle = '#b8a35c'; g.fillRect(0, 0, 256, 512);
    for (let x = 0; x < 256; x += 32) { g.fillStyle = 'rgba(120,98,40,0.35)'; g.fillRect(x, 0, 6, 512); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(80,60,20,${0.04 + 0.06 * hash(i, 1)})`; g.fillRect(hash(i, 2) * 256, hash(i, 3) * 512, 3, 3); }
    const gr = g.createLinearGradient(0, 380, 0, 512); gr.addColorStop(0, 'rgba(70,52,20,0)'); gr.addColorStop(1, 'rgba(70,52,20,0.55)'); g.fillStyle = gr; g.fillRect(0, 380, 256, 132);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1);
  return t;
}
function ceilingTiles() {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = '#d8d2bc'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#8a846c'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(90,80,60,${0.1 * hash(i, 7)})`; g.fillRect(hash(i, 8) * 256, hash(i, 9) * 256, 2, 2); }
    const r = g.createRadialGradient(170, 90, 4, 170, 90, 70); r.addColorStop(0, 'rgba(120,90,40,0.5)'); r.addColorStop(1, 'rgba(120,90,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 16);
  return t;
}
function rainbow() {
  return canvasTex(256, 400, (g) => {
    g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 256, 400);
    const cols = ['#e8402a', '#f08a24', '#f6c21c', '#2fa84f', '#2456d6', '#6b3fa0'];
    cols.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 16; g.beginPath(); g.arc(128, 250, 110 - i * 16, Math.PI, 0); g.stroke(); });
    g.fillStyle = '#b08a3e'; g.beginPath(); g.arc(210, 220, 9, 0, Math.PI * 2); g.fill();
  });
}
function crayonHouse() {
  return canvasTex(512, 420, (g) => {
    g.clearRect(0, 0, 512, 420);
    const crayon = (col: string, w: number, pts: [number, number][], seed: number) => {
      for (let pass = 0; pass < 3; pass++) {
        g.strokeStyle = col; g.globalAlpha = 0.55; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
        pts.forEach(([x, y], i) => { const jx = (hash(seed, i, pass) - 0.5) * 4, jy = (hash(seed + 1, i, pass) - 0.5) * 4; if (i) g.lineTo(x + jx, y + jy); else g.moveTo(x + jx, y + jy); });
        g.stroke();
      }
      g.globalAlpha = 1;
    };
    crayon('#5a3a2a', 7, [[150, 250], [150, 140], [256, 70], [362, 140], [362, 250], [150, 250]], 1);
    crayon('#c0281e', 9, [[240, 250], [240, 190], [276, 190], [276, 250]], 2);
    for (let y = 192; y < 248; y += 6) crayon('#c0281e', 5, [[242, y], [274, y + 2]], 30 + y);
    crayon('#e0a020', 8, [[180, 160], [220, 160], [220, 195], [180, 195], [180, 160]], 3);
    for (let y = 163; y < 194; y += 5) crayon('#f0c030', 5, [[182, y], [218, y]], 50 + y);
    crayon('#202020', 6, [[70, 250], [70, 205], [56, 250]], 4); crayon('#202020', 6, [[70, 250], [84, 250]], 5);
    crayon('#202020', 6, [[70, 222], [92, 214]], 6);
    g.beginPath(); g.arc(70, 196, 10, 0, Math.PI * 2); g.strokeStyle = '#202020'; g.lineWidth = 5; g.stroke();
    crayon('#f0c020', 4, [[92, 214], [150, 196], [150, 236], [92, 214]], 7);
    crayon('#3a6a2a', 6, [[20, 252], [490, 254]], 8);
    for (let i = 0; i < 46; i++) { const x = 40 + (i % 23) * 19 + Math.floor(i / 23) * 8, y = 300 + Math.floor(i / 23) * 52; crayon('#303030', 4, [[x, y], [x + 3, y + 40]], 100 + i); }
  });
}
function patchwork() {
  return canvasTex(512, 200, (g) => {
    const cols = ['#c0392b', '#2456d6', '#5fd3d0', '#1f6b45', '#d03cc0', '#e8eef4', '#f6c21c', '#8e9c7a'];
    for (let x = 0; x < 512; x += 64) for (let y = 0; y < 200; y += 50) { g.fillStyle = cols[Math.floor(hash(x, y) * cols.length)]!; g.fillRect(x, y, 64, 50); g.strokeStyle = 'rgba(20,10,0,0.5)'; g.setLineDash([4, 4]); g.strokeRect(x + 3, y + 3, 58, 44); }
  });
}
