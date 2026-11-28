// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL zone 7 — HOME (2:56–3:36): a warm family home at night; the Host hums at the sink, stops, points up the
// stairs. You STAY: the bed, the ceiling of glow stars, its quilt-body over you, the torch rolling off the bed,
// the last blink → frame 0. Final-look pass: Blender home kit + the Host, warm practicals, TV flicker, blinks.
import * as THREE from 'three';
import { punch } from './lib/scare';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { Frame, PostOverrides } from '../../engine/scene';
import type { GLTFInstance } from '../../engine/gltf';
import { Stage } from './lib/stage';
import { canvasTex, cbox, std } from './lib/kit';
import { CUE, PORTALS, redDoor } from './film';
import { clamp, hash, lerp, sstep } from './lib/math';
import { starShape } from './lib/torch3';
import { loadAsset } from './lib/mats';

export default class Home extends Stage {
  readonly zone = 'home' as const;
  private kit!: GLTFInstance; private host!: GLTFInstance; private quilt!: THREE.Mesh; private tv!: THREE.PointLight; private steam: THREE.Mesh[] = []; private puddle!: THREE.Mesh; private sheet!: THREE.Mesh;

  protected async build() {
    const w = this.world;
    this.beam.haze = { density: 0.015, noise: 0.6, drift: [0.01, 0.01, 0], scale: 0.8, g: 0.25 };
    this.kit = await loadAsset('home_kit'); w.add(this.kit.root);
    this.host = await loadAsset('host'); w.add(this.host.root);
    // warm practicals, TV glow from the living room, the star nightlight upstairs
    const hall = new THREE.PointLight(0xffc880, 0.45, 0, 2); hall.position.set(-0.2, 2.3, -1.8); hall.castShadow = true; w.add(hall);
    const kit = new THREE.PointLight(0xffe0b0, 0.8, 0, 2); kit.position.set(0.3, 2.35, -7.2); kit.castShadow = true; kit.shadow.mapSize.set(1024, 1024); w.add(kit);
    const landing = new THREE.PointLight(0xffd8a0, 0.28, 0, 2); landing.position.set(0.5, 4.7, -1.0); landing.castShadow = true; w.add(landing);
    this.tv = new THREE.PointLight(0x6fa8ff, 0.2, 0, 2); this.tv.position.set(-2.0, 1.0, -2.4); w.add(this.tv);
    cbox(w, [-2.3, 0, -2.4], [2.2, 2.5, 1.4], std(0x1a1e28, 0.9));
    const night = new THREE.Mesh(starShape(0.06, 0.026), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffb866, emissiveIntensity: 3, side: THREE.DoubleSide }));
    night.position.set(-2.35, 3.25, -0.4); w.add(night);
    const nl = new THREE.PointLight(0xffb866, 0.15, 0, 2); nl.position.set(-2.35, 3.35, -0.4); w.add(nl);
    w.add(new THREE.HemisphereLight(0xffe8c8, 0x302018, 0.03));
    // the bowl of star torches, the fridge drawing (the figure now in bed), hundreds of glow stars on the ceiling
    const tm = std(0x8c8f94, 0.4, 0.8), sm = std(0xffc81e, 0.45);
    for (let i = 0; i < 16; i++) {
      const g = new THREE.Group(); g.position.set(-0.72 + (hash(i, 1) - 0.5) * 0.16, 0.9 + 0.03 * (i % 3), -1.4 + (hash(i, 2) - 0.5) * 0.24); g.rotation.set(hash(i, 3) * 0.5, hash(i, 4) * 6, 0); w.add(g);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.2, 10), tm); b.rotation.z = Math.PI / 2; b.castShadow = true; g.add(b);
      const st = new THREE.Mesh(starShape(0.015, 0.0065), sm); st.position.y = 0.018; st.rotation.x = -Math.PI / 2; g.add(st);
    }
    const draw = canvasTex(256, 320, (g) => {
      g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, 256, 320); g.lineWidth = 6; g.strokeStyle = '#5a3a2a'; g.beginPath(); g.moveTo(60, 200); g.lineTo(60, 120); g.lineTo(128, 70); g.lineTo(196, 120); g.lineTo(196, 200); g.closePath(); g.stroke();
      g.fillStyle = '#c0281e'; g.fillRect(116, 150, 24, 50); g.strokeStyle = '#2456d6'; g.strokeRect(70, 240, 120, 40); g.fillStyle = '#202020'; g.beginPath(); g.arc(88, 252, 9, 0, 7); g.fill();
    });
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), new THREE.MeshStandardMaterial({ map: draw, roughness: 0.9 })); dm.position.set(-1.2, 1.3, -8.24); w.add(dm);
    const stars = new THREE.InstancedMesh(starShape(0.035, 0.015), new THREE.MeshStandardMaterial({ color: 0x0a120a, emissive: 0x9fe8a0, emissiveIntensity: 0.55, side: THREE.DoubleSide }), 420);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    // glow-in-the-dark stuck-on stars: clustered, of different sizes, a few peeled and hanging by a corner, a few faded
    for (let i = 0; i < 420; i++) {
      const cl = Math.floor(hash(i, 9) * 14), cx = -4.0 + 2.9 * hash(cl, 10), cz = -3.2 + 2.8 * hash(cl, 11);
      const x = Math.min(-1.0, Math.max(-4.1, cx + (hash(i, 1) - 0.5) * 1.3)), z = Math.min(-0.3, Math.max(-3.3, cz + (hash(i, 2) - 0.5) * 1.2));
      const peel = hash(i, 12) < 0.04, sc = (0.45 + 1.1 * hash(i, 4) ** 2) * (hash(i, 13) < 0.12 ? 0.6 : 1);
      const rot = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(peel ? 0.9 : 0, 0, hash(i, 3) * 6)));
      m4.compose(new THREE.Vector3(x, peel ? 4.95 : 4.985, z), rot, new THREE.Vector3(sc, sc, sc)); stars.setMatrixAt(i, m4);
      stars.setColorAt(i, new THREE.Color().setScalar(0.35 + 0.65 * hash(i, 14)));
    }
    w.add(stars);
    // the black kitchen window is a mirror: before it turns, you can see what it has instead of a face
    const mirror = new Reflector(new THREE.PlaneGeometry(1.16, 0.86), { textureWidth: 512, textureHeight: 512, color: 0x3a3a40, clipBias: 0.003 });
    mirror.position.set(1.0, 1.6, -9.37); w.add(mirror);
    // steam from the pot on the hob
    this.steam = Array.from({ length: 14 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.35), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, map: puff() }));
      m.userData.seed = i; w.add(m); return m;
    });
    // the sink overflows while it hums: a sheet of water down the unit front and a spreading puddle on the lino
    this.puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshPhysicalMaterial({ color: 0x101214, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.puddle.rotation.x = -Math.PI / 2; this.puddle.position.set(0.9, 0.004, -8.6); w.add(this.puddle);
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.86), new THREE.MeshStandardMaterial({ color: 0xa0b0b8, roughness: 0.02, metalness: 0.3, transparent: true, opacity: 0.0, depthWrite: false }));
    this.sheet.position.set(1.0, 0.45, -8.77); w.add(this.sheet);
    // the quilt that slides over you is the Host's own body material
    const qmat = ((this.host.part('body') as THREE.Mesh).material as THREE.Material);
    this.quilt = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.0, 12, 12), qmat); this.quilt.material = qmat; (qmat as THREE.MeshStandardMaterial).side = THREE.DoubleSide; w.add(this.quilt);
    this.portal(1.6, 2.8, [0, -0.3, 0.25], 0, PORTALS.dark!, 'entry');
  }

  protected update(t: number, _f: Frame) {
    this.kit.part('frontdoor').rotation.y = -1.6 * redDoor(t);
    this.tv.intensity = 0.14 + 0.12 * hash(Math.floor(t * 9), 4);
    { const k = sstep(188.4, 191.2, t); this.puddle.scale.set(0.15 + 0.8 * k, 0.12 + 1.3 * k, 1); this.puddle.position.set(1.1, 0.004, -8.55 + 1.2 * k); this.puddle.visible = t > 188.4 && t < 200;
      (this.sheet.material as THREE.MeshStandardMaterial).opacity = 0.35 * sstep(188.2, 188.8, t) * (1 - sstep(191.0, 191.6, t)); }
    for (const m of this.steam) {
      const k = m.userData.seed as number, u = ((t * 0.35 + k / 14) % 1);
      m.position.set(1.9 + 0.08 * Math.sin(k * 2.1 + t), 1.12 + u * 1.1, -7.0 + 0.06 * Math.cos(k + t * 0.7));
      m.scale.setScalar(0.4 + u * 1.4); m.quaternion.copy(this.cam.quaternion);
      const dc = m.position.distanceTo(this.cam.position);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.028 * Math.sin(Math.PI * u) * (1 - sstep(190.2, 191.4, t)) * Math.min(1, Math.max(0, (dc - 0.7) / 0.8));
    }
    // the Host: back to you at the sink (arms washing), stops, turns round, points up the stairs; then at your bedside
    const turn = sstep(CUE.hostTurn, CUE.hostTurn + 2.2, t), up = t >= 203.4;
    // after tucking you in it withdraws to the foot of the bed and stays there, watching (clears the floor for the torch)
    const away = sstep(208.3, 209.1, t);
    this.host.root.position.set(up ? lerp(-1.75, -3.3, away) : 1.0, up ? 2.6 : 0, up ? lerp(-1.3, -3.05, away) : -8.1);
    // as it finishes turning it lurches one step at you (then holds, pointing): the hollow comes at your face
    if (!up) { const k = sstep(192.62, 192.92, t) * (1 - 0.35 * sstep(193.4, 194.4, t)), c = this.cam.position, hp = this.host.root.position;
      const dx = c.x - hp.x, dz = c.z - hp.z, L = Math.hypot(dx, dz) || 1; hp.x += (dx / L) * 0.55 * k; hp.z += (dz / L) * 0.55 * k; }
    this.host.root.rotation.y = up ? lerp(-Math.PI / 2 + 0.25, 0, away) : Math.PI * (1 - turn);
    // it rocks gently while it hums (and breathes); everything stops when the humming stops
    const humming = t < CUE.humStop || t > CUE.humResume ? 1 : 0;
    this.host.root.scale.set((up ? 0.9 : 1) * (1 + 0.012 * Math.sin(t * 1.4)), (up ? 0.9 : 1) * (1 + 0.018 * Math.sin(t * 1.4)), up ? 0.9 : 1);
    this.host.root.rotation.z = 0.045 * Math.sin(t * 1.15) * humming;
    // the hood nods with the tune; just before the hum stops it lifts and tilts toward you, listening
    const listen = sstep(189.8, 190.9, t) * (1 - sstep(191.8, 192.6, t));
    this.host.part('hood').rotation.set(0.3 + 0.07 * Math.sin(t * 2.2) * humming - 0.25 * listen, 0.35 * listen, 0);
    const wash = t < CUE.humStop ? 1 : 0, lean = up ? sstep(CUE.quilt - 0.5, CUE.quilt + 1.2, t) : 0;
    this.host.part('armL').rotation.x = -0.9 + 0.12 * Math.sin(t * 4) * wash - lean * 0.6;
    this.host.part('armR').rotation.x = -0.9 + 0.12 * Math.sin(t * 4 + 1.3) * wash - (t > CUE.point && !up ? sstep(CUE.point, CUE.point + 0.8, t) * 1.8 : 0) - lean * 0.9;
    this.host.root.rotation.x = up ? 0.25 * lean : 0;
    this.host.root.visible = t < 196.5 || up;
    // as it bends over the bed its bulk would swallow the camera: from here on only its arms and the quilt it lays on you
    { const hp = this.host.root.position, c = this.cam.position, near = Math.hypot(c.x - hp.x, c.z - hp.z) < 1.35 && c.y < 3.9;
      // its body never swallows the camera, but its hooded hollow stays, leaning right over you until the quilt comes up
      this.host.part('body').visible = !(up && (t > CUE.quilt + 0.8 || near)); this.host.part('hood').visible = !(up && t > CUE.quilt + 0.8); }
    // the quilt over the body: from the chest down toward the foot of the bed, rising as it is pulled up
    const k = sstep(CUE.quilt, CUE.quilt + 1.8, t), cam = this.cam.position;
    this.quilt.visible = k > 0;
    this.quilt.position.set(cam.x - lerp(1.5, 1.05, k) + 0.3, cam.y - lerp(0.5, 0.26, k), cam.z + 0.1);
    this.quilt.rotation.set(-Math.PI / 2, 0, 0);
  }

  protected override post(t: number): PostOverrides {
    // slow blinks as you fall asleep; the last one closes warm (light through eyelids), not black
    const blinks = [[CUE.humResume + 1.2, 0.18], [199.5, 0.22], [206.5, 0.4], [211.2, 0.55], [213.6, 0.7], [CUE.lastBlink, 9]] as [number, number][];
    let lid = 0;
    for (const [b, d] of blinks) { const u = (t - b) / d; if (u > 0 && u < 1) lid = Math.max(lid, Math.sin(Math.PI * Math.min(u * 1.6, 1))); if (d > 5 && t > b) lid = Math.max(lid, clamp((t - b) / 0.26)); }
    // the last one stays shut: light through eyelids (warm red-amber), never dead black — then frame 0 opens
    const last = t > CUE.lastBlink ? clamp((t - CUE.lastBlink) / 0.26) : 0;
    return { ...punch(t, [[192.85, 1.0]]), fade: lid * (0.9 - 0.28 * last), colorTint: [1, 0.86 - 0.3 * lid - 0.25 * last, 0.8 - 0.45 * lid - 0.15 * last] };
  }
}

let puffTex: THREE.CanvasTexture | null = null;
function puff() {
  if (!puffTex) puffTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  return puffTex;
}
