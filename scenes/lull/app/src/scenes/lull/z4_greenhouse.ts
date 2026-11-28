// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL zone 4 — GREENHOUSE (1:54–2:24): a moonlit Victorian glasshouse. The Etiole (turns toward the brightest
// light and puts it out) peels off the roof glass onto your beam; torch OFF, HIDE under the bench; the grow
// lights save you. Final-look pass: Blender glasshouse + creature, moon shadows through the iron, humid haze.
import * as THREE from 'three';
import type { PostOverrides } from '../../engine/scene';
import { punch } from './lib/scare';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { Frame } from '../../engine/scene';
import type { GLTFInstance } from '../../engine/gltf';
import { Stage } from './lib/stage';
import { box, canvasTex, cbox, glow, std } from './lib/kit';
import { CUE, PORTALS, etioleDisc, eyeIn, frenchDoors, gardenDoor, zoneIndex } from './film';
import { hash, sstep } from './lib/math';
import { loadAsset } from './lib/mats';

export default class Greenhouse extends Stage {
  protected override post(t: number): PostOverrides { return punch(t, [[CUE.etioleLunge + 0.15, 0.8], [CUE.etioleFace, 1.1]]); }
  readonly zone = 'greenhouse' as const;
  private kit!: GLTFInstance; private et!: GLTFInstance; private segs: THREE.Mesh[] = []; private leaves: THREE.Mesh[] = [];
  private grow!: THREE.RectAreaLight; private growMat!: THREE.MeshStandardMaterial; private frondsMesh: THREE.Mesh | null = null;

