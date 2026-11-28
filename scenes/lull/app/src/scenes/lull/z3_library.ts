// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL zone 3 — LIBRARY (1:22–1:54): a warm two-storey reading room. The record ends, the banker's lamps die
// toward you, and the Shush (moves only when unlit) is behind you. BACK AWAY with the beam on it, out through
// the French doors. Final-look pass: Blender kit (thousands of books), the Shush's held poses, lamp pools, dust.
import * as THREE from 'three';
import type { PostOverrides } from '../../engine/scene';
import { punch } from './lib/scare';
import type { Frame } from '../../engine/scene';
import type { GLTFInstance } from '../../engine/gltf';
import { Stage } from './lib/stage';
import { glow, cbox, std } from './lib/kit';
import { CUE, PORTALS, frenchDoors, quietDoor, seamSwitch, shushHead, zoneIndex } from './film';
import { hash } from './lib/math';
import { loadAsset } from './lib/mats';

export default class Library extends Stage {
  protected override post(t: number): PostOverrides { return punch(t, [[CUE.shushLeap + 0.05, 1.2], [CUE.glassPress, 0.7]]); }
  readonly zone = 'library' as const;
  private kit!: GLTFInstance; private shush!: GLTFInstance; private statue!: GLTFInstance;
  private lamps: { light: THREE.PointLight; mat: THREE.MeshPhysicalMaterial; card: THREE.MeshStandardMaterial; off: number }[] = [];
  private fire!: THREE.PointLight; private embers!: THREE.MeshStandardMaterial; private sconces: { light: THREE.SpotLight; mat: THREE.MeshStandardMaterial }[] = [];

