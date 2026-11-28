// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL zone 1 — PLAYROOM (0:15–0:52): a colossal bright soft play. The music box runs down, the light banks
// die one by one, the climbing frame unfolds and stands (the Playmate: asleep while music plays), and you RUN
// for the fire exit. Final-look pass: Blender kit + creature, area-lit light boxes, haze, worn vinyl.
import * as THREE from 'three';
import { punch } from './lib/scare';
import type { PostOverrides } from '../../engine/scene';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { Frame, SceneCtx } from '../../engine/scene';
import type { GLTFInstance } from '../../engine/gltf';
import { Stage } from './lib/stage';
import { ZoneEye } from './lib/eye';
import { box, canvasTex, cbox, glow, std } from './lib/kit';
import { CUE, EYES, PORTALS, fireDoor, rainbowDoor, zoneIndex } from './film';
import { clamp, hash, lerp, sstep, eased } from './lib/math';
import { starShape } from './lib/torch3';
import { loadAsset, wear } from './lib/mats';
import { deckHeight, posePlaymate } from './lib/playmate';

const HOME: [number, number] = [8, -19];

export default class Playroom extends Stage {
  protected override post(t: number): PostOverrides {
    const hit = t - CUE.slam, land = t - CUE.slamLand;
    if (hit > 0 && hit < 0.6) { const e = Math.exp(-hit * 9); return { flash: 0.22 * e, shake: [14 * e * Math.sin(hit * 90), 9 * e * Math.cos(hit * 77)], zoom: 1 + 0.06 * e, ca: 2 + 6 * e }; }
    if (land > 0 && land < 1.4) { const k = land < 0.1 ? 1 : Math.max(0, 1 - (land - 0.1) / 0.9) ** 1.5; return { fade: 0.97 * k, ca: 2 + 5 * k, shake: [6 * Math.exp(-land * 8) * Math.sin(land * 60), 0] }; }
    return punch(t, [[41.0, 0.9], [CUE.sprint + 1.7, 0.6]]);
  }
  readonly zone = 'playroom' as const;
  /** thumbnail mode: one composed frame (the creature reared over you), the rule painted on the wall */
  private thumb = false; private thumbOpts: ThumbOpts = {}; private banner?: THREE.Mesh; private bannerLight?: THREE.PointLight;
  constructor(ctx: SceneCtx) {
    super(ctx);
    const th = ctx.params?.thumb as ThumbOpts | undefined;
    if (th) {
      this.thumb = true; this.thumbOpts = th;
      const ts = th.t ?? 41.0, cam = th.cam ?? [-3.0, 0.95, -5.5];
      this.tw = () => ts;
      this.hookEye = new ZoneEye({ id: 'thumb', t0: 0, t1: 1000, route: [[cam[0], cam[2]], [cam[0], cam[2] - 0.001]], move: [[0, 0], [1000, 0]], height: [[0, cam[1]], [1000, cam[1]]],
        fov: [[0, th.fov ?? 62], [1000, th.fov ?? 62]], fear: [[0, 0], [1000, 0]], bob: [[0, 0], [1000, 0]], gaze: [{ t: 0, at: th.at ?? [4.5, 4.6, -14.0] }] });
    }
  }
  private banks: { area: THREE.RectAreaLight[]; mats: THREE.MeshStandardMaterial[]; t: number }[] = [];
  private sun!: THREE.DirectionalLight; private hemi!: THREE.HemisphereLight;
  private kit!: GLTFInstance; private mate!: GLTFInstance; private bulbs!: THREE.PointLight; private bulbMats: THREE.MeshStandardMaterial[] = [];
  private mobile!: THREE.Group; private feet: THREE.Mesh[] = []; private ball!: THREE.Mesh; private horse2Yaw0 = 0; private burst!: THREE.InstancedMesh;

