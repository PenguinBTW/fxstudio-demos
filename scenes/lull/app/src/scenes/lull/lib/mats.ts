// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL material library: final-look materials keyed by the Blender material names, with procedural surface
// wear injected in world space (no UVs needed): colour mottling, grime in crevices (from the baked vertex AO),
// scuffs and roughness breakup. Every asset loaded through `loadAsset` gets its materials swapped here.
import * as THREE from 'three';
import { GLTFManager, type GLTFInstance } from '../../../engine/gltf';
import { resolveAsset } from '../../../engine/assets';

export interface Wear { mottle?: number; scuff?: number; grime?: number; scale?: number; roughVar?: number; seed?: number }

const NOISE = /* glsl */ `
float lw_h(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float lw_n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(lw_h(i), lw_h(i + vec3(1,0,0)), f.x), mix(lw_h(i + vec3(0,1,0)), lw_h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(lw_h(i + vec3(0,0,1)), lw_h(i + vec3(1,0,1)), f.x), mix(lw_h(i + vec3(0,1,1)), lw_h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float lw_f(vec3 p) { return 0.5 * lw_n(p) + 0.25 * lw_n(p * 2.07 + 3.1) + 0.125 * lw_n(p * 4.3 + 7.7); }`;

/** Inject world-space wear into a standard/physical material. */
export function wear(m: THREE.MeshStandardMaterial, w: Wear = {}): THREE.MeshStandardMaterial {
  const mottle = w.mottle ?? 0.12, scuff = w.scuff ?? 0.2, grime = w.grime ?? 0.6, sc = w.scale ?? 1, rv = w.roughVar ?? 0.15, seed = w.seed ?? 0;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvLW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;\n' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 q = vLW * ${(3 * sc).toFixed(3)} + ${(seed * 13.7).toFixed(2)};
          float mo = lw_f(q * 0.7); float sc1 = smoothstep(0.72, 0.95, lw_n(q * 6.0)) * smoothstep(0.35, 0.8, lw_n(q * 1.3 + 5.1));
          diffuseColor.rgb *= 1.0 - ${mottle.toFixed(3)} * (mo - 0.5) * 2.0;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62 + 0.03, ${scuff.toFixed(3)} * sc1);
          #ifdef USE_COLOR
          diffuseColor.rgb *= mix(1.0, vColor.r, ${grime.toFixed(3)}) / max(vColor.r, 0.05);
          #endif
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + ${rv.toFixed(3)} * (lw_f(vLW * ${(7 * sc).toFixed(3)}) - 0.5) * 2.0, 0.1, 1.0);`);
  };
  m.customProgramCacheKey = () => `lw${mottle}${scuff}${grime}${sc}${rv}${seed}`;
  return m;
}

type Factory = () => THREE.Material;
let frondTex: THREE.CanvasTexture | null = null;
/** Fern/palm frond: a leaflet-cut alpha texture on the UV'd strips (u across, v along). */
function frondMat() {
  if (!frondTex) {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512; const g = cv.getContext('2d')!;
    g.clearRect(0, 0, 128, 512); g.strokeStyle = '#2a5a20'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 512); g.stroke();
    for (let y = 10; y < 500; y += 14) for (const sgn of [-1, 1]) {
      const len = 58 * Math.sin(Math.PI * Math.min(1, y / 480)); g.fillStyle = y % 28 ? '#3a7a2a' : '#2f6a24';
      g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + sgn * len * 0.6, y - 10, 64 + sgn * len, y + 6); g.quadraticCurveTo(64 + sgn * len * 0.5, y + 8, 64, y + 6); g.fill();
    }
    frondTex = new THREE.CanvasTexture(cv); frondTex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
}
let quiltTex: THREE.CanvasTexture | null = null;
/** The Host's patchwork: every patch is a place you crossed (soft-play vinyl, pool tile, book cloth, leaf print, snow knit, floral). */
function quiltMat() {
  if (!quiltTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d')!;
    const pats: ((x: number, y: number, s: number) => void)[] = [
      (x, y, s) => { g.fillStyle = '#c4301e'; g.fillRect(x, y, s, s); g.fillStyle = '#e8a412'; g.fillRect(x + s * 0.1, y + s * 0.1, s * 0.35, s * 0.35); },
      (x, y, s) => { g.fillStyle = '#d8eeee'; g.fillRect(x, y, s, s); g.strokeStyle = '#7fb8b8'; g.lineWidth = 2; for (let k = 0; k <= s; k += s / 6) { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k, y + s); g.moveTo(x, y + k); g.lineTo(x + s, y + k); g.stroke(); } },
      (x, y, s) => { g.fillStyle = '#1f4b35'; g.fillRect(x, y, s, s); g.fillStyle = '#b08a3e'; g.fillRect(x + s * 0.2, y + s * 0.45, s * 0.6, s * 0.06); },
      (x, y, s) => { g.fillStyle = '#1c3a1a'; g.fillRect(x, y, s, s); g.fillStyle = '#4a8a3a'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + s * (0.2 + 0.12 * k), y + s * (0.3 + 0.08 * (k % 3)), s * 0.12, s * 0.05, k, 0, 7); g.fill(); } },
      (x, y, s) => { g.fillStyle = '#e8eef4'; g.fillRect(x, y, s, s); g.strokeStyle = '#a8b8cc'; g.lineWidth = 3; for (let k = 0; k < s; k += s / 5) { g.beginPath(); g.moveTo(x, y + k); g.lineTo(x + s / 2, y + k + s / 10); g.lineTo(x + s, y + k); g.stroke(); } },
      (x, y, s) => { g.fillStyle = '#8e9c7a'; g.fillRect(x, y, s, s); g.fillStyle = '#e8dcc0'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + s * (0.25 + 0.5 * (k % 2)), y + s * (0.25 + 0.5 * (k >> 1)), s * 0.08, 0, 7); g.fill(); } },
      (x, y, s) => { g.fillStyle = '#5a1e1a'; g.fillRect(x, y, s, s); },
      (x, y, s) => { g.fillStyle = '#d03cc0'; g.fillRect(x, y, s, s); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + s * 0.5, s, s * 0.5); },
    ];
    const S = 128;
    for (let y = 0; y < 1024; y += S) for (let x = 0; x < 1024; x += S) {
      const k = Math.floor(Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % pats.length); pats[k]!(x, y, S);
      g.strokeStyle = 'rgba(30,20,10,0.55)'; g.setLineDash([6, 5]); g.lineWidth = 3; g.strokeRect(x + 6, y + 6, S - 12, S - 12); g.setLineDash([]);
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, y, S, 3); g.fillRect(x, y, 3, S);
    }
    quiltTex = new THREE.CanvasTexture(cv); quiltTex.colorSpace = THREE.SRGBColorSpace; quiltTex.wrapS = quiltTex.wrapT = THREE.RepeatWrapping; quiltTex.repeat.set(3, 2);
  }
  return wear(new THREE.MeshStandardMaterial({ map: quiltTex, roughness: 0.92, vertexColors: true }), { mottle: 0.12, scuff: 0.1, grime: 0.9, scale: 2 });
}
/** Damp: brown water stains running down from the ceiling, a tide line near the floor, and the vertical seams of the
 *  wallpaper strips lifting (darker, slightly shinier lines every 0.53 m). Chained after wear(). */
function damp(m: THREE.MeshStandardMaterial) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      { vec3 q = vLW; float along = abs(q.x) > abs(q.z) ? q.z : q.x;
        float col = floor(along * 1.7); float run = lw_n(vec3(col * 3.1, 0.0, 1.7));
        float drip = smoothstep(0.55, 0.9, run) * smoothstep(2.4 - 1.6 * lw_n(vec3(col, 2.0, 0.0)), 2.4, q.y) * (0.6 + 0.4 * lw_n(vec3(along * 9.0, q.y * 1.5, 0.0)));
        float tide = smoothstep(0.42, 0.32, q.y) * (0.5 + 0.5 * lw_n(vec3(along * 3.0, 0.0, 0.0)));
        float seam = 1.0 - smoothstep(0.0, 0.012, abs(fract(along / 0.53) - 0.5) - 0.488);
        diffuseColor.rgb *= 1.0 - 0.35 * drip - 0.22 * tide - 0.18 * seam;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.24, 0.12), 0.25 * drip);
        roughnessFactor = mix(roughnessFactor, 0.45, 0.6 * drip + 0.4 * seam); }`);
  };
  m.customProgramCacheKey = () => 'damp' + (m.customProgramCacheKey === undefined ? '' : 'w');
  return m;
}
/** Papier-mache of pasted book pages: printed text lines in world space, glue gloss, foxing. */
function paperSkin() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xd8ccb4, roughness: 0.75, clearcoat: 0.15, clearcoatRoughness: 0.6, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vPW;`).replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vPW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vPW;
float ph(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 pg = floor(vPW.xz * 6.0 + vPW.y * 3.0); float rot = ph(pg) * 6.28; mat2 R = mat2(cos(rot), -sin(rot), sin(rot), cos(rot));
          vec2 q = R * (vec2(vPW.x + vPW.z, vPW.y) * 90.0); float line = step(0.55, fract(q.y)) * step(0.3, ph(floor(vec2(q.x * 0.35, q.y))));
          diffuseColor.rgb *= 1.0 - 0.1 * line; diffuseColor.rgb *= 0.86 + 0.14 * ph(pg + 3.0);
          float fox = smoothstep(0.75, 1.0, ph(floor(vPW.xy * 40.0))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.38, 0.2), fox * 0.25);
          #ifdef USE_COLOR
          diffuseColor.rgb *= mix(1.0, vColor.r, 0.8) / max(vColor.r, 0.05);
          #endif
        }`);
  };
  m.customProgramCacheKey = () => 'paperSkin';
  return m;
}
const vinyl = (hex: number, seed: number) => () => wear(new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, vertexColors: true }), { seed, scale: 1.4, scuff: 0.25, mottle: 0.1, grime: 0.8 });
export const LIB: Record<string, Factory> = {
  vinyl_red: vinyl(0xc4301e, 1), vinyl_blue: vinyl(0x1c3fb0, 2), vinyl_yellow: vinyl(0xe8a412, 3), vinyl_green: vinyl(0x1f8a3a, 4),
  foam_ring: () => wear(new THREE.MeshStandardMaterial({ color: 0xe0d8c4, roughness: 0.85, vertexColors: true }), { mottle: 0.15, scuff: 0.35, grime: 0.9, scale: 2 }),
  tube_red: () => new THREE.MeshPhysicalMaterial({ color: 0xd0261a, roughness: 0.18, clearcoat: 0.6, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }),
  net_rope: () => new THREE.MeshStandardMaterial({ color: 0x24201c, roughness: 0.85 }),
  rubber: () => wear(new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.78, vertexColors: true }), { scuff: 0.4, mottle: 0.2 }),
  tunnel_dark: () => new THREE.MeshStandardMaterial({ color: 0x080608, roughness: 0.95, side: THREE.DoubleSide }),
  foam_pink: () => wear(new THREE.MeshStandardMaterial({ color: 0xf08aa0, roughness: 0.9, vertexColors: true }), { grime: 0.9, mottle: 0.15 }),
  steel_paint: () => wear(new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.45, metalness: 0.5, vertexColors: true }), { scuff: 0.3, mottle: 0.1 }),
  cubby_wood: () => wear(new THREE.MeshStandardMaterial({ color: 0xa8865a, roughness: 0.6, vertexColors: true }), { mottle: 0.2, scuff: 0.25, scale: 3 }),
  vinyl_white: () => wear(new THREE.MeshPhysicalMaterial({ color: 0xe8e2d4, roughness: 0.45, clearcoat: 0.25, vertexColors: true }), { scuff: 0.3, grime: 0.8 }),
  brass: () => new THREE.MeshStandardMaterial({ color: 0xd8a848, roughness: 0.28, metalness: 0.95 }),
  bulb: () => new THREE.MeshStandardMaterial({ color: 0x202020, emissive: 0xffd090, emissiveIntensity: 0, roughness: 0.3, name: 'bulb' }),
  door_grey: () => wear(new THREE.MeshStandardMaterial({ color: 0x8e9298, roughness: 0.5, metalness: 0.3, vertexColors: true }), { scuff: 0.35 }),
  door_glass: () => new THREE.MeshPhysicalMaterial({ color: 0x9ab0b8, roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false }),
  wood_panel: () => wear(new THREE.MeshStandardMaterial({ color: 0x4a2a16, roughness: 0.5, vertexColors: true }), { mottle: 0.18, scuff: 0.12, scale: 2.5, grime: 0.9 }),
  floor_boards: () => wear(new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.45, vertexColors: true }), { mottle: 0.25, scuff: 0.3, scale: 1.2 }),
  leather_red: () => wear(new THREE.MeshPhysicalMaterial({ color: 0x5a1a12, roughness: 0.45, clearcoat: 0.3, vertexColors: true }), { scuff: 0.35, mottle: 0.15, scale: 3 }),
  lamp_green: () => new THREE.MeshPhysicalMaterial({ color: 0x0f4a2c, roughness: 0.12, clearcoat: 1, emissive: 0x1f7a48, emissiveIntensity: 0 }),
  book_0: () => wear(new THREE.MeshStandardMaterial({ color: 0x5a1e1a, roughness: 0.65 }), { mottle: 0.3, scuff: 0.2, scale: 6, seed: 1 }),
  book_1: () => wear(new THREE.MeshStandardMaterial({ color: 0x1f4b35, roughness: 0.65 }), { mottle: 0.3, scuff: 0.2, scale: 6, seed: 2 }),
  book_2: () => wear(new THREE.MeshStandardMaterial({ color: 0x2a2a44, roughness: 0.65 }), { mottle: 0.3, scuff: 0.2, scale: 6, seed: 3 }),
  book_3: () => wear(new THREE.MeshStandardMaterial({ color: 0x6b4a26, roughness: 0.65 }), { mottle: 0.3, scuff: 0.2, scale: 6, seed: 4 }),
  book_4: () => wear(new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: 0.65 }), { mottle: 0.3, scuff: 0.2, scale: 6, seed: 5 }),
  book_5: () => wear(new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 0.65 }), { mottle: 0.3, scuff: 0.2, scale: 6, seed: 6 }),
  stone: () => wear(new THREE.MeshStandardMaterial({ color: 0x6b6258, roughness: 0.85, vertexColors: true }), { mottle: 0.3, scuff: 0.2, scale: 2 }),
  iron: () => new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6, metalness: 0.6 }),
  window_glass: () => new THREE.MeshPhysicalMaterial({ color: 0x0a1018, roughness: 0.08, emissive: 0x101c2c, emissiveIntensity: 0.12 }),
  rug: () => wear(new THREE.MeshStandardMaterial({ color: 0x4a1410, roughness: 0.95, vertexColors: true }), { mottle: 0.35, scale: 4 }),
  door_wood: () => wear(new THREE.MeshStandardMaterial({ color: 0x5a3018, roughness: 0.5, vertexColors: true }), { mottle: 0.2, scuff: 0.2, scale: 3 }),
  paper_skin: () => paperSkin(),
  brick: () => wear(new THREE.MeshStandardMaterial({ color: 0x6a3a2a, roughness: 0.85, vertexColors: true }), { mottle: 0.35, scuff: 0.2, scale: 3 }),
  soil: () => wear(new THREE.MeshStandardMaterial({ color: 0x24180e, roughness: 0.95, vertexColors: true }), { mottle: 0.4, scale: 5 }),
  iron_white: () => wear(new THREE.MeshStandardMaterial({ color: 0xd0d4d0, roughness: 0.45, metalness: 0.3 }), { scuff: 0.35, mottle: 0.1, scale: 4 }),
  terracotta: () => wear(new THREE.MeshStandardMaterial({ color: 0x9a4a2a, roughness: 0.75, vertexColors: true }), { mottle: 0.3, scuff: 0.3, scale: 6 }),
  palm_trunk: () => wear(new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.9, vertexColors: true }), { mottle: 0.4, scuff: 0.3, scale: 8 }),
  bench_wood: () => wear(new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.6, vertexColors: true }), { mottle: 0.25, scuff: 0.3, scale: 3 }),
  chrome: () => new THREE.MeshStandardMaterial({ color: 0xd8dade, roughness: 0.15, metalness: 1 }),
  frond: () => frondMat(),
  etiole_tissue: () => wear(new THREE.MeshPhysicalMaterial({ color: 0xe8e2c4, roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color(0xfff4d0), vertexColors: true }), { mottle: 0.15, grime: 0.7, scale: 3 }),
  etiole_nub: () => wear(new THREE.MeshStandardMaterial({ color: 0xd8cca0, roughness: 0.5 }), { mottle: 0.35, scale: 12 }),
  etiole_petal: () => wear(new THREE.MeshPhysicalMaterial({ color: 0xece4bc, roughness: 0.6, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color(0xfff6d8) }), { mottle: 0.25, scuff: 0.3, scale: 6 }),
  etiole_leaf: () => new THREE.MeshPhysicalMaterial({ color: 0xe0dcb0, roughness: 0.6, side: THREE.DoubleSide, transmission: 0, sheen: 0.4 }),
  quilt: () => quiltMat(),
  host_skin: () => new THREE.MeshPhysicalMaterial({ color: 0xe6dccb, roughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color(0xffe0d0), vertexColors: true }),
  wallpaper_floral: () => wear(new THREE.MeshStandardMaterial({ color: 0x8e9c7a, roughness: 0.85, vertexColors: true }), { mottle: 0.2, scale: 6, grime: 0.8 }),
  carpet_home: () => wear(new THREE.MeshStandardMaterial({ color: 0x6a4a3a, roughness: 0.95, vertexColors: true }), { mottle: 0.25, scale: 5 }),
  paint_white: () => wear(new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.6, vertexColors: true }), { mottle: 0.06, scuff: 0.1 }),
  wood_warm: () => wear(new THREE.MeshStandardMaterial({ color: 0x7a5032, roughness: 0.5, vertexColors: true }), { mottle: 0.2, scuff: 0.2, scale: 3 }),
  kitchen_unit: () => wear(new THREE.MeshStandardMaterial({ color: 0xc8c0a4, roughness: 0.5, vertexColors: true }), { mottle: 0.08, scuff: 0.2 }),
  worktop: () => wear(new THREE.MeshStandardMaterial({ color: 0x4a4440, roughness: 0.4, vertexColors: true }), { mottle: 0.2, scale: 8 }),
  door_red: () => wear(new THREE.MeshPhysicalMaterial({ color: 0x9e2b25, roughness: 0.45, clearcoat: 0.3, vertexColors: true }), { scuff: 0.25 }),
  bedding: () => wear(new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.9, vertexColors: true }), { mottle: 0.1, scale: 4 }),
  lino: () => wear(new THREE.MeshStandardMaterial({ color: 0x9a8c70, roughness: 0.5, vertexColors: true }), { mottle: 0.2, scuff: 0.3, scale: 2 }),
  coat_fabric: () => wear(new THREE.MeshStandardMaterial({ color: 0x8a5a3e, roughness: 0.95, vertexColors: true }), { mottle: 0.3, scale: 4 }),
  siding: () => wear(new THREE.MeshStandardMaterial({ color: 0xc8bea4, roughness: 0.8, vertexColors: true }), { mottle: 0.15, scuff: 0.2, scale: 3 }),
  roof_slate: () => wear(new THREE.MeshStandardMaterial({ color: 0x2e2a2a, roughness: 0.7, vertexColors: true }), { mottle: 0.25, scale: 5 }),
  house_window: () => new THREE.MeshStandardMaterial({ color: 0x201810, emissive: 0xf2b766, emissiveIntensity: 0, roughness: 0.2 }),
  curtain: () => new THREE.MeshStandardMaterial({ color: 0xc09a70, roughness: 0.9, emissive: 0x6a4020, emissiveIntensity: 0 }),
  wallpaper_mustard: () => damp(wear(new THREE.MeshStandardMaterial({ color: 0xb8a35c, roughness: 0.85, vertexColors: true }), { mottle: 0.3, scuff: 0.2, scale: 2, grime: 0.9 })),
  carpet_damp: () => wear(new THREE.MeshStandardMaterial({ color: 0x4a3b24, roughness: 0.95, vertexColors: true }), { mottle: 0.45, scale: 1.5 }),
  ceiling_tile: () => wear(new THREE.MeshStandardMaterial({ color: 0xc8c2a8, roughness: 0.9, vertexColors: true }), { mottle: 0.35, scale: 2 }),
  ceiling_grid: () => new THREE.MeshStandardMaterial({ color: 0xb0b0a8, roughness: 0.5, metalness: 0.3 }),
  rainbow_door: () => wear(new THREE.MeshStandardMaterial({ color: 0xefe6cf, roughness: 0.6, vertexColors: true }), { scuff: 0.25 }),
  insulation: () => wear(new THREE.MeshStandardMaterial({ color: 0xd8b060, roughness: 0.95 }), { mottle: 0.4, scale: 8 }),
  foam_blue: () => wear(new THREE.MeshStandardMaterial({ color: 0x86b0f0, roughness: 0.9, vertexColors: true }), { grime: 0.9, mottle: 0.15 }),
};

/** Load a project asset, swap materials from LIB (per instance, so retints never leak), enable shadows. */
export async function loadAsset(id: string): Promise<GLTFInstance> {
  const a = resolveAsset(id, 'lull');
  const asset = await GLTFManager.load(a.url);
  const inst = asset.instantiate({ castShadow: true, receiveShadow: true });
  const cache = new Map<string, THREE.Material>();
  inst.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const name = (m.material as THREE.Material).name;
    const f = LIB[name];
    if (f) { if (!cache.has(name)) cache.set(name, f()); m.material = cache.get(name)!; }
    else m.material = (m.material as THREE.Material).clone();
    if (!m.geometry.getAttribute('color')) {
      const mt = m.material as THREE.MeshStandardMaterial; if (mt.vertexColors) { mt.vertexColors = false; mt.needsUpdate = true; }
    }
    m.castShadow = true; m.receiveShadow = true;
  });
  return inst;
}
