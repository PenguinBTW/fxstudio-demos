// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL zone 2 — POOL (0:52–1:22): a silent sunlit natatorium. Your splashes wake the Fringe (hunts ripples);
// you FREEZE while it surfaces beside you and fingers the wet tiles; a drip lures it away. In the still water's
// reflection the Host stands on the balcony. Final-look pass: Blender kit + creature, mirrored rippling water,
// procedural glazed tile with caustics, skylight daylight.
import * as THREE from 'three';
import type { PostOverrides } from '../../engine/scene';
import { punch } from './lib/scare';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { Frame } from '../../engine/scene';
import type { GLTFInstance } from '../../engine/gltf';
import { Stage } from './lib/stage';
import { canvasTex, cbox, glow, std } from './lib/kit';
import { CUE, PORTALS, fireDoor, quietDoor } from './film';
import { clamp, hash, lerp, sstep } from './lib/math';
import { loadAsset } from './lib/mats';
import { DrownedRig } from './lib/drowned';

const WATER_Y = 0.1;
const U = { uTime: { value: 0 }, uWater: { value: WATER_Y } };
/** Glazed tile: world-space grout grid, per-tile tint, caustics under the water and faintly on the ceiling. */
function tile(color: number, size = 0.15) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uTime, uWater; varying vec3 vW; varying vec3 vWN;
      float th(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float caus(vec2 p) { float c = 0.0; for (int k = 0; k < 2; k++) { vec2 q = p * (1.0 + float(k) * 0.8) + vec2(uTime * (0.21 + 0.07 * float(k)), uTime * (0.16 - 0.05 * float(k)));
        vec2 i = floor(q), f = fract(q); float d1 = 8.0, d2 = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = vec2(th(i + g), th(i + g + 17.0));
        o = 0.5 + 0.45 * sin(uTime * 0.8 + 6.2831 * o); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        c += pow(1.0 - smoothstep(0.0, 0.11, d2 - d1), 2.2); } return c * 0.6; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 an = abs(vWN); vec2 uv = an.y > 0.5 ? vW.xz : an.x > 0.5 ? vW.zy : vW.xy; uv /= ${size.toFixed(3)};
          vec2 g = abs(fract(uv) - 0.5); float grout = smoothstep(0.455, 0.49, max(g.x, g.y));
          diffuseColor.rgb *= (0.93 + 0.1 * th(floor(uv))) * mix(1.0, 0.55, grout); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { vec3 an = abs(vWN); vec2 uv = (an.y > 0.5 ? vW.xz : an.x > 0.5 ? vW.zy : vW.xy) / ${size.toFixed(3)}; vec2 g = abs(fract(uv) - 0.5); roughnessFactor = mix(roughnessFactor, 0.75, smoothstep(0.455, 0.49, max(g.x, g.y))); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { // caustics only where there is water over the tile: the basin, the flooded walkway, the spa and the foot-bath
          vec2 P = vW.xz; float inBasin = step(1.55, P.x) * step(P.x, 13.65) * step(-36.05, P.y) * step(P.y, -7.95);
          float inFlood = step(-1.45, P.x) * step(P.x, 1.65) * step(-19.05, P.y) * step(P.y, -12.45);
          float inSpa = step(-4.8, P.x) * step(P.x, -3.25) * step(-13.05, P.y) * step(P.y, -7.95);
          float inBath = step(-1.25, P.x) * step(P.x, 1.25) * step(-3.45, P.y) * step(P.y, -2.15);
          float wet = max(max(inBasin, inFlood), max(inSpa, inBath));
          float under = smoothstep(uWater + 0.02, uWater - 0.15, vW.y) * wet, ceil = smoothstep(8.4, 8.95, vW.y);
          float c = caus(vW.xz * 0.9 + vW.y * 0.15); totalEmissiveRadiance += vec3(0.55, 0.85, 0.85) * c * (under * 0.9 * exp(min(0.0, vW.y - uWater) * 0.25) + ceil * 0.25); }`);
  };
  m.customProgramCacheKey = () => `pooltile${size}`;
  return m;
}

// where it stands up (deep water just past the edge, two metres in front of where you freeze), facing you
const RISE: [number, number] = [2.35, -15.1], RISE_YAW = Math.atan2(0.54 - 2.35, -14.39 + 15.1);
const backOut = (u: number) => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

export default class Pool extends Stage {
  protected override post(t: number): PostOverrides { return punch(t, [[CUE.surface + 0.03, 1.2], [CUE.fingersOnTile, 0.8]]); }
  readonly zone = 'pool' as const;
  private kit!: GLTFInstance; private rig!: DrownedRig; private path!: THREE.CurvePath<THREE.Vector3>;
  private water!: Reflector; private host!: THREE.Group; private whistle!: THREE.Mesh;
  private waterU!: Record<string, THREE.IUniform>; private wetPrints: THREE.Mesh[] = []; private drop!: THREE.Mesh;

  protected async build() {
    RectAreaLightUniformsLib.init();
    const w = this.world;
    this.beam.haze = { density: 0.012, noise: 0.8, drift: [0.03, 0.04, 0.0], scale: 0.4, g: 0.3 };
    this.kit = await loadAsset('pool_kit');
    const mats: Record<string, THREE.Material> = { tile_white: tile(0xe8efee), tile_aqua: tile(0x4fbfc0, 0.12), tile_dark: tile(0x1f5a64, 0.12) };
    this.kit.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const n = (m.material as THREE.Material).name; if (mats[n]) m.material = mats[n]!; } });
    w.add(this.kit.root);
    // skylight daylight: four area lights in the wells + a sun through them, cool bounce from the water
    for (const z of [-10, -18, -26, -34]) {
      cbox(w, [4, 10.15, z], [10, 0.04, 4], glow(0xe8f0f4, 3.5));
      const a = new THREE.RectAreaLight(0xe4eef4, 2.6, 10, 4); a.position.set(4, 9.9, z); a.lookAt(4, 0, z); w.add(a);
    }
    const sun = new THREE.DirectionalLight(0xf4f0e8, 0.75); sun.position.set(9, 40, -4); sun.target.position.set(4, 0, -22);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0004;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 22, bottom: -22, near: 10, far: 80 }); w.add(sun, sun.target);
    w.add(new THREE.HemisphereLight(0xdce8ee, 0x5a9a98, 0.38));
    const cl = new THREE.PointLight(0xcfeeff, 0.08, 0, 2); cl.position.set(0, 2.4, -3); w.add(cl);
    // water: a mirror (reflects the hall, the balcony and the Host) with analytic ripples and depth tint
    this.waterU = { tDiffuse: { value: null }, textureMatrix: { value: null }, color: { value: new THREE.Color(0x7fd7d4) }, uTime: { value: 0 }, uR: { value: new Float32Array(96) }, uB: { value: new THREE.Vector4(0, 0, 0, 1) } };
    const shader = {
      name: 'LullWater',
      uniforms: this.waterU,
      vertexShader: `uniform mat4 textureMatrix; uniform vec4 uB; varying vec4 vUvR; varying vec3 vW;
        void main() { vec3 p = position; vec3 w0 = (modelMatrix * vec4(p, 1.0)).xyz; vec2 d = w0.xz - uB.xy;
          p.z += uB.z * exp(-dot(d, d) / (uB.w * uB.w));   // the water heaves up over something rising beneath it
          vUvR = textureMatrix * vec4(p, 1.0); vW = (modelMatrix * vec4(p, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 color; uniform float uTime; uniform float uR[96]; uniform vec4 uB; varying vec4 vUvR; varying vec3 vW;
        void main() {
          vec2 grad = vec2(0.0);
          { vec2 d = vW.xz - uB.xy; grad += -2.0 * d / (uB.w * uB.w) * uB.z * exp(-dot(d, d) / (uB.w * uB.w)) * 1.5; }
          for (int i = 0; i < 24; i++) { vec2 c = vec2(uR[i * 4], uR[i * 4 + 1]); float t0 = uR[i * 4 + 2], a = uR[i * 4 + 3]; float age = uTime - t0; if (age <= 0.0 || a <= 0.0) continue;
            vec2 d = vW.xz - c; float r = length(d) + 1e-4, front = age * 0.9; float env = exp(-age * 0.45) * exp(-pow((r - front) / (0.35 + 0.25 * age), 2.0));
            grad += d / r * cos(18.0 * (r - front)) * env * a; }
          grad += 0.004 * vec2(sin(vW.x * 3.1 + uTime * 0.7) + sin(vW.z * 4.3 - uTime * 0.5), cos(vW.z * 2.7 + uTime * 0.6));
          vec4 uv = vUvR; uv.xy += grad * 0.6 * uv.w;
          vec3 refl = texture2DProj(tDiffuse, uv).rgb;
          vec3 V = normalize(cameraPosition - vW); vec3 N = normalize(vec3(-grad.x, 1.0, -grad.y));
          float fres = 0.04 + 0.96 * pow(1.0 - max(dot(V, N), 0.0), 5.0);
          gl_FragColor = vec4(mix(color * 0.3, refl, clamp(fres + 0.12, 0.0, 1.0)), clamp(0.5 + fres * 0.5, 0.0, 1.0));
        }`,
    };
    this.water = new Reflector(new THREE.PlaneGeometry(16, 30, 96, 180), { textureWidth: 1024, textureHeight: 1024, clipBias: 0.003, shader });
    (this.water.material as THREE.ShaderMaterial).transparent = true;
    this.water.rotation.x = -Math.PI / 2; this.water.position.set(5.7, WATER_Y, -21.5); w.add(this.water);
    // lane ropes (float discs), the whistle, depth markers, the star torch on the pool floor
    const disc = new THREE.CylinderGeometry(0.06, 0.06, 0.1, 12); disc.rotateZ(Math.PI / 2);
    const lanes = new THREE.InstancedMesh(disc, new THREE.MeshStandardMaterial({ roughness: 0.4 }), 4 * 110); let li = 0;
    const m4 = new THREE.Matrix4();
    for (let k = 0; k < 4; k++) for (let j = 0; j < 110; j++) { m4.makeRotationY(Math.PI / 2).setPosition(4 + k * 2.4, WATER_Y + 0.02, -8.3 - j * 0.252); lanes.setMatrixAt(li, m4); lanes.setColorAt(li++, new THREE.Color(j % 10 < 5 ? (k % 2 ? 0xd8402a : 0x2456d6) : 0xf0f0f0)); }
    w.add(lanes);
    this.whistle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), std(0xe8e8e8, 0.2, 0.9)); w.add(this.whistle);
    [['1.2 M', 0, -8.6], ['2.0 M', 0, -19], ['4.0 M', 0, -31], ['NO DIVING', 0, -13]].forEach(([txt, , z]) => {
      const tx = canvasTex(512, 128, (g) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 512, 128); g.fillStyle = '#163a4a'; g.font = '900 96px Archivo, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(txt), 256, 66); });
      const d = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.3, depthWrite: false }));
      d.rotation.x = -Math.PI / 2; d.rotation.z = Math.PI / 2; d.position.set(1.15, 0.006, Number(z)); w.add(d);
    });
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 10), std(0x8c8f94, 0.4, 0.8)); st.rotation.z = Math.PI / 2; st.position.set(4.5, -1.95, -16.8); w.add(st);
    const stl = new THREE.SpotLight(0xffd8a0, 1.4, 0, 0.45, 0.6, 2); stl.position.set(4.62, -1.93, -16.8); stl.target.position.set(7, 0.1, -16.4); w.add(stl, stl.target);
    // its lens glows on the pool floor: a warm star of light under the turquoise (the torch you will have again)
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffd8a0, emissiveIntensity: 5 })); lens.position.set(4.615, -1.95, -16.8); lens.rotation.y = Math.PI / 2; w.add(lens);
    const pool = new THREE.PointLight(0xffc890, 0.25, 2.2, 2); pool.position.set(4.75, -1.85, -16.75); w.add(pool);
    // a leaking pipe under the roof; the drop that lures the Fringe away falls the whole 9 m (you watch it fall)
    cbox(w, [10, 8.75, -26], [0.12, 0.12, 6], std(0x6a6e72, 0.5, 0.6)); cbox(w, [10, 8.66, -26], [0.06, 0.08, 0.06], std(0x4a4e52, 0.5, 0.6));
    this.drop = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0xdff4ff, roughness: 0.05, transmission: 0, clearcoat: 1, emissive: 0x9fd8ff, emissiveIntensity: 0.6 }));
    this.drop.scale.set(1, 1.6, 1); w.add(this.drop);
    // wet barefoot prints on the corridor tiles, leading ahead of you into the hall (someone small, just now)
    const footTex = canvasTex(64, 128, (g) => { g.clearRect(0, 0, 64, 128); g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.ellipse(32, 80, 15, 34, 0, 0, Math.PI * 2); g.fill(); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(18 + k * 7, 34 - Math.abs(k - 1.5) * 3, 4 - k * 0.4, 0, 7); g.fill(); } });
    this.wetPrints = [];
    for (let i = 0; i < 16; i++) {
      const z = -2.7 - i * 0.48, x = (i % 2 ? 0.09 : -0.09) + (z < -5.6 ? (z + 5.6) * -0.18 : 0);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.24), new THREE.MeshStandardMaterial({ color: 0x2a3e46, alphaMap: footTex, transparent: true, depthWrite: false, roughness: 0.04, metalness: 0.2, opacity: 1.0 }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = (i % 2 ? -0.08 : 0.08); m.position.set(x, 0.004, z); w.add(m); this.wetPrints.push(m);
    }
    // the Fringe, lying along the pool floor; its swim path (head positions) through the water
    const pts = [[6.5, -1.6, -10.5], [6.5, -2.2, -19.5], [5.2, -1.6, -20.8], [3.6, -0.6, -18.6], [2.7, 0.06, -16.4], [2.5, 0.1, -14.5], [3.9, -0.05, -13.1], [5.8, -0.4, -15.8], [8.6, -0.6, -22], [10, -0.7, -26], [12, -2.8, -33.5]].map((p) => new THREE.Vector3(...(p as [number, number, number])));
    this.path = new THREE.CurvePath<THREE.Vector3>();
    this.path.add(new THREE.LineCurve3(pts[0]!, pts[1]!));
    this.path.add(new THREE.CatmullRomCurve3(pts.slice(1), false, 'centripetal', 0.5));
    this.rig = new DrownedRig(await loadAsset('drowned'), this.path); w.add(this.rig.group);
    // the Host's mound on the balcony (only ever seen in the reflection)
    const host = await loadAsset('host'); this.host = new THREE.Group(); this.host.add(host.root);
    this.host.position.set(14.9, 4.0, -21.5); this.host.rotation.y = -Math.PI / 2; w.add(this.host);
    // portals: fire door (entry, back to the playroom), QUIET door (exit, to the library)
    this.portal(1.8, 3.0, [0, -0.2, 0.3], 0, PORTALS.playroom!, 'entry');
    this.portal(0.9, 2.05, [-5.01, 1.2, -17.4], 90, PORTALS.pool!, 'exit');
  }

  protected update(t: number, _f: Frame) {
    U.uTime.value = t;
    this.kit.part('firedoor').rotation.y = 1.7 * fireDoor(t);
    this.kit.part('quietdoor').rotation.y = 1.6 * quietDoor(t);
    this.whistle.position.set(2.3 + 0.02 * Math.sin(t * 1.3), 1.72, -12.3);
    // the Fringe: head arc length along its path (9 = resting; surfaced by ~70.6; holds; darts at the drip)
    const sRest = 9, sNear = this.pathS(5), sAway = this.path.getLength();
    const s = t < CUE.fringeWake ? sRest : t < CUE.dart ? lerp(sRest, sNear, sstep(CUE.fringeWake, CUE.fingersOnTile, t)) : lerp(sNear, sAway, sstep(CUE.dart, CUE.dart + 2.6, t));
    const swim = t < CUE.fringeWake ? 0.02 : t < CUE.fingersOnTile ? 0.09 : t < CUE.dart ? 0.03 : 0.12;
    this.rig.update(s, t, swim, t < CUE.fringeWake ? 0.15 : 1, sstep(CUE.surface - 0.3, CUE.surface + 0.7, t) * (1 - sstep(CUE.drip, CUE.dart + 0.2, t)));
    // THE SCARE: it stands up out of the deep end two metres in front of you, hair over its face, and its arms come down
    // over the edge to slap the water at your feet. You freeze. It leans over you, listening. The drip; it snaps round; gone.
    const up = t >= CUE.surface - 0.02 && t < CUE.dart + 0.45;
    const rise = t < CUE.dart ? backOut(clamp((t - CUE.surface) / 0.5)) : 1 - sstep(CUE.dart, CUE.dart + 0.4, t);
    const reach = sstep(CUE.fingersOnTile - 0.6, CUE.fingersOnTile, t) * (1 + 0.06 * Math.exp(-Math.max(0, t - CUE.fingersOnTile) * 12)) * (1 - 0.7 * sstep(CUE.dart - 0.05, CUE.dart + 0.25, t));
    const lean = 0.24 * sstep(CUE.fingersOnTile + 0.2, CUE.drip - 0.4, t) - 0.1 * (1 - sstep(CUE.surface, CUE.surface + 0.6, t));
    const snap = sstep(CUE.drip + 0.06, CUE.drip + 0.2, t);
    this.rig.pose({ swim: !up, risen: up, x: RISE[0], z: RISE[1], yaw: RISE_YAW + 1.1 * snap, rise, reach, lean: lean * (1 - snap), tilt: 0.18 * Math.sin((t - CUE.fingersOnTile) * 0.8) * sstep(CUE.fingersOnTile, CUE.fingersOnTile + 0.6, t) * (1 - snap), t });
    // ripples: our step, settling steps, the Fringe surfacing, its wake, the drip
    const R = this.waterU.uR!.value as Float32Array;
    const src: [number, number, number, number][] = [[0.5, -13.5, CUE.stepIn, 0.06], [0.5, -14.0, CUE.stepIn + 0.6, 0.04], [0.5, -14.5, 68.7, 0.03], [RISE[0], RISE[1], CUE.surface, 0.14], [0.6, -13.65, CUE.fingersOnTile, 0.09], [0.08, -15.0, CUE.fingersOnTile, 0.09], [RISE[0], RISE[1], CUE.dart + 0.1, 0.12], [10, -26, CUE.drip, 0.07], [5.8, -15.8, CUE.dart + 0.5, 0.06], [8.6, -22, CUE.dart + 1.2, 0.05]];
    // its wake: rings shed from where it moves, stronger when it is near the surface
    const headAt = (tk: number) => { const sk = this.sAt(tk); const u = Math.min(1, Math.max(0, (sk - 4.05) / this.path.getLength())); return this.path.getPointAt(u); };
    const liftAt = (tk: number) => sstep(CUE.surface - 0.3, CUE.surface + 0.7, tk) * (1 - sstep(CUE.drip, CUE.dart + 0.2, tk));
    const wake: [number, number, number, number][] = [];
    for (let tk = Math.ceil(Math.max(CUE.fringeWake, t - 6) / 0.4) * 0.4; tk <= t; tk += 0.4) { if (tk > CUE.dart + 2.6) break; if (tk > CUE.surface - 0.1 && tk < CUE.dart + 0.4) continue; const h = headAt(tk); wake.push([h.x, h.z, tk, 0.01 + 0.035 * liftAt(tk)]); }
    src.push(...wake.slice(-16));
    R.fill(0); src.slice(0, 24).forEach((r, i) => R.set(r, i * 4));
    // the heave of water over it as it rises beside you; spray when it breaks the surface and when it dives away
    { const h = this.rig.head, lift = liftAt(t), er = Math.max(0, t - CUE.surface), dv = Math.max(0, t - CUE.dart);
      if (t > CUE.surface - 0.6 && t < CUE.dart + 2) (this.waterU.uB!.value as THREE.Vector4).set(RISE[0], RISE[1], 0.32 * Math.exp(-er * 3) * (t > CUE.surface ? 1 : sstep(CUE.surface - 0.6, CUE.surface, t) * 0.4) + (t > CUE.dart ? -0.18 * Math.exp(-dv * 3) : 0), 0.9);
      else (this.waterU.uB!.value as THREE.Vector4).set(h.x, h.z, 0.07 * lift, 0.9); }
    this.spray(t, () => new THREE.Vector3(RISE[0], 0.1, RISE[1]));
    this.waterU.uTime!.value = t;
    this.host.visible = t >= 77.4 && t < 78.95;
    { const fall = 1.35, d = t - (CUE.drip - fall); this.drop.visible = d > -0.6 && d < fall; this.drop.position.set(10, d < 0 ? 8.6 - 0.02 * (d + 0.6) : 8.6 - 0.5 * 9.81 * d * d, -26); }
    this.wetPrints.forEach((m, i) => { (m.material as THREE.MeshStandardMaterial).opacity = 1.0 * (1 - sstep(53.8 + i * 0.25, 58 + i * 0.3, t)); m.visible = t < 60; });
    void clamp; void hash;
  }
  /** lead arc length of the Drowned at time t (same function the rig update uses) */
  private sAt(t: number) {
    const sRest = 9, sNear = this.pathS(5), sAway = this.path.getLength();
    return t < CUE.fringeWake ? sRest : t < CUE.dart ? lerp(sRest, sNear, sstep(CUE.fringeWake, CUE.fingersOnTile, t)) : lerp(sNear, sAway, sstep(CUE.dart, CUE.dart + 2.6, t));
  }
  private drops?: THREE.InstancedMesh;
  private spray(t: number, headAt: (tk: number) => THREE.Vector3) {
    if (!this.drops) { this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshPhysicalMaterial({ color: 0xeaf6f8, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 }), 200); this.drops.frustumCulled = false; this.world.add(this.drops); }
    const m4 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(); let n = 0;
    // water streaming off its hair and arms while it stands over you
    if (t > CUE.surface + 0.2 && t < CUE.dart + 0.3) for (let k = 0; k < 50; k++) {
      const per = 0.35 + 0.3 * hash(k, 41), ph = ((t + hash(k, 42) * per) % per) / per, y0 = 0.9 + 0.9 * hash(k, 43), y = y0 - 0.5 * 9.81 * (ph * per) ** 2;
      if (y < 0.1) continue; const side = hash(k, 44) < 0.3 ? 1 : 0, ang = RISE_YAW + (hash(k, 45) - 0.5) * 1.2;
      const r = side ? 0.35 + 0.6 * hash(k, 46) : 0.05 + 0.2 * hash(k, 46);
      m4.compose(new THREE.Vector3(RISE[0] + Math.sin(ang) * r, y, RISE[1] + Math.cos(ang) * r), q, one.clone().multiplyScalar(0.5)); this.drops!.setMatrixAt(n++, m4);
    }
    for (const [t0, k0, pow] of [[CUE.surface, 0, 1.7], [CUE.dart + 0.1, 70, 1.4]] as [number, number, number][]) {
      const tau = t - t0; if (tau < 0 || tau > 1.3) continue; const c = headAt(t0);
      for (let k = 0; k < 70; k++) {
        const a = hash(k + k0, 1) * Math.PI * 2, sp = (0.6 + 1.6 * hash(k + k0, 2)) * pow, up = (1.2 + 2.4 * hash(k + k0, 3)) * pow;
        const x = c.x + Math.cos(a) * sp * tau, z = c.z + Math.sin(a) * sp * tau, y = 0.1 + up * tau - 4.9 * tau * tau;
        if (y < 0.08) continue;
        m4.compose(new THREE.Vector3(x, y, z), q, one.clone().multiplyScalar(0.6 + hash(k + k0, 4))); this.drops.setMatrixAt(n++, m4);
      }
    }
    this.drops.count = n; this.drops.visible = n > 0; this.drops.instanceMatrix.needsUpdate = true;
  }
  private pathS(i: number) {
    // arc length to the i-th Catmull-Rom control point (approx.: proportional along the curve segment)
    const lc = this.path.curves[0]!.getLength(), cr = this.path.curves[1]!.getLength();
    return lc + cr * ((i - 1) / 9);
  }
}