  protected async build() {
    RectAreaLightUniformsLib.init();
    const w = this.world;
    this.beam.haze = { density: 0.035, noise: 0.7, drift: [0.02, 0.01, 0.03], scale: 0.6, g: 0.25 };
    this.kit = await loadAsset('playroom_kit'); w.add(this.kit.root);
    this.horse2Yaw0 = this.kit.part('horse2').rotation.y;
    this.mate = await loadAsset('playmate'); w.add(this.mate.root);
    // no teeth: the crawl-tunnel mouth is an empty, dark, padded hole
    this.mate.root.traverse((o) => { if (/^spikes_/.test(o.name)) o.visible = false; });
    this.kit.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.Material).name === 'bulb') this.bulbMats.push(m.material as THREE.MeshStandardMaterial);
      if (m.isMesh && m.name.startsWith('pillar')) m.visible = false;
    });
    // shell: EVA puzzle-mat floor, painted walls with padded skirting, ceiling with trusses and light boxes
    const floorMat = wear(new THREE.MeshStandardMaterial({ map: floorTiles(), roughness: 0.75 }), { scuff: 0.3, mottle: 0.08, scale: 0.8, grime: 0 });
    box(w, [-21, -0.1, -33], [21, 0, 1], floorMat, 'playroom.floor');
    box(w, [-21, 14, -33], [21, 14.2, 1], std(0x9ea2a6, 0.8), 'playroom.ceiling');
    const wallMat = wear(std(0xe9e4d6, 0.85), { mottle: 0.06, scuff: 0.1, grime: 0 });
    box(w, [-21.2, 0, -33], [-21, 14, -15.6], wallMat); box(w, [-21.2, 0, -14.4], [-21, 14, 1], wallMat); box(w, [-21.2, 2.3, -15.6], [-21, 14, -14.4], wallMat);
    box(w, [21, 0, -33], [21.2, 14, 1], wallMat); box(w, [-21, 0, -33.2], [21, 14, -33], wallMat);
    box(w, [-21, 0, -0.2], [-0.4, 14, 0], wallMat); box(w, [0.4, 0, -0.2], [21, 14, 0], wallMat); box(w, [-0.4, 1.25, -0.2], [0.4, 14, 0], wallMat);
    const pad = wear(new THREE.MeshPhysicalMaterial({ color: 0x1c3fb0, roughness: 0.45, clearcoat: 0.3 }), { scuff: 0.3, grime: 0 });
    const padR = wear(new THREE.MeshPhysicalMaterial({ color: 0xc4301e, roughness: 0.45, clearcoat: 0.3 }), { scuff: 0.3, grime: 0, seed: 3 });
    for (let x = -20; x < 20; x += 1.25) cbox(w, [x + 0.62, 0.62, -32.9], [1.2, 1.2, 0.16], (Math.round(x / 1.25) & 1) ? pad : padR);
    for (let z = -32; z < -1; z += 1.25) if (z < -16.2 || z > -13.9) cbox(w, [-20.9, 0.62, z + 0.62], [0.16, 1.2, 1.2], (Math.round(z / 1.25) & 1) ? pad : padR);
    const truss = std(0x50555c, 0.5, 0.6);
    for (let x = -18; x <= 18; x += 6) box(w, [x - 0.12, 13.2, -33], [x + 0.12, 13.5, 0], truss);
    // light banks: 4 rows of boxes, each row 2 area lights (die far → near)
    [-28, -20, -12, -4].forEach((z, bi) => {
      const area: THREE.RectAreaLight[] = [], mats: THREE.MeshStandardMaterial[] = [];
      for (const x of [-15, -5, 5, 15]) { const m = glow(0xfff6e8, 6); mats.push(m); cbox(w, [x, 13.1, z], [5, 0.1, 2.5], m); }
      for (const x of [-10, 10]) { const a = new THREE.RectAreaLight(0xfff2e2, 7, 14, 3); a.position.set(x, 13.0, z); a.lookAt(x, 0, z); w.add(a); area.push(a); }
      this.banks.push({ area, mats, t: CUE.banks[3 - bi]! });
    });
    this.sun = new THREE.DirectionalLight(0xfff4e6, 1.0); this.sun.position.set(-4, 30, -8); this.sun.target.position.set(0, 0, -15);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.radius = 6; this.sun.shadow.bias = -0.0005;
    Object.assign(this.sun.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 5, far: 60 }); w.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xfff8f0, 0x7080b0, 0.55); w.add(this.hemi);
    // ball pit: glossy balls in two settled layers + a spill on the floor
    const n = 9000, ballGeo = new THREE.SphereGeometry(0.036, 12, 8);
    const balls = new THREE.InstancedMesh(ballGeo, new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2 }), n);
    const cols = [0xd8301e, 0x1f4fd0, 0xf2b814, 0x22a040, 0xf07a1a, 0x8a3ab0].map((c) => new THREE.Color(c));
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const spill = i > 8400, x = spill ? -2.0 + 2.6 * hash(i, 1) : -9.95 + 7.9 * hash(i, 1), z = spill ? -9.6 - 3 * hash(i, 2) : -14.95 + 5.9 * hash(i, 2);
      const y = spill ? 0.036 : 0.5 + 0.06 * hash(i, 3) + (i % 2) * 0.05;
      m4.makeTranslation(x, y, z); balls.setMatrixAt(i, m4); balls.setColorAt(i, cols[Math.floor(hash(i, 4) * cols.length)]!);
    }
    balls.castShadow = balls.receiveShadow = true; w.add(balls);
    box(w, [-10, 0, -15], [-2, 0.48, -9], std(0x203060, 0.9));
    // carousel bulbs light (in the dark they are the only warm light), height chart pillar (UV'd), drawings, torches
    this.bulbs = new THREE.PointLight(0xffc070, 0, 0, 2); this.bulbs.position.set(5.5, 3.0, -6.2); w.add(this.bulbs);
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 14, 32), wear(new THREE.MeshPhysicalMaterial({ map: heightChart(), roughness: 0.45, clearcoat: 0.2 }), { scuff: 0.25, grime: 0 }));
    pil.position.set(1.6, 7, -7); pil.rotation.y = Math.PI * 0.9; pil.castShadow = pil.receiveShadow = true; w.add(pil);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.29), new THREE.MeshStandardMaterial({ map: drawingTex(i), roughness: 0.9 }));
      m.position.set(-3.489, 1.3 + (i % 2) * 0.32, -1.32 - Math.floor(i / 2) * 0.44); m.rotation.y = Math.PI / 2; m.rotation.z = (hash(i, 6) - 0.5) * 0.12; w.add(m);
    }
    // the partition: a painted mural band (hills, clouds, a sun with a face) and the LOST PROPERTY sign over the torch shelves
    const mural = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.3), new THREE.MeshStandardMaterial({ map: muralTex(), roughness: 0.8 }));
    mural.position.set(-3.487, 1.94, -3.5); mural.rotation.y = Math.PI / 2; w.add(mural);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.22), new THREE.MeshStandardMaterial({ map: signTex('LOST PROPERTY'), roughness: 0.6 }));
    sign.position.set(-3.486, 1.56, -4.5); sign.rotation.y = Math.PI / 2; w.add(sign);
    for (let k = 0; k < 7; k++) {
      cbox(w, [-3.47, 0.97, -1.29 - k * 0.333], [0.05, 0.03, 0.03], std(0xd8a848, 0.3, 0.9));
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.07), new THREE.MeshStandardMaterial({ map: signTex(['MIA', 'OLLIE', 'JAY', 'AVA', 'SAM', 'ZOE', 'YOU'][k]!, '#2456d6'), roughness: 0.7 }));
      tag.position.set(-3.488, 1.04, -1.29 - k * 0.333); tag.rotation.y = Math.PI / 2; w.add(tag);
    }
    const tmetal = std(0x8c8f94, 0.4, 0.8), star = std(0xffc81e, 0.45);
    for (let i = 0; i < 21; i++) {
      const tg = new THREE.Group(); tg.position.set(-3.28 + (hash(i, 9) - 0.5) * 0.08, 0.6 + (i % 3) * 0.32, -3.75 - Math.floor(i / 3) * 0.24); tg.rotation.y = (hash(i, 7) - 0.5) * 0.7; w.add(tg);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.22, 12), tmetal); b.rotation.z = Math.PI / 2; b.castShadow = true; tg.add(b);
      const s = new THREE.Mesh(starShape(0.016, 0.007), star); s.position.set(0, 0.0175, 0); s.rotation.x = -Math.PI / 2; tg.add(s);
    }
    for (let i = 0; i < 14; i++) cbox(w, [-3.32, 0.07 + Math.floor(i / 7) * 0.32, -1.3 - (i % 7) * 0.33 + 0.06], [0.14, 0.07, 0.07], std([0xd8301e, 0x1f4fd0, 0x404040, 0xeeeeee][i % 4]!, 0.7));
    // EXIT signs (over the fire door, and one on the east wall that back-lights the Playmate in the dark)
    cbox(w, [-20.95, 2.6, -15.0], [0.1, 0.3, 0.8], glow(0x1fd36b, 2.2), 'playroom.exitsign');
    cbox(w, [20.95, 2.9, -20.0], [0.1, 0.3, 0.8], glow(0x1fd36b, 2.2));
    // emergency light box on the east wall: a green wash that silhouettes the Playmate once the banks die
    // (placed on the north wall, on the line from the cloakroom to the Playmate, so it stands black against green)
    const em = new THREE.RectAreaLight(0x2fe07a, 0.9, 7, 3); em.position.set(12.5, 4.6, -32.8); em.lookAt(12.5, 4.6, 0); w.add(em);
    cbox(w, [12.5, 4.6, -32.92], [1.4, 0.35, 0.08], glow(0xc8ffd8, 2.0));
    cbox(w, [12.5, 6.2, -32.9], [0.9, 0.3, 0.1], glow(0x1fd36b, 2.2));
    const e1 = new THREE.PointLight(0x1fd36b, 0.07, 0, 2); e1.position.set(-20.5, 2.55, -15); const e2 = new THREE.PointLight(0x1fd36b, 1.6, 0, 2); e2.position.set(20.4, 2.9, -20); w.add(e1, e2);
    // hanging mobile on the chase path
    this.mobile = new THREE.Group(); this.mobile.position.set(-9.5, 4.4, -9.2); w.add(this.mobile);
    cbox(this.mobile, [0, 1.2, 0], [0.01, 2.4, 0.01], std(0x222222, 0.6));
    for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(starShape(0.14, 0.06), std(i % 2 ? 0xf2b814 : 0xe8e2d4, 0.4, 0.2, { side: THREE.DoubleSide })); s.position.set(Math.cos(i) * 0.45, -0.3 - 0.12 * i, Math.sin(i) * 0.45); s.castShadow = true; this.mobile.add(s); }
    // one ball climbs out of the pit by itself and rolls to your feet (something is in there)
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xd8301e, roughness: 0.25, clearcoat: 0.8 }));
    this.ball.castShadow = true; w.add(this.ball);
    // the slam bursts the ball pit: a few hundred balls thrown into the air where the trunk comes down
    { const cols = [0xd8301e, 0x2456d6, 0xf6c21c, 0x2fa84f, 0xe8e2d8]; this.burst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 12, 8), new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.8 }), 260);
      for (let i = 0; i < 260; i++) this.burst.setColorAt(i, new THREE.Color(cols[i % 5]!)); this.burst.frustumCulled = false; this.burst.castShadow = true; this.burst.visible = false; w.add(this.burst); }
    // contact shadows (soft occlusion blobs) where everything meets the mats: no prop floats
    const blobTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, color: 0x000000, opacity: 1 });
    const blob = (x: number, z: number, rx: number, rz: number, o = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), o === 1 ? blobMat : blobMat.clone()); if (o !== 1) (m.material as THREE.MeshBasicMaterial).opacity = o; m.rotation.x = -Math.PI / 2; m.position.set(x, 0.005, z); w.add(m); return m; };
    blob(5.5, -6.2, 2.9, 2.9, 0.8); blob(1.6, -7, 0.75, 0.75); blob(10, -12, 2.1, 2.1, 0.6);
    for (let i = 0; i <= 4; i++) for (let k = 0; k <= 2; k++) blob(11 + i * 2, -5 - k * 2, 0.45, 0.45, 0.8);
    for (let i = 0; i <= 3; i++) for (let k = 0; k <= 2; k++) blob(-18 + i * 2, -24 - k * 2, 0.45, 0.45, 0.8);
    blob(-6, -12, 4.6, 3.4, 0.55); blob(-3.45, -3.5, 0.45, 2.9, 0.6); blob(-5, -21, 1.8, 1.0, 0.6);
    this.feet = Array.from({ length: 6 }, () => blob(0, 0, 0.7, 0.7, 0.9));
    // the hall's walls: faded mural high on the east wall, rules signs, vents, acoustic baffles under the trusses
    if (this.thumb) {
      // the rule, painted across the back wall in children's poster paint (it runs where it was painted too thick)
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(17, 4.25), new THREE.MeshStandardMaterial({ map: ruleTex(), transparent: true, roughness: 0.85 }));
      const th = this.thumbOpts; sign.position.set(...(th.sign ?? [3.5, 8.6, -32.95])); sign.scale.setScalar(th.signScale ?? 1); w.add(sign);
      if (th.bannerAt) {   // hung as a party banner on two cords from the trusses: a sagging, painted bedsheet
        const geo = new THREE.PlaneGeometry(10, 5, 20, 10), pa = geo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) / 5; pa.setY(i, pa.getY(i) - 0.35 * (1 - x * x)); pa.setZ(i, 0.18 * Math.sin(x * 3.1) * (0.5 - pa.getY(i) / 5)); }
        geo.computeVertexNormals(); sign.geometry = geo;
        sign.material = new THREE.MeshStandardMaterial({ map: ruleTex('#e9e2d0', true), roughness: 0.9, side: THREE.DoubleSide });
        const cord = std(0x222222, 0.8);
        for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 30, 6), cord); c.position.set(sx * 4.8, 2.45 + 15, 0); sign.add(c); }
        this.banner = sign; this.bannerLight = new THREE.PointLight(0xd8ffd8, th.signLight ?? 3, 7, 2); w.add(this.bannerLight);
      }
      // the wall is lit by the emergency light below it (green), so the paint reads
      const wash = new THREE.SpotLight(0x9dffb4, th.signLight ?? 2.5, 30, 0.7, 0.6, 1.5); wash.position.set(sign.position.x, 1.0, -26); wash.target.position.set(sign.position.x, sign.position.y, -33); w.add(wash, wash.target);
    }
    const hallMural = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.4), new THREE.MeshStandardMaterial({ map: bigMural(), roughness: 0.9 }));
    hallMural.position.set(20.98, 6.4, -15); hallMural.rotation.y = -Math.PI / 2; w.add(hallMural);
    const signs: [string, number, number, number, number][] = [['PLEASE SUPERVISE YOUR CHILDREN AT ALL TIMES', 0, 3.4, -32.98, 0], ['NO SHOES ON THE EQUIPMENT', -20.98, 2.2, -24, Math.PI / 2], ['MAX HEIGHT 1.4 M', 14, 2.0, -0.02 - 0.2, Math.PI]];
    for (const [txt, x, y, z, ry] of signs) { const m = new THREE.Mesh(new THREE.PlaneGeometry(txt.length * 0.12, 0.34), new THREE.MeshStandardMaterial({ map: signTex(txt, '#2456d6'), roughness: 0.6 })); m.position.set(x, y, z); m.rotation.y = ry; w.add(m); }
    for (const [x, z, ry] of [[-20.97, -8, Math.PI / 2], [-20.97, -28, Math.PI / 2], [20.97, -26, -Math.PI / 2], [6, -32.97, 0], [-12, -32.97, 0]] as [number, number, number][]) {
      const v = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5), new THREE.MeshStandardMaterial({ map: ventTex(), roughness: 0.6, metalness: 0.4 })); v.position.set(x, 10.5, z); v.rotation.y = ry; w.add(v);
    }
    for (let i = 0; i < 10; i++) { const x = -16 + (i % 5) * 8, z = -6 - Math.floor(i / 5) * 14; cbox(w, [x, 11.6, z], [2.4, 1.0, 0.06], std(0xd8d4c8, 0.9)); cbox(w, [x - 1.0, 12.6, z], [0.01, 1.0, 0.01], std(0x333333, 0.5)); cbox(w, [x + 1.0, 12.6, z], [0.01, 1.0, 0.01], std(0x333333, 0.5)); }
    // portals: rainbow door (entry, from the margin), fire door (exit, to the pool corridor)
    this.portal(1.4, 2.0, [0, -0.3, 0.25], 0, PORTALS.margin!, 'entry');
    this.portal(1.2, 2.3, [-21.01, 0, -15.0], 90, PORTALS.playroom!, 'exit');
    w.add(new THREE.AmbientLight(0x202838, 0.015));
  }

  protected update(t: number, _f: Frame) {
    let lit = 0;
    for (const b of this.banks) {
      const on = t < b.t ? 1 : t < b.t + 0.06 ? 0.35 : t < b.t + 0.1 ? 0.8 : 0;
      b.area.forEach((a) => (a.intensity = 7 * on)); b.mats.forEach((m) => (m.emissiveIntensity = 6 * on)); lit += on / 4;
    }
    this.sun.intensity = 1.0 * lit; this.hemi.intensity = 0.55 * lit;
    const dark = t > CUE.banks[0]! ? 1 : 0;
    this.bulbs.intensity = 0.35 * dark; this.bulbMats.forEach((m) => (m.emissiveIntensity = 2.5 + 2 * dark));
    if (this.banner && this.thumbOpts.bannerAt) {   // hang it where the frame wants it: a point on screen, a distance away, facing you
      const [nx, ny, dist] = this.thumbOpts.bannerAt, c = this.cam.position, v = new THREE.Vector3(nx, ny, 0.5).unproject(this.cam).sub(c).normalize();
      this.banner.position.copy(c).addScaledVector(v, dist); this.banner.lookAt(c.x, this.banner.position.y, c.z);
      this.bannerLight!.position.copy(this.banner.position).addScaledVector(v, -2.2).add(new THREE.Vector3(0, -1.2, 0));   // the emergency light's spill on the sheet
    }
    { const p = ballAt(t); this.ball.position.set(p[0], p[1], p[2]); this.ball.rotation.set(p[3], 0, p[3] * 0.4); }
    // carousel: turns while the music box plays, slows (running down) and stops
    const car = this.kit.part('carousel'), ang = carouselAngle(t);
    car.rotation.y = ang;
    for (let i = 0; i < 6; i++) this.kit.part(`horse${i}`).position.y = 0.3 + 0.12 * Math.sin(ang * 3 + i * 1.05);
    // one horse turns on its pole to look at you as it goes round
    this.kit.part('horse2').rotation.y = this.horse2Yaw0 + 1.9 * sstep(32.4, 33.4, t);
    this.kit.part('firedoor').rotation.y = 1.7 * fireDoor(t);
    this.kit.part('rainbowdoor').rotation.y = -1.6 * rainbowDoor(t);
    // the Playmate: folded frame breathing with the music → unfold → stand → chase
    const stand = sstep(CUE.unfold, CUE.standUp, t);
    const breathe = (t < CUE.musicboxStop ? 1 : 0.3) * 0.06 * Math.sin(t * 1.35) * (1 - stand);
    const { pos, yaw, walk, lunge, pause, slam } = mateMotion(t);
    posePlaymate(this.mate, stand, walk, lunge, t * 2.1 * (1 - pause), pause, slam);
    this.mate.root.position.set(pos[0], deckHeight(stand, breathe), pos[1]);
    this.mate.root.rotation.y = yaw;
    // its feet's contact shadows follow the feet
    { const v = new THREE.Vector3(); this.mate.root.updateMatrixWorld(true);
      for (let i = 0; i < 6; i++) { v.set(0, -3.66, 0); this.mate.part(`knee${i}`).localToWorld(v); const f = this.feet[i]!; f.position.set(v.x, 0.006, v.z); (f.material as THREE.MeshBasicMaterial).opacity = 0.9 * Math.max(0, 1 - Math.max(0, v.y) / 1.2); } }
    for (let i = 0; i < 6; i++) { const b = this.mate.part(`bag${i}`); b.rotation.x = Math.sin(t * 2.4 + i) * 0.25 * stand; b.rotation.y = Math.cos(t * 2.1 + i) * 0.2 * stand; }
    // balls: launched from the strike point (just behind you, at the pit's edge), one bounce, then lying where they fell
    { const d = t - CUE.slam; this.burst.visible = d > 0 && d < 30; if (this.burst.visible) {
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
        for (let i = 0; i < 260; i++) {
          const a = hash(i, 31) * Math.PI * 2, sp = 1.0 + 3.5 * hash(i, 32), vy = 4.0 + 5.0 * hash(i, 33), x0 = -2.4 - 1.6 * hash(i, 34), z0 = -9.4 - 1.4 * hash(i, 35);   // out of the pit's corner, where the trunk hits
          const tf = (vy + Math.sqrt(vy * vy + 2 * 9.81 * 0.5)) / 9.81, tt = Math.min(d, tf), y1 = 0.5 + vy * tt - 4.9 * tt * tt;
          let x = x0 + Math.cos(a) * sp * tt, z = z0 + Math.sin(a) * sp * tt, y = Math.max(0.036, y1);
          if (d > tf) { const b2 = Math.min(d - tf, 0.5); x += Math.cos(a) * sp * 0.3 * b2; z += Math.sin(a) * sp * 0.3 * b2; y = 0.036 + Math.max(0, 0.15 * vy * b2 - 4.9 * b2 * b2); }   // one small bounce
          m4.compose(new THREE.Vector3(x, y, z), q, one); this.burst.setMatrixAt(i, m4);
        }
        this.burst.instanceMatrix.needsUpdate = true; } }
    // mobile: tinkles when the head clips it
    const sw = t > CUE.mobile ? Math.exp(-(t - CUE.mobile) * 1.2) : 0;
    this.mobile.rotation.y = t * 0.15 + sw * Math.sin((t - CUE.mobile) * 9) * 0.9;
    this.mobile.rotation.z = sw * 0.35 * Math.sin((t - CUE.mobile) * 6);
  }
}