  protected async build() {
    RectAreaLightUniformsLib.init();
    const w = this.world;
    this.beam.haze = { density: 0.04, noise: 1.1, drift: [0.01, 0.03, -0.01], scale: 0.7, g: 0.35 };
    this.kit = await loadAsset('glasshouse_kit'); w.add(this.kit.root);
    this.kit.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.name === 'fronds') this.frondsMesh = o as THREE.Mesh; });
    // glazing (walls + barrel roof), fogged with condensation; the night sky and the moon behind
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xa8c4d8, roughness: 0.35, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
    // condensation: fogged patches and running droplet streaks on the panes (world space, so every pane differs)
    glass.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vGW;`).replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vGW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vGW; float gh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.7); }
float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
          { vec2 q = vec2(vGW.x + vGW.z, vGW.y); float fog = smoothstep(0.35, 0.8, gn(q * 1.3) * 0.7 + gn(q * 4.1) * 0.3);
            float col = floor(q.x * 22.0); float streak = step(0.8, gh(vec2(col, 3.0))) * smoothstep(0.0, 0.2, fract(q.y * 0.35 + gh(vec2(col, 7.0))));
            float drop = step(0.988, gh(floor(q * 90.0)));
            diffuseColor.a = clamp(diffuseColor.a + 0.22 * fog + 0.12 * streak + 0.12 * drop, 0.0, 0.7);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.86, 0.92), 0.5 * fog); }`);
    };
    glass.customProgramCacheKey = () => 'ghglass';
    box(w, [-7.12, 0.6, -24.2], [-7.1, 4, -17.45], glass); box(w, [-7.12, 0.6, -16.55], [-7.1, 4, -0.2], glass); box(w, [-7.12, 2.1, -17.45], [-7.1, 4, -16.55], glass);
    box(w, [7.1, 0.6, -24.2], [7.12, 4, -0.2], glass); box(w, [-7.2, 0.6, -24.32], [7.2, 4, -24.3], glass);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 24, 48, 1, true, -Math.PI / 2, Math.PI), glass);
    roof.rotation.set(Math.PI / 2, Math.PI / 2, 0); roof.scale.set(7.05, 1, 5); roof.position.set(0, 4, -12.2); w.add(roof);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), new THREE.MeshBasicMaterial({ map: cloudSky(), side: THREE.BackSide })); w.add(sky);
    const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(3, 32), new THREE.MeshBasicMaterial({ color: 0xc8d6f0 })); moonDisc.position.set(-30, 70, -40); moonDisc.lookAt(0, 0, 0); w.add(moonDisc);
    const moon = new THREE.DirectionalLight(0x8aa4d0, 0.16); moon.position.set(-30, 70, -40); moon.target.position.set(0, 0, -12);
    moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0004;
    Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 20, far: 140 }); w.add(moon, moon.target);
    w.add(new THREE.HemisphereLight(0x2a3a58, 0x0a120a, 0.05));
    // grow lights over the right benches (timer at 136 s), the dead star torch in the soil
    this.growMat = glow(0xd03cc0, 0); cbox(w, [6.3, 1.9, -14], [1.0, 0.05, 2.4], this.growMat);
    cbox(w, [6.3, 1.94, -14], [1.06, 0.03, 2.46], std(0x303030, 0.5, 0.6));
    this.grow = new THREE.RectAreaLight(0xd03cc0, 0, 1.0, 2.4); this.grow.position.set(6.3, 1.88, -14); this.grow.lookAt(6.3, 0, -14); w.add(this.grow);
    const dt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 10), std(0x8c8f94, 0.4, 0.8)); dt.rotation.z = 1.4; dt.position.set(-2.6, 0.16, -10.2); dt.castShadow = true; w.add(dt);
    // the Etiole: a chain of fibrous segments from the root up the iron to the disc, leaves along it
    this.et = await loadAsset('etiole');
    const segGeo = (this.et.part('segment') as THREE.Mesh).geometry, segMat = (this.et.part('segment') as THREE.Mesh).material as THREE.Material;
    for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(segGeo, segMat); m.castShadow = true; m.receiveShadow = true; m.name = 'etiole.stalk'; m.userData.fx_entity = 'etiole.stalk'; w.add(m); this.segs.push(m); }
    const leafSrc = this.et.part('leaf') as THREE.Mesh;
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(leafSrc.geometry, leafSrc.material as THREE.Material); m.castShadow = true; w.add(m); this.leaves.push(m); }
    const disc = this.et.part('disc'); w.add(disc); disc.position.set(0, 0, 0);
    {
      const frondMat = (this.kit.root.getObjectByName('fronds') as THREE.Mesh | undefined)?.material as THREE.Material | undefined;
      if (frondMat) {
        const strip = new THREE.PlaneGeometry(0.22, 1.0, 1, 6); strip.translate(0, 0.5, 0);
        const pa = strip.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pa.count; i++) { const v = pa.getY(i); pa.setZ(i, -0.45 * v * v); }
        strip.computeVertexNormals();
        const ferns = new THREE.InstancedMesh(strip, frondMat, 1400); let n = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
        const rosette = (x: number, y: number, z: number, s2: number, k0: number) => {
          for (let k = 0; k < 10 && n < 1400; k++, n++) {
            e.set(-0.5 - 0.5 * hash(k0, k), (k / 10) * Math.PI * 2 + hash(k0, k, 2), 0, 'YXZ'); q.setFromEuler(e);
            m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1).multiplyScalar(s2 * (0.75 + 0.5 * hash(k0, k, 3)))); ferns.setMatrixAt(n, m4);
          }
        };
        let r = 0;
        for (let i = 0; i < 26; i++) rosette(-2.6 + 5.2 * hash(i, 11), 0.14, -8.4 - 7.2 * hash(i, 12), 0.9 + 0.7 * hash(i, 13), r++);
        for (let i = 0; i < 40; i++) { const side = i % 2 ? 1 : -1, z = -1.2 - 22 * hash(i, 14); if (side < 0 && z < -9 && z > -18) continue; rosette(side * (6.1 + 0.6 * hash(i, 15)), 0.0, z, 0.7 + 0.6 * hash(i, 16), r++); }
        for (let i = 0; i < 30; i++) { const side = i % 2 ? 1 : -1; rosette(side * (3.8 + 1.4 * hash(i, 17)), 0.0, -1.5 - 21 * hash(i, 18), 0.5 + 0.4 * hash(i, 19), r++); }
        ferns.count = n; ferns.castShadow = true; ferns.receiveShadow = true; w.add(ferns);
        // vines hanging off the iron arches
        const vine = new THREE.PlaneGeometry(0.16, 1.0, 1, 8); vine.translate(0, -0.5, 0);
        const vines = new THREE.InstancedMesh(vine, frondMat, 120);
        for (let i = 0; i < 120; i++) {
          const a = Math.PI * (0.12 + 0.76 * hash(i, 21)), z = -0.5 - 2 * Math.floor(hash(i, 22) * 12), x = -7.05 * Math.cos(a), y = 4 + 5 * Math.sin(a);
          e.set(0, hash(i, 23) * 6.3, (hash(i, 24) - 0.5) * 0.2); q.setFromEuler(e);
          m4.compose(new THREE.Vector3(x, y - 0.05, z), q, new THREE.Vector3(1, 1.2 + 2.2 * hash(i, 25), 1)); vines.setMatrixAt(i, m4);
        }
        vines.castShadow = true; w.add(vines);
      }
    }
    this.portal(1.9, 3.0, [0, -0.3, 0.25], 0, [PORTALS.library![0], 112.2], 'entry');
    this.portal(0.9, 2.1, [-7.01, 0, -17.0], 90, PORTALS.greenhouse!, 'exit');
  }

  protected update(t: number, _f: Frame) {
    const fo = frenchDoors(t); this.kit.part('french0').rotation.y = 1.5 * fo; this.kit.part('french1').rotation.y = -1.5 * fo;
    this.kit.part('gardendoor').rotation.y = 1.6 * gardenDoor(t);
    const g = t >= CUE.growLights ? (t < CUE.smother ? 1 : 1 - 0.9 * sstep(CUE.smother, CUE.smother + 0.5, t)) : 0;
    this.grow.intensity = 5 * g; this.growMat.emissiveIntensity = 3 * g;
    // fronds lean toward the beam (phototropism undertone): a gentle sway that strengthens near the camera
    if (this.frondsMesh) { const e = eyeIn(zoneIndex('greenhouse'), t); this.frondsMesh.rotation.y = 0.004 * Math.sin(t * 0.7) * (1 + sstep(CUE.leavesTurn - 1, CUE.leavesTurn + 3, t) * (e.pos[2] < -6 ? 2 : 1)); }
    // stalk: root → up the iron → the disc; disc faces its light (moon at rest, then you, search, the lamp)
    const d = etioleDisc(t), root = new THREE.Vector3(1.5, 0.1, -19), mid = new THREE.Vector3(0.6, 7.8, -15.5);
    // the stalk meets the back of the head (its neck), never pokes through the seeds
    const eyeP = eyeIn(zoneIndex('greenhouse'), t).pos, dv = new THREE.Vector3(...d), back = dv.clone().sub(new THREE.Vector3(...eyeP)).normalize().multiplyScalar(0.5).add(dv);
    const curve = new THREE.CatmullRomCurve3([root, new THREE.Vector3(1.4, 3.5, -18.5), mid, new THREE.Vector3((mid.x + d[0]) / 2, Math.max(d[1], 6.5) + 0.6, (mid.z + d[2]) / 2), back]);
    const up = new THREE.Vector3(0, 1, 0);
    this.segs.forEach((m, i) => {
      const a = curve.getPoint(i / this.segs.length), b = curve.getPoint((i + 1) / this.segs.length), r = 1 - 0.35 * (i / this.segs.length);
      m.position.copy(a); m.scale.set(r, a.distanceTo(b) * 1.04, r); m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    });
    this.leaves.forEach((m, i) => {
      const u = 0.1 + 0.8 * (i / this.leaves.length), p = curve.getPoint(u);
      m.position.copy(p); m.rotation.set(0, i * 2.4 + 0.2 * Math.sin(t * 0.8 + i), 0.3);
    });
    const disc = this.et.part('disc'); disc.position.set(...d);
    const eye = eyeIn(zoneIndex('greenhouse'), t);
    const look = t < CUE.etioleWake ? new THREE.Vector3(d[0] - 3, d[1] + 7, d[2] - 4)
      : t < CUE.torchOff ? new THREE.Vector3(...eye.pos)
      : t < CUE.growLights + 0.15 ? new THREE.Vector3(d[0] + Math.sin(t * 1.7) * 2, d[1] - 2, d[2] + Math.cos(t * 1.3) * 2)
      : new THREE.Vector3(6.3, 1.9, -14);
    disc.quaternion.setFromUnitVectors(up, look.sub(disc.position).normalize());
  }
}

/** Night sky: deep blue with moonlit wisps of cloud (equirect canvas on the inside of the sky sphere). */
function cloudSky() {
  const t = canvasTex(1024, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#02050c'); gr.addColorStop(0.45, '#08142a'); gr.addColorStop(0.55, '#0c1a30'); gr.addColorStop(1, '#03060c');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    for (let k = 0; k < 140; k++) {
      const x = hash(k, 1) * 1024, y = 90 + hash(k, 2) * 180, w = 60 + 160 * hash(k, 3), h = 8 + 18 * hash(k, 4);
      const c = g.createRadialGradient(x, y, 0, x, y, w); c.addColorStop(0, `rgba(120,140,175,${0.08 + 0.1 * hash(k, 5)})`); c.addColorStop(1, 'rgba(120,140,175,0)');
      g.fillStyle = c; g.save(); g.translate(x, y); g.scale(1, h / w); g.beginPath(); g.arc(0, 0, w, 0, Math.PI * 2); g.fill(); g.restore();
    }
    for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(220,230,255,${0.1 + 0.3 * hash(k, 6)})`; g.fillRect(hash(k, 7) * 1024, hash(k, 8) * 230, 1, 1); }
  });
  return t;
}
