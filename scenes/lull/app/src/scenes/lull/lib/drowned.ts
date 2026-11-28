// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The Drowned rig: one skinned-by-spine mesh. Its outstretched fingertips lead along the swim path and the whole
// figure bends along the route they have travelled, like a body drifting on a current. A slow undulation runs down
// it; the spine crest of small fingers waves with the water. Pure function of the lead arc length s(t).
import * as THREE from 'three';
import type { GLTFInstance } from '../../../engine/gltf';
import { underwater } from './fringe';

const NS = 40, LEN = 6.6;
export class DrownedRig {
  readonly group = new THREE.Group();
  private spineP = Array.from({ length: NS }, () => new THREE.Vector3());
  private spineN = Array.from({ length: NS }, () => new THREE.Vector3());
  private spineU = Array.from({ length: NS }, () => new THREE.Vector3());
  private uni = { uP: { value: this.spineP }, uN: { value: this.spineN }, uU: { value: this.spineU }, uT: { value: 0 }, uAmp: { value: 0 } };
  /** world position of the head (for ripples, bulge and spray) */
  readonly head = new THREE.Vector3();
  constructor(inst: GLTFInstance, private path: THREE.CurvePath<THREE.Vector3>) {
    const body = inst.part('body') as THREE.Mesh;
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xece6dc, roughness: 0.35, clearcoat: 0.85, clearcoatRoughness: 0.18, sheen: 0.5, sheenColor: new THREE.Color(0xd8e8f0), vertexColors: !!body.geometry.getAttribute('color') });
    const inject = (sh: THREE.WebGLProgramParametersWithUniforms) => {
      Object.assign(sh.uniforms, this.uni);
      sh.vertexShader = `uniform vec3 uP[${NS}]; uniform vec3 uN[${NS}]; uniform vec3 uU[${NS}]; uniform float uT, uAmp; varying vec3 vRest;
        void drSpine(vec3 pos, out vec3 sP, out vec3 sN, out vec3 sU, out vec3 sT, out float fu) {
          fu = clamp(1.0 + pos.x / ${LEN.toFixed(2)}, 0.0, 1.0) * ${(NS - 1).toFixed(1)}; int fi = int(min(floor(fu), ${(NS - 2).toFixed(1)})); float ff = fu - float(fi);
          sP = mix(uP[fi], uP[fi + 1], ff); sN = normalize(mix(uN[fi], uN[fi + 1], ff)); sU = normalize(mix(uU[fi], uU[fi + 1], ff)); sT = normalize(cross(sN, sU)); }
` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          { vec3 a, n, u, tt; float f; drSpine(position, a, n, u, tt, f); objectNormal = normalize(-tt * objectNormal.x + u * objectNormal.y - n * objectNormal.z); }`)
        .replace('#include <begin_vertex>', `vRest = position; vec3 sP, sN, sU, sT; float fu; drSpine(position, sP, sN, sU, sT, fu);
          vec3 transformed = sP + sU * position.y - sN * position.z;   // hands toward the far (lower-s) end of the spine
          float k = fu / ${(NS - 1).toFixed(1)};
          transformed += sU * sin(k * 7.0 - uT * 1.6) * uAmp * 0.06 * (0.3 + k);                      // slow undulation down the body
          transformed += sN * sin(k * 5.0 - uT * 1.1) * uAmp * 0.04;
          float crest = smoothstep(0.1, 0.16, position.y) * smoothstep(-2.9, -3.1, position.x);   // the spine crest of fingers waves
          transformed += sT * crest * sin(uT * 3.0 + position.x * 9.0) * 0.03 + sN * crest * sin(uT * 2.3 + position.x * 7.0) * 0.03;`);
    };
    mat.onBeforeCompile = (sh) => {
      inject(sh);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec3 q = vRest; // waterlogged skin: grey-blue blotches, wrinkled pale fingertips, darker underside
            float mot = 0.5 + 0.5 * sin(q.x * 4.1 + 2.0 * sin(q.z * 9.3)) * sin(q.z * 6.7 - q.x * 1.9);
            diffuseColor.rgb *= 0.86 + 0.18 * mot; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.68, 0.74), 0.22 * (1.0 - mot));
            diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(-0.08, 0.06, q.y)); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 q = vRest; float wr = pow(0.5 + 0.5 * sin(q.x * 70.0 + 4.0 * sin(q.z * 30.0)), 4.0) * smoothstep(-0.9, -0.1, q.x);   // pruned fingertips
            float pore = step(0.94, fract(sin(dot(floor(q.xz * 300.0), vec2(12.9898, 78.233))) * 43758.5453));
            float hgt = 0.5 * wr - 0.04 * pore;
            vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float dhx = dFdx(hgt), dhy = dFdy(hgt);
            vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
            normal = normalize(abs(det) * normal - sign(det) * (dhx * r1 + dhy * r2) * 0.01); }`);
    };
    underwater(mat, 0.1, false);
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = inject;
    const mesh = new THREE.Mesh(body.geometry, mat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.customDepthMaterial = depth;
    mesh.name = 'drowned.body'; mesh.userData.fx_entity = 'drowned.body';
    this.group.add(mesh); this.swimmer = mesh;
    // the risen form: the same pale skin (no spine follow), black wet hair; veiled where it is under the surface
    this.risen = inst.part('risen');
    const rSkin = underwater(new THREE.MeshPhysicalMaterial({ color: 0xe6e0d6, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.15, sheen: 0.5, sheenColor: new THREE.Color(0xd8e8f0), vertexColors: false }), 0.1, false);
    const rHair = underwater(new THREE.MeshPhysicalMaterial({ color: 0x0b0a0c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.3, sheenColor: new THREE.Color(0x404858) }), 0.1, false);
    this.risen.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.material = o.name.includes('hair') || (m.parent?.name ?? '').includes('hair') ? rHair : rSkin; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; });
    this.risen.visible = false; this.group.add(this.risen);
    this.armL = inst.part('r_armL'); this.armR = inst.part('r_armR');
  }
  private swimmer!: THREE.Mesh; private risen!: THREE.Object3D; private armL!: THREE.Object3D; private armR!: THREE.Object3D;
  /** The scare: it stands up out of the deep end. rise 0..1(+overshoot), reach 0..1 (arms over the edge to your feet). */
  pose(o: { swim: boolean; risen: boolean; x: number; z: number; yaw: number; rise: number; reach: number; lean: number; tilt: number; t: number }) {
    this.swimmer.visible = o.swim; this.risen.visible = o.risen;
    if (!o.risen) return;
    const bob = 0.025 * Math.sin(o.t * 1.7);
    // it towers: scaled up and standing waist-deep, its hidden face higher than yours
    this.risen.scale.setScalar(1.35);
    this.risen.position.set(o.x, 0.1 + 0.5 - 3.4 * (1 - o.rise) + bob, o.z);
    this.risen.rotation.set(o.lean, o.yaw, o.tilt, 'YXZ');
    const sw = 0.05 * Math.sin(o.t * 2.3);
    this.armL.rotation.set(-0.95 * o.reach + sw, 0, -0.16 * o.reach - 0.05);   // the hands come down either side of your feet
    this.armR.rotation.set(-0.95 * o.reach - sw, 0, 0.16 * o.reach + 0.05);
  }
  /** s = lead (fingertip) arc length along the path; amp = undulation. (reach/edgeLift accepted for the old call site.) */
  update(s: number, t: number, amp: number, _reach = 0, lift = 0) {
    // it floats a hand's depth under the surface; when it surfaces beside you its back and head break the water
    const sink = -0.24 + 0.2 * lift;
    const total = this.path.getLength();
    const at = (d: number) => { const u = Math.min(1, Math.max(0, d / total)); return { p: this.path.getPointAt(u), tg: this.path.getTangentAt(u) }; };
    for (let i = 0; i < NS; i++) {
      const d = s - (i / (NS - 1)) * LEN, { p, tg } = at(d);
      const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3().crossVectors(tg, up).normalize(), u2 = new THREE.Vector3().crossVectors(n, tg).normalize();
      this.spineP[i]!.copy(p).add(new THREE.Vector3(0, sink, 0)); this.spineN[i]!.copy(n); this.spineU[i]!.copy(u2);
    }
    this.head.copy(at(s - (LEN - 2.55)).p);
    this.uni.uT.value = t; this.uni.uAmp.value = amp;
  }
}