/** The ball's path: sitting on the pit's surface, it hops the wall at 28.5, drops, rolls to your feet and stops by 30.1. */
export function ballAt(t: number): [number, number, number, number] {
  const a: [number, number, number] = [-2.25, 0.56, -9.35], wall: [number, number, number] = [-1.95, 0.84, -9.1], land: [number, number, number] = [-1.7, 0.036, -8.75], end: [number, number, number] = [-0.95, 0.036, -6.75];
  if (t < 28.5) return [...a, 0];
  if (t < 28.8) { const u = (t - 28.5) / 0.3; return [lerp(a[0], wall[0], u), lerp(a[1], wall[1], u) + 0.08 * Math.sin(Math.PI * u), lerp(a[2], wall[2], u), u * 3]; }
  if (t < 29.1) { const u = (t - 28.8) / 0.3; return [lerp(wall[0], land[0], u), Math.max(0.036, wall[1] - 9.81 * 0.5 * (u * 0.3) ** 2 * 9), lerp(wall[2], land[2], u), 3 + u * 3]; }
  const u = 1 - Math.pow(1 - clamp((t - 29.1) / 1.0), 2.2);
  const bounce = t < 29.35 ? 0.05 * Math.sin(Math.PI * (t - 29.1) / 0.25) : 0;
  return [lerp(land[0], end[0], u), 0.036 + bounce, lerp(land[2], end[2], u), 6 + u * 40];
}