  protected async build() {
    const w = this.world;
    this.beam.haze = { density: 0.05, noise: 1.0, drift: [0.02, 0.012, -0.01], scale: 1.1, g: 0.3 };
    this.kit = await loadAsset('library_kit'); w.add(this.kit.root);
    // banker's lamps: each shade gets its own material and a warm pool of light beneath it
    const shades: { mesh: THREE.Mesh; z: number }[] = [];
    this.kit.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && /^lampshade\d/.test(m.name)) { m.updateWorldMatrix(true, false); shades.push({ mesh: m, z: new THREE.Vector3().setFromMatrixPosition(m.matrixWorld).z }); } });
    shades.sort((a, b) => a.z - b.z).forEach((s, i) => {
      const mat = (s.mesh.material as THREE.MeshPhysicalMaterial).clone(); s.mesh.material = mat;
      const light = new THREE.PointLight(0xffb25a, 0.32, 0, 2); light.position.set(0, 0.98, s.z); light.castShadow = i % 2 === 0; light.shadow.mapSize.set(512, 512); w.add(light);
      const card = glow(0xffd8a0, 1.0); cbox(w, [0, 1.0, s.z], [0.26, 0.012, 0.14], card);
      this.lamps.push({ light, mat, card, off: CUE.lampsOff[Math.min(i, CUE.lampsOff.length - 1)]! });
    });
    // brass wall sconces under the gallery wash the bookcases (thousands of spines); they die first when the record ends
    for (const [x, z, yaw] of [[-4.55, -2.5, -Math.PI / 2], [-4.55, -5.5, -Math.PI / 2], [-4.55, -9.0, -Math.PI / 2], [-4.55, -12.4, -Math.PI / 2], [4.55, -10.5, Math.PI / 2], [4.55, -13.6, Math.PI / 2]] as [number, number, number][]) {
      const sp = new THREE.SpotLight(0xffc47a, 1.1, 7, 0.9, 0.7, 2); sp.position.set(x + (x < 0 ? 0.15 : -0.15), 3.35, z); sp.target.position.set(x + (x < 0 ? -0.4 : 0.4), 0.6, z); w.add(sp, sp.target);
      const cap = glow(0xffd8a0, 0.8); cbox(w, [x + (x < 0 ? 0.12 : -0.12), 3.42, z], [0.14, 0.08, 0.22], std(0xb08a3e, 0.3, 0.9)); cbox(w, [x + (x < 0 ? 0.13 : -0.13), 3.37, z], [0.1, 0.02, 0.16], cap);
      this.sconces.push({ light: sp, mat: cap }); void yaw;
    }
    this.fire = new THREE.PointLight(0xff8a3a, 0.5, 0, 2); this.fire.position.set(-4.4, 0.45, -7); this.fire.castShadow = true; this.fire.shadow.mapSize.set(512, 512); w.add(this.fire);
    this.embers = glow(0xff6a20, 1.5); cbox(w, [-4.8, 0.13, -7.27], [0.3, 0.06, 0.5], this.embers);
    const win = new THREE.RectAreaLight(0x3a5a8a, 0.25, 1.4, 3.4); win.position.set(4.9, 2.7, -4.7); win.lookAt(0, 2.7, -4.7); w.add(win);
    w.add(new THREE.HemisphereLight(0x302018, 0x0a0604, 0.025));
    // the Shush (held poses) and the "sculpture" it pretends to be
    this.shush = await loadAsset('shush'); w.add(this.shush.root);
    this.statue = await loadAsset('shush'); w.add(this.statue.root);
    this.statue.root.position.set(-3.8, 0, -12.4); this.statue.root.rotation.y = Math.PI / 2;
    for (let k = 0; k < 5; k++) this.statue.part(`pose${k}`).visible = k === 0;
    this.portal(1.6, 2.8, [0, -0.3, 0.25], 0, PORTALS.pool!, 'entry');
    this.portal(1.5, 2.4, [2.4, 0, -15.51], 0, PORTALS.library!, 'exit');
  }

  protected update(t: number, _f: Frame) {
    this.kit.part('quietdoor').rotation.y = -1.6 * quietDoor(t);
    const fo = frenchDoors(t), through = t >= seamSwitch(zoneIndex('library'));
    this.kit.part('french0').rotation.y = 1.5 * fo; this.kit.part('french1').rotation.y = -1.5 * fo;
    this.kit.part('french0').visible = this.kit.part('french1').visible = !through;
    this.kit.part('rocker').rotation.x = 0.07 * Math.sin(t * 1.6);
    // lamps die far → near (sorted by z ascending = farthest first)
    { const k = t < CUE.recordEnd + 0.4 ? 1 : t < CUE.recordEnd + 0.5 ? 0.3 : 0; for (const c of this.sconces) { c.light.intensity = 1.1 * k; c.mat.emissiveIntensity = 0.8 * k; } }
    for (const l of this.lamps) { const on = t < l.off ? 1 : t < l.off + 0.05 ? 0.4 : 0; l.light.intensity = 0.38 * on; l.mat.emissiveIntensity = 0.35 * on; l.card.emissiveIntensity = 1.0 * on; }
    const flick = 0.75 + 0.35 * hash(Math.floor(t * 11), 3) + 0.15 * Math.sin(t * 7.1);
    const fireK = t < CUE.lampsOff[5]! ? 1 : 0.18;
    this.fire.intensity = 0.9 * fireK * flick; this.embers.emissiveIntensity = 1.5 * fireK * flick;
    this.statue.root.visible = t < 95.9;
    // the Shush: one held pose at a time, jumping only inside dark gaps
    const h = shushHead(t), pose = t < CUE.shushFlick1 ? 0 : t < CUE.shushFlick2 ? 1 : t < CUE.frenchDoors ? 2 : t < CUE.glassPress - 0.06 ? 3 : 4;
    this.shush.root.visible = t >= 95.9;
    // pose 4 leans its hand-head ~0.9 m forward of its feet: stand it back so the palm meets the glass, not passes through it
    this.shush.root.position.set(h[0], 0, pose === 4 ? -14.56 : h[2]);
    this.shush.root.rotation.y = Math.PI;
    for (let k = 0; k < 5; k++) this.shush.part(`pose${k}`).visible = k === pose;
  }
}
