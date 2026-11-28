// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL zone 5 — SNOWFIELD (2:24–2:40): silent indoor snow under a dead warehouse ceiling. Footprints like
// yours lead out and stop. The crust creaks hollow, cracks, and you FALL. No creature (grammar break).
// Grey-box pass: real camera rig and timing, blocking geometry only.
import * as THREE from 'three';
import type { Frame } from '../../engine/scene';
import { Stage } from './lib/stage';
import { box, canvasTex, cbox, hingedDoor, std } from './lib/kit';
import { CUE, PORTALS, gardenDoor } from './film';
import { hash, sstep } from './lib/math';

const HOLE: [number, number] = [-0.6, -6.9];

export default class Snow extends Stage {
  readonly zone = 'snow' as const;
  private garden!: THREE.Group; private flakes!: THREE.InstancedMesh; private crust!: THREE.Group; private cracks!: THREE.Mesh;
  private flakeSeed: Float32Array = new Float32Array(0); private debris!: THREE.InstancedMesh; private groundFull!: THREE.Mesh; private groundHoled!: THREE.Mesh; private holeWall!: THREE.Mesh;

  protected build() {
    const w = this.world, snow = std(0xeef3f8, 0.62);
    this.beam.haze = { density: 0.03, noise: 0.6, drift: [0.0, -0.05, 0.0], scale: 1.4, g: 0.4 };
    // snow glitter: tiny view-dependent sparkles where light lands (ice crystals)
    snow.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vSW;`).replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vSW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSW;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          { vec3 c = floor(vSW * 90.0); float h = fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
            float v = fract(h * 7.0 + dot(normalize(cameraPosition - vSW), vec3(3.1, 1.7, 2.3)) * 2.0); roughnessFactor = (h > 0.985 && v > 0.8) ? 0.1 : roughnessFactor; }`);
    };
    snow.customProgramCacheKey = () => 'lullsnow';
    // ground with a hole where the crust breaks (the crust disc covers it until the fall)
    const rg = new THREE.RingGeometry(1.6, 90, 160, 60), pa = rg.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), r = Math.hypot(x, y);
      const drift = (0.18 * Math.sin(x * 0.21 + Math.sin(y * 0.13)) + 0.1 * Math.sin(y * 0.37 + x * 0.11) + 0.04 * Math.sin(x * 1.3) * Math.sin(y * 1.7)) * Math.min(1, Math.max(0, (r - 2.2) / 3));
      pa.setZ(i, drift); }
    rg.computeVertexNormals();
    const ground = new THREE.Mesh(rg, snow); (snow as THREE.MeshStandardMaterial).side = THREE.DoubleSide; ground.rotation.x = -Math.PI / 2; ground.position.set(HOLE[0], 0, HOLE[1]); ground.receiveShadow = true; w.add(ground);
    // until it breaks there is no seam at all: an unbroken field (same drifts, flat where the hole will be)
    const full = new THREE.CircleGeometry(90, 160), fa = full.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < fa.count; i++) { const x = fa.getX(i), y = fa.getY(i), r = Math.hypot(x, y);
      fa.setZ(i, (0.18 * Math.sin(x * 0.21 + Math.sin(y * 0.13)) + 0.1 * Math.sin(y * 0.37 + x * 0.11) + 0.04 * Math.sin(x * 1.3) * Math.sin(y * 1.7)) * Math.min(1, Math.max(0, (r - 2.2) / 3))); }
    full.computeVertexNormals();
    this.groundFull = new THREE.Mesh(full, snow); this.groundFull.rotation.x = -Math.PI / 2; this.groundFull.position.set(HOLE[0], 0, HOLE[1]); this.groundFull.receiveShadow = true; w.add(this.groundFull);
    this.groundHoled = ground;
    this.crust = new THREE.Group(); this.crust.position.set(HOLE[0], 0, HOLE[1]); w.add(this.crust);
    // the crust: nine thick, jagged slabs of packed snow (they break along the crack lines and fall with you)
    const slabMat = std(0xdfe6ee, 0.7);
    for (let i = 0; i < 9; i++) {
      const a0 = (i / 9) * Math.PI * 2, a1 = ((i + 1) / 9) * Math.PI * 2, sh = new THREE.Shape();
      sh.moveTo(0.05 * Math.cos(a0 + 0.3), 0.05 * Math.sin(a0 + 0.3));
      for (let k = 0; k <= 6; k++) { const a = a0 + (a1 - a0) * (k / 6), r = 1.62 * (0.92 + 0.12 * hash(i, k)); sh.lineTo(r * Math.cos(a), r * Math.sin(a)); }
      for (let k = 3; k >= 1; k--) { const u = k / 4, a = a1 + 0.08 * (hash(i, k, 3) - 0.5); sh.lineTo(1.6 * u * Math.cos(a), 1.6 * u * Math.sin(a)); }
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.22 + 0.08 * hash(i, 9), bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, steps: 1 });
      g.translate(0, 0, -0.25);
      const sl = new THREE.Mesh(g, slabMat); sl.rotation.x = -Math.PI / 2; sl.castShadow = sl.receiveShadow = true;
      const top = new THREE.Mesh(new THREE.ShapeGeometry(sh), snow); top.position.z = 0.002; sl.add(top);
      this.crust.add(sl);
    }
    // powder and small clods breaking off with the slabs
    this.debris = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.05, 1), std(0xe6edf4, 0.8), 50); this.debris.frustumCulled = false; this.debris.visible = false; w.add(this.debris);
    // the hole's wall: a ragged ring of packed snow, so from below you see a lit edge receding above you
    const wallGeo = new THREE.CylinderGeometry(1.64, 1.7, 0.35, 48, 1, true); wallGeo.translate(0, -0.17, 0);
    const holeWall = new THREE.Mesh(wallGeo, std(0xc8d2de, 0.8, 0, { side: THREE.DoubleSide })); holeWall.position.set(HOLE[0], 0, HOLE[1]); w.add(holeWall); this.holeWall = holeWall;
    this.cracks = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), new THREE.MeshStandardMaterial({ map: crackTex(), transparent: true, depthWrite: false, roughness: 0.9 }));
    this.cracks.rotation.x = -Math.PI / 2; this.cracks.position.set(HOLE[0], 0.004, HOLE[1]); w.add(this.cracks);
    // footprints that stop
    // boot prints pressed into the crust: a shaded hollow with a tread pattern, and a ridge of pushed-up snow round each
    const fpMat = new THREE.MeshStandardMaterial({ map: printTex(), transparent: true, depthWrite: false, roughness: 0.85 });
    const rimMat = std(0xeef3f8, 0.62);
    for (let i = 0; i < 16; i++) {
      const z = -1.2 - i * 0.42, x = -0.04 * i + (i % 2 ? 0.14 : -0.14);
      if (z < HOLE[1] - 0.5) break;
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = (i % 2 ? -0.06 : 0.06) + 0.05 * Math.sin(i); w.add(g);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.36), fpMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; g.add(m);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.16, 6, 24), rimMat); rim.rotation.x = Math.PI / 2; rim.scale.set(0.105, 0.18, 0.06); rim.position.y = 0.006; rim.castShadow = true; g.add(rim);
    }
    // the dead ceiling far above: truss grid with dark tubes
    const truss = std(0x3a3e44, 0.7, 0.5), tube = std(0x8a8a80, 0.4);
    for (let x = -60; x <= 60; x += 6) box(w, [x - 0.1, 13.8, -80], [x + 0.1, 14.1, 40], truss);
    for (let z = -80; z <= 40; z += 6) { box(w, [-60, 13.8, z - 0.1], [60, 14.1, z + 0.1], truss); for (let x = -57; x <= 57; x += 6) cbox(w, [x, 13.7, z + 3], [0.12, 0.06, 1.2], tube); }
    // the glasshouse wall behind us (door plane z = 0, wall z −0.2..0), garden door, entry portal
    const glass = std(0x9ab8d0, 0.15, 0, { transparent: true, opacity: 0.25, depthWrite: false });
    box(w, [-12, 0, -0.2], [-0.45, 4, 0], glass); box(w, [0.45, 0, -0.2], [12, 4, 0], glass); box(w, [-0.45, 2.1, -0.2], [0.45, 4, 0], glass);
    const warm = new THREE.PointLight(0x9fd08a, 0.15, 0, 2); warm.position.set(0, 2, 2); w.add(warm);
    this.garden = hingedDoor(this.after, 0.88, 2.08, 0.04, [-0.43, 0, -0.03], 180, std(0xdfe6ea, 0.4, 0, { transparent: true, opacity: 0.7, depthWrite: false }));
    this.portal(1.6, 2.8, [0, -0.3, 0.25], 0, PORTALS.greenhouse!, 'entry');
    w.add(new THREE.HemisphereLight(0x9fb3cf, 0x505a68, 0.11));
    // a few sodium lamps still alive on the dead ceiling, far away: they make the field a place
    for (const [x, z, k] of [[-22, -34, 1.0], [26, -48, 0.8], [8, 30, 0.6], [-40, 10, 0.5]] as [number, number, number][]) {
      const l = new THREE.PointLight(0xffa24a, 6 * k, 0, 2); l.position.set(x, 13.4, z); w.add(l);
      cbox(w, [x, 13.55, z], [0.5, 0.12, 0.25], new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffb060, emissiveIntensity: 3 }));
    }
    // snowfall: instanced flakes, closed-form positions (fall + drift), dense around the camera
    const n = 5000; this.flakeSeed = new Float32Array(n * 3);
    this.flakes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.018, 0.018), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide }), n);
    for (let i = 0; i < n; i++) this.flakeSeed.set([hash(i, 1), hash(i, 2), hash(i, 3)], i * 3);
    this.flakes.frustumCulled = false; w.add(this.flakes);
  }

  protected update(t: number, _f: Frame) {
    this.garden.rotation.y = 1.6 * gardenDoor(t);
    const crack = sstep(CUE.creak, CUE.cracks + 0.4, t);
    (this.cracks.material as THREE.MeshStandardMaterial).opacity = crack;
    this.cracks.scale.setScalar(0.2 + 0.8 * sstep(CUE.cracks - 0.4, CUE.cracks + 0.35, t));
    const broken = t >= CUE.fall;
    this.groundFull.visible = !broken; this.groundHoled.visible = broken; this.crust.visible = broken; this.holeWall.visible = broken;
    // crust shards drop after the fall starts
    this.crust.children.forEach((s, i) => {
      const d = Math.max(0, t - CUE.fall - 0.02 * i);
      s.position.y = -0.5 * 9.81 * d * d * (0.9 + 0.2 * hash(i, 7));
      s.rotation.z = d * (hash(i, 8) - 0.5) * 4;
    });
    { const d = t - CUE.fall; this.debris.visible = d > 0 && d < 4.5; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (let i = 0; i < 50; i++) {
        const a = hash(i, 1) * Math.PI * 2, r = 1.2 + 0.5 * hash(i, 2), dd = Math.max(0, d - 0.05 * hash(i, 3));
        const y = -0.5 * 9.81 * dd * dd * (0.85 + 0.3 * hash(i, 4)) - 0.1 * hash(i, 5);
        e.set(dd * 5 * (hash(i, 6) - 0.5), dd * 4 * hash(i, 7), 0); q.setFromEuler(e);
        m4.compose(new THREE.Vector3(HOLE[0] + r * Math.cos(a) + dd * 0.3 * (hash(i, 8) - 0.5), y, HOLE[1] + r * Math.sin(a)), q, new THREE.Vector3(1, 0.7, 1).multiplyScalar(0.15 + 0.55 * hash(i, 9) * hash(i, 10)));
        this.debris.setMatrixAt(i, m4);
      }
      this.debris.instanceMatrix.needsUpdate = true; }
    // flakes in a 16 m box around the camera (wrapped), falling 0.6 m/s; rushing up while we fall
    const e = this.eye, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    const B = 16;
    for (let i = 0; i < this.flakeSeed.length / 3; i++) {
      const a = this.flakeSeed[i * 3]!, b = this.flakeSeed[i * 3 + 1]!, c = this.flakeSeed[i * 3 + 2]!;
      const x = (((a * B + 0.15 * Math.sin(t * 0.7 + i) - e.pos[0]) % B) + B) % B - B / 2 + e.pos[0];
      const y = (((b * B - 0.6 * t - e.pos[1]) % B) + B) % B - B / 2 + e.pos[1];
      const z = (((c * B + 0.1 * t - e.pos[2]) % B) + B) % B - B / 2 + e.pos[2];
      p.set(x, Math.min(y, 13.5), z); q.setFromEuler(new THREE.Euler(t * (a - 0.5) * 3, t * (b - 0.5) * 3, 0));
      m4.compose(p, q, sc); this.flakes.setMatrixAt(i, m4);
    }
    this.flakes.instanceMatrix.needsUpdate = true;
    this.flakes.visible = t < CUE.fall + 0.2;   // falling into the dark: no flakes reading as stars
  }
}

function crackTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d')!;
  g.lineCap = 'round'; g.lineJoin = 'round';
  // a fracture spreads from the last footprint: jagged main cracks that fork, thinning as they go
  const crack = (x: number, y: number, a: number, w: number, steps: number, seed: number) => {
    g.strokeStyle = 'rgba(40,52,72,0.9)';
    for (let s2 = 0; s2 < steps && w > 0.6; s2++) {
      const nx = x + Math.cos(a) * (14 + 10 * hash(seed, s2)), ny = y + Math.sin(a) * (14 + 10 * hash(seed, s2));
      g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      g.strokeStyle = 'rgba(235,242,250,0.35)'; g.lineWidth = w * 0.4; g.beginPath(); g.moveTo(x + 1, y + 1); g.lineTo(nx + 1, ny + 1); g.stroke(); g.strokeStyle = 'rgba(40,52,72,0.9)';
      x = nx; y = ny; a += (hash(seed, s2, 2) - 0.5) * 0.9; w *= 0.93;
      if (hash(seed, s2, 3) < 0.16) crack(x, y, a + (hash(seed, s2, 4) < 0.5 ? 0.7 : -0.7), w * 0.6, steps - s2 - 2, seed * 7 + s2);
    }
  };
  for (let k = 0; k < 7; k++) crack(512, 512, (k / 7) * Math.PI * 2 + hash(k, 9) * 0.6, 5.5, 22, k + 1);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function printTex() {
  return canvasTex(128, 224, (g) => {
    g.clearRect(0, 0, 128, 224);
    // a single boot sole: rounded toe, narrow waist, separate heel block, cleat bars
    const sole = new Path2D(); sole.moveTo(64, 12); sole.bezierCurveTo(108, 14, 112, 80, 98, 112); sole.bezierCurveTo(90, 132, 88, 140, 90, 150);
    sole.lineTo(38, 150); sole.bezierCurveTo(40, 140, 38, 132, 30, 112); sole.bezierCurveTo(16, 80, 20, 14, 64, 12); sole.closePath();
    const heel = new Path2D(); heel.moveTo(36, 160); heel.lineTo(92, 160); heel.bezierCurveTo(98, 200, 84, 214, 64, 214); heel.bezierCurveTo(44, 214, 30, 200, 36, 160); heel.closePath();
    const gr = g.createLinearGradient(0, 0, 0, 224); gr.addColorStop(0, 'rgba(120,136,160,0.85)'); gr.addColorStop(1, 'rgba(110,126,150,0.85)');
    g.fillStyle = gr; g.fill(sole); g.fill(heel);
    g.save(); g.clip(sole); g.strokeStyle = 'rgba(80,94,116,0.4)'; g.lineWidth = 5; for (let y = 26; y < 150; y += 15) { g.beginPath(); g.moveTo(20, y); g.lineTo(108, y + 5); g.stroke(); } g.restore();
    g.strokeStyle = 'rgba(235,242,250,0.65)'; g.lineWidth = 3; g.stroke(sole); g.stroke(heel);
  });
}