/** Carousel angle: steady while the music box plays, slows to a stop as it runs down. */
export function carouselAngle(t: number) {
  const w0 = 0.55, a = CUE.musicboxSlow, b = CUE.musicboxStop;
  if (t < a) return w0 * t;
  const u = clamp((t - a) / (b - a));
  return w0 * a + w0 * (b - a) * (u - (u * u) / 2);
}

/** The Playmate's body motion: home → turn to you → chase along your route (lagging), lulled by the mobile. */
export function mateMotion(t: number) {
  const e = EYES[zoneIndex('playroom')]!;
  const sP = e.move.at(Math.min(t, 49.6));
  // gap behind the player (m along the route, measured at the head; the deck sits ~7 m behind the head)
  // its head along your route: it lunges in and its trunk comes down where you were (12.0), recovers, then hunts you to the door
  const sHead = t < 41.3 ? Math.max(0, sP - 13) : Math.max(0, eased([[41.3, sP - 13], [42.6, 12.0], [44.2, 12.3], [45.0, 13.6], [46.3, 19.4], [47.3, 24.4], [48.3, 29.4], [48.9, 34.6], [49.6, 36]], t));
  const sDeck = Math.max(0, sHead - 7.0);
  const [dx, dz] = e.route.at(sDeck), hd = e.route.heading(sDeck);
  const chase = sstep(CUE.standUp + 0.5, CUE.standUp + 2.0, t);
  const toward = Math.atan2(-(dx - HOME[0]), -(dz - HOME[1])) + Math.PI / 2;
  // it swings wide of the ball pit (your path runs half a metre from the pit wall; its legs splay ~3 m)
  const pitSide = sstep(-1.2, -2.6, dx) * sstep(-11.8, -10.2, dx);
  const pos: [number, number] = [lerp(HOME[0], dx, chase), lerp(HOME[1], dz + 2.2 * pitSide, chase)];
  // reveal: it unfolds in profile (legs, neck, head all readable against the green), then turns its head on you
  const profile = toward - Math.PI / 2;
  const facing = lerp(lerp(Math.PI * 0.85, profile, sstep(CUE.unfold, CUE.unfold + 1.0, t)), toward, sstep(CUE.standUp - 0.2, CUE.standUp + 0.6, t));
  const yaw = lerp(facing, hd + Math.PI / 2, chase);
  const travelled = Math.hypot(pos[0] - HOME[0], pos[1] - HOME[1]);
  // the slam: the trunk rears up and back (wind-up), then crashes down to the floor beside you, then lifts out of the wreck
  const slam = -sstep(CUE.slamWind, CUE.slam - 0.12, t) * (1 - sstep(CUE.slam - 0.12, CUE.slam - 0.02, t)) + sstep(CUE.slam - 0.12, CUE.slam, t) * (1 - sstep(CUE.slam + 0.9, CUE.getUp + 0.4, t));
  return { pos, yaw, walk: travelled / 3.2, lunge: sstep(47.6, 48.9, t) * (1 - sstep(49.7, 50.2, t)), pause: 0, slam };
}

