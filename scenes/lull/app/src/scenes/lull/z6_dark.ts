// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL zone 6 — DARK (2:40–2:56): you land on wet carpet in absolute dark. A humming star nightlight, carried
// by long pale fingers, leads you (FOLLOW) to the red door of the crayon house. Grammar break: the lure comes last.
// Grey-box pass: real camera rig and timing, blocking geometry only.
import * as THREE from 'three';
import type { PostOverrides } from '../../engine/scene';
import { punch } from './lib/scare';
import type { Frame } from '../../engine/scene';
import { Stage } from './lib/stage';
import { box, canvasTex, cbox, glow, hingedDoor, std } from './lib/kit';
import { CUE, PORTALS, redDoor, starLight, torchLevel } from './film';
import { hash, sstep } from './lib/math';
import { starShape } from './lib/torch3';
import { loadAsset } from './lib/mats';
import type { GLTFInstance } from '../../engine/gltf';

export default class Dark extends Stage {
  protected override post(t: number): PostOverrides { return punch(t, [[CUE.darkFace, 1.1]]); }
  readonly zone = 'dark' as const;
  private star!: THREE.Mesh; private starLight!: THREE.PointLight; private hand!: THREE.Group; private windowLight!: THREE.PointLight;

  private host!: GLTFInstance; private face!: GLTFInstance; private faceLight!: THREE.PointLight; private house!: GLTFInstance; private glows: THREE.MeshStandardMaterial[] = [];
  protected async build() {
    const w = this.world;
    this.beam.haze = { density: 0.02, noise: 0.8, drift: [0.01, 0.01, 0.0], scale: 0.6, g: 0.3 };
    this.host = await loadAsset('host'); w.add(this.host.root);
    for (const k of ['body', 'hood', 'armL']) this.host.part(k).visible = false;
    // in the torch's last flickers it is right in front of your face: its hooded hollow, a hand's length away
    this.face = await loadAsset('host'); w.add(this.face.root); for (const k of ['armL', 'body', 'hood']) this.face.part(k).visible = false; this.face.part('armR').rotation.set(-Math.PI / 2, 0, 0); this.face.root.visible = false;   // only its long arm: the hand comes at your face
    { const black = new THREE.MeshBasicMaterial({ color: 0x000000 }); this.face.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && /hollow/.test(o.name)) (o as THREE.Mesh).material = black; }); }   // the hollow is a true void
    this.faceLight = new THREE.PointLight(0xffc890, 0, 3.0, 2); w.add(this.faceLight);   // the torch's last spurt, lighting it from below
    box(w, [-30, -0.1, -40], [30, 0, 20], std(0x241c14, 0.9), 'dark.carpet');
    // a patch of real lawn rolled out on the wet carpet in front of the house (its cut edges show): a front garden
    // that isn't outside. Paving slabs up to the step, milk bottles waiting by the door, a doormat.
    const turf = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.04, 4.6), std(0x1e2a14, 0.95)); turf.position.set(0, 0.02, -7.3); turf.receiveShadow = true; w.add(turf);
    const blade = new THREE.PlaneGeometry(0.012, 0.09); blade.translate(0, 0.045, 0);
    const grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: 0x2f4a1e, roughness: 0.9, side: THREE.DoubleSide }), 9000);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 9000; i++) {
      const x = -2.55 + 5.1 * hash(i, 1), z = -9.55 + 4.5 * hash(i, 2);
      if (Math.abs(x) < 0.42 && z > -9.5) continue;
      e.set((hash(i, 3) - 0.5) * 0.6, hash(i, 4) * 6.3, (hash(i, 5) - 0.5) * 0.6); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x, 0.04, z), q, new THREE.Vector3(1, 0.6 + 0.8 * hash(i, 6), 1)); grass.setMatrixAt(i, m4);
    }
    grass.receiveShadow = true; w.add(grass);
    const slab = std(0x6a645c, 0.85);
    for (let k = 0; k < 6; k++) { const z = -5.4 - k * 0.68; cbox(w, [0.03 * Math.sin(k * 1.7), 0.05, z], [0.62, 0.035, 0.5], slab); }
    cbox(w, [0, 0.175, -9.15], [0.7, 0.015, 0.4], std(0x4a3a24, 0.95));
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xf4f6f8, roughness: 0.08, transmission: 0, transparent: true, opacity: 0.55 });
    for (let k = 0; k < 2; k++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.22, 16), glass); b.position.set(0.55 + k * 0.09, 0.27, -9.3); b.castShadow = true; w.add(b);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 12), std(0xc0c4c8, 0.3, 0.9)); cap.position.set(0.55 + k * 0.09, 0.385, -9.3); w.add(cap);
    }
    // the crayon house standing alone in the black (door plane z = −9.6)
    this.house = await loadAsset('house_front'); w.add(this.house.root);
    this.house.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && ['house_window', 'curtain'].includes((m.material as THREE.Material).name)) this.glows.push(m.material as THREE.MeshStandardMaterial); });
    this.windowLight = new THREE.PointLight(0xf2b766, 0.4, 0, 2); this.windowLight.position.set(-1.8, 1.6, -9.0); w.add(this.windowLight);
    this.portal(0.9, 2.0, [0, 0, -9.61], 0, PORTALS.dark!, 'exit');
    // the same crayon house drawing, lying on the wet carpet where the star passes
    const dtex = canvasTex(256, 192, (g) => {
      g.fillStyle = '#efe8d8'; g.fillRect(0, 0, 256, 192); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#5a3a2a';
      g.beginPath(); g.moveTo(70, 150); g.lineTo(70, 92); g.lineTo(128, 48); g.lineTo(186, 92); g.lineTo(186, 150); g.closePath(); g.stroke();
      g.fillStyle = '#c0281e'; g.fillRect(116, 110, 24, 40); g.fillStyle = '#f0c030'; g.fillRect(82, 98, 24, 22);
      g.strokeStyle = '#202020'; g.lineWidth = 4; g.beginPath(); g.arc(214, 124, 7, 0, 7); g.moveTo(214, 131); g.lineTo(214, 152); g.stroke();
      g.fillStyle = 'rgba(60,40,20,0.25)'; g.fillRect(0, 150, 256, 42);
    });
    const drawing = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.31), new THREE.MeshStandardMaterial({ map: dtex, roughness: 0.95 }));
    drawing.rotation.set(-Math.PI / 2, 0, 0.35); drawing.position.set(0.05, 0.088, -6.1); drawing.receiveShadow = true; w.add(drawing);
    // the star nightlight and the long-fingered hand that carries it
    this.star = new THREE.Mesh(starShape(0.08, 0.035), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb866, emissiveIntensity: 2.4, side: THREE.DoubleSide }));
    w.add(this.star);
    // a nightlight only lights what is near it: the house stays black until the star reaches its path
    this.starLight = new THREE.PointLight(0xffb866, 0.12, 3.2, 2); w.add(this.starLight);
    this.hand = new THREE.Group();
    const skin = std(0xe8dccb, 0.6);
    for (let k = 0; k < 4; k++) cbox(this.hand, [-0.05 + k * 0.035, 0.0, -0.12 - 0.02 * Math.abs(k - 1.5)], [0.018, 0.018, 0.24], skin);
    cbox(this.hand, [0.0, 0.0, 0.05], [0.12, 0.03, 0.14], skin); cbox(this.hand, [0.0, 0.05, 0.6], [0.05, 0.05, 1.1], skin);
  }

  protected update(t: number, _f: Frame) {
    { const on = t > CUE.darkFace - 0.04 && t < CUE.darkFace + 0.45; this.face.root.visible = on; this.faceLight.intensity = on ? 0.22 * (0.75 + 0.25 * Math.sin(t * 90)) : 0; void torchLevel;
      if (on) { const c = this.cam.position, d = new THREE.Vector3(); this.cam.getWorldDirection(d); d.y = 0; d.normalize();
        // the hood sits ~2.4 m up on the model: drop the root so the hollow is at your eye, ~1 m in front of you, facing you
        // shoulder (0.71, 1.78, 0.58 in its frame) at eye height; the arm (~2.5 m to the fingertips) points straight at you and lunges
        const lunge = sstep(CUE.darkFace - 0.04, CUE.darkFace + 0.28, t), D = 3.45 + 0.9 * (1 - lunge), side = new THREE.Vector3(-d.z, 0, d.x);
        // aim by kinematics: put the root anywhere, find where its fingertips land, then slide the root so they end up at
        // the target (lunging from 1.3 m to 0.3 m in front of your eye, slightly low and right). Try both facings, keep the
        // one whose arm points back at you.
        const target = new THREE.Vector3(c.x + d.x * (0.3 + 1.0 * (1 - lunge)) + side.x * 0.12, c.y - 0.12, c.z + d.z * (0.3 + 1.0 * (1 - lunge)) + side.z * 0.12);
        let best = 0, bestDot = -9;
        for (const off of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
          this.face.root.position.set(0, 0, 0); this.face.root.rotation.set(0, Math.atan2(-d.x, -d.z) + off, 0); this.face.root.updateMatrixWorld(true);
          const sh = this.face.part('armR').localToWorld(new THREE.Vector3(0, 0, 0)), tip = this.face.part('armR').localToWorld(new THREE.Vector3(0, -2.45, 0));
          const dir = tip.sub(sh).normalize(), dot = -(dir.x * d.x + dir.z * d.z);
          if (dot > bestDot) { bestDot = dot; best = off; }
        }
        this.face.root.position.set(0, 0, 0); this.face.root.rotation.set(0, Math.atan2(-d.x, -d.z) + best, 0); this.face.root.updateMatrixWorld(true);
        const tip = this.face.part('armR').localToWorld(new THREE.Vector3(0, -2.45, 0));
        this.face.root.position.copy(target.sub(tip)); void D;
        this.faceLight.position.set(c.x + d.x * 0.3, c.y - 0.3, c.z + d.z * 0.3); } }
    const p = starLight(t);
    this.star.position.set(...p); this.star.rotation.y = t * 0.6;
    this.starLight.position.set(p[0], p[1] + 0.05, p[2]);
    this.star.visible = t >= CUE.starLight - 0.3;
    this.starLight.intensity = 0.12 * sstep(CUE.starLight - 0.3, CUE.starLight + 0.6, t);
    // the hand shows only when the star pauses near the end (its glow catches the fingers)
    this.hand.position.set(p[0] + 0.03, p[1] + 0.07, p[2] - 0.05); this.hand.rotation.set(-0.3, 0.1, 0);
    this.hand.visible = false;
    // the Host's long pale arm reaches down out of the dark to carry the star; it withdraws at the door
    const withdraw = t > 173.6 ? sstep(173.6, 174.6, t) * 1.2 : 0;
    // fingertips exactly at the star (arm tip ≈ root + (0.92, −0.79, −0.18) with the arm tilted 0.25 rad)
    this.host.root.position.set(p[0] - 0.92, p[1] + 0.84 + withdraw, p[2] + 0.18);
    this.host.root.visible = t >= CUE.starLight - 0.3 && t < CUE.doorOpen + 0.6;
    this.host.part('armR').rotation.x = 0.25;
    this.house.part('reddoor').rotation.y = -1.6 * redDoor(t);
    // the house is black until the star reaches it; then a light comes on inside (someone is home)
    const on = sstep(CUE.redDoor - 0.2, CUE.redDoor + 0.5, t);
    this.glows.forEach((m) => (m.emissiveIntensity = (m.name === 'curtain' ? 0.6 : 2.2) * on)); this.windowLight.intensity = 0.4 * on;
  }
}