function floorTiles() {
  const t = canvasTex(512, 512, (g) => {
    const c = ['#2456d6', '#e8402a', '#f6c21c', '#2fa84f'];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = c[(i + 2 * j) % 4]!; g.fillRect(i * 256, j * 256, 256, 256);
      g.fillStyle = 'rgba(255,255,255,0.05)'; for (let k = 0; k < 400; k++) g.fillRect(i * 256 + hash(k, i, j) * 256, j * 256 + hash(k, j, i) * 256, 2, 2);
    }
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3;
    for (let k = 0; k <= 2; k++) { g.beginPath(); for (let s = 0; s <= 512; s += 4) { const tooth = Math.sin(s / 512 * Math.PI * 8) > 0.5 ? 8 : 0; g.lineTo(s, k * 256 + tooth); } g.stroke(); g.beginPath(); for (let s = 0; s <= 512; s += 4) { const tooth = Math.sin(s / 512 * Math.PI * 8) > 0.5 ? 8 : 0; g.lineTo(k * 256 + tooth, s); } g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(21, 17);
  return t;
}
function drawingTex(i: number) {
  return canvasTex(256, 192, (g) => {
    g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, 256, 192);
    const j = (k: number) => (hash(i, k) - 0.5) * 10;
    g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#5a3a2a'; g.beginPath(); g.moveTo(70 + j(1), 150); g.lineTo(70 + j(2), 92); g.lineTo(128 + j(3), 48 + j(4)); g.lineTo(186 + j(5), 92); g.lineTo(186 + j(6), 150); g.closePath(); g.stroke();
    g.fillStyle = '#c0281e'; g.fillRect(116 + j(7), 110, 24, 40); g.fillStyle = '#f0c030'; g.fillRect(82 + j(8), 98, 24, 22);
    g.strokeStyle = '#3a6a2a'; g.beginPath(); g.moveTo(10, 152); g.lineTo(246, 154); g.stroke();
    if (i % 3 === 0) { g.strokeStyle = '#202020'; g.lineWidth = 4; g.beginPath(); g.arc(40, 120, 7, 0, 7); g.moveTo(40, 127); g.lineTo(40, 150); g.stroke(); g.strokeStyle = '#f0c020'; g.beginPath(); g.moveTo(44, 136); g.lineTo(70, 128); g.lineTo(70, 146); g.closePath(); g.stroke(); }
  });
}
function heightChart() {
  return canvasTex(128, 2048, (g) => {
    g.fillStyle = '#efe9da'; g.fillRect(0, 0, 128, 2048);
    const px = 2048 / 14;
    for (let cm = 0; cm <= 420; cm += 10) { const y = 2048 - (cm / 100) * px; g.fillStyle = cm % 50 ? '#e8402a' : '#2456d6'; g.fillRect(0, y - 2, cm % 50 ? 40 : 80, 4); }
    g.fillStyle = '#202020'; g.fillRect(0, 2048 - 3.9 * px - 3, 112, 7);
    for (let k = 0; k < 9; k++) { const y = 2048 - (0.8 + 0.12 * k) * px; g.fillStyle = '#303030'; g.fillRect(0, y, 60 + 8 * (k % 3), 3); }
  });
}
function muralTex() {
  return canvasTex(1024, 104, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 104); sky.addColorStop(0, '#8fd0f0'); sky.addColorStop(1, '#d8f0ff'); g.fillStyle = sky; g.fillRect(0, 0, 1024, 104);
    for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? '#5fbf4a' : '#3fa83a'; g.beginPath(); g.ellipse(60 + k * 120, 120, 110, 55, 0, 0, Math.PI * 2); g.fill(); }
    for (let k = 0; k < 6; k++) { g.fillStyle = '#ffffff'; for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(90 + k * 170 + j * 18, 28 + (j % 2) * 6, 14, 0, 7); g.fill(); } }
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(930, 34, 22, 0, 7); g.fill(); g.fillStyle = '#2a2a2a'; g.fillRect(921, 28, 4, 4); g.fillRect(935, 28, 4, 4); g.fillRect(924, 40, 12, 2);
  });
}
function signTex(text: string, color = '#c0281e') {
  return canvasTex(512, 88, (g) => { g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, 512, 88); g.fillStyle = color; g.font = '900 56px Archivo, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 46); });
}
function bigMural() {
  return canvasTex(1024, 320, (g) => {
    g.fillStyle = '#d8d0b8'; g.fillRect(0, 0, 1024, 320);
    const cols = ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#2980b9', '#8e44ad'];
    cols.forEach((c, i) => { g.strokeStyle = c; g.globalAlpha = 0.45; g.lineWidth = 26; g.beginPath(); g.arc(300, 330, 260 - i * 26, Math.PI, 0); g.stroke(); });
    g.globalAlpha = 0.5; g.fillStyle = '#5fa04a'; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(80 + k * 160, 340, 140, 70, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#f4d03f'; g.beginPath(); g.arc(860, 80, 46, 0, 7); g.fill();
    g.globalAlpha = 0.35; g.fillStyle = '#8a7a60'; for (let k = 0; k < 900; k++) g.fillRect((k * 97.3) % 1024, (k * 53.7) % 320, 2 + (k % 5), 1);   // flaking paint
    g.globalAlpha = 1;
  });
}
function ventTex() {
  return canvasTex(256, 112, (g) => { g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, 256, 112); g.fillStyle = '#2a2e32'; for (let y = 10; y < 104; y += 12) g.fillRect(10, y, 236, 6); g.strokeStyle = '#6a6e72'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 108); });
}
type ThumbOpts = { t?: number; cam?: [number, number, number]; at?: [number, number, number]; fov?: number; sign?: [number, number, number]; signScale?: number; signLight?: number; bannerAt?: [number, number, number] };
function ruleTex(cloth?: string, twoLines = false) {
  const H = twoLines ? 1024 : 512;
  return canvasTex(2048, H, (g) => {
    g.clearRect(0, 0, 2048, H);
    if (cloth) { g.fillStyle = cloth; g.fillRect(0, 0, 2048, H); g.fillStyle = 'rgba(120,100,80,0.12)'; for (let k = 0; k < 4000; k++) g.fillRect((k * 131.7) % 2048, (k * 71.3) % H, 3, 1); }
    g.font = `900 ${twoLines ? 262 : 230}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = twoLines ? ["DON'T LET THE", 'MUSIC STOP'] : ["DON'T LET THE MUSIC STOP"];
    const ys = twoLines ? [300, 690] : [220];
    g.lineJoin = 'round';
    lines.forEach((w, k) => { g.lineWidth = 30; g.strokeStyle = '#1a0d08'; g.strokeText(w, 1024, ys[k]!); g.fillStyle = '#d8231c'; g.fillText(w, 1024, ys[k]!); });
    // paint runs from the bottom of the letters
    g.fillStyle = '#b81c16';
    for (const yb of ys.map((y) => y + (twoLines ? 130 : 80))) for (let k = 0; k < 40; k++) { const x = 160 + (k * 397.3 + yb) % 1720, len = 30 + 150 * (((k * 0.618 + yb * 0.001) % 1) ** 2), wdt = 8 + 8 * ((k * 0.37) % 1); g.beginPath(); g.roundRect(x, yb, wdt, len, wdt / 2); g.fill(); g.beginPath(); g.arc(x + wdt / 2, yb + len, wdt * 0.8, 0, 7); g.fill(); }
  });
}
