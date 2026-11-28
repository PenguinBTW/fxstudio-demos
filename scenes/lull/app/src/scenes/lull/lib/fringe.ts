// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The Fringe rig: the body bends along the path its head has travelled (a snake follows its own head), a
// travelling wave runs down it, and ~120 three-phalanx fingers ripple along both edges like a cuttlefish fin.
// Everything is a pure function of the head's arc length s(t) along a fixed swim path.
import * as THREE from 'three';
import type { GLTFInstance } from '../../../engine/gltf';


/** Seen through the pool: below the surface things go blue-green, darker with depth, and wobble with the ripples. */
export function underwater(m: THREE.MeshStandardMaterial, waterY: number, instanced: boolean) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.uniforms.uWY = { value: waterY };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWY;')
      .replace('#include <project_vertex>', `
        { vec4 wq = vec4(transformed, 1.0);
          ${instanced ? '#ifdef USE_INSTANCING\n wq = instanceMatrix * wq;\n #endif' : ''}
          vWY = (modelMatrix * wq).y; }
        #include <project_vertex>`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWY; uniform float uWY;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float d = clamp((uWY - vWY) * 7.0, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.78, 0.8), d) * (1.0 - 0.25 * d); }`);
  };
  m.customProgramCacheKey = () => `underwater${instanced}`;
  return m;
}

const NS = 32, LEN = 9;
export class FringeRig {
  readonly group = new THREE.Group();
  private spineP = Array.from({ length: NS }, () => new THREE.Vector3());
  private spineN = Array.from({ length: NS }, () => new THREE.Vector3());
  private spineU = Array.from({ length: NS }, () => new THREE.Vector3());
  private uni = { uP: { value: this.spineP }, uN: { value: this.spineN }, uU: { value: this.spineU }, uT: { value: 0 }, uAmp: { value: 0 } };
  private fingers: THREE.InstancedMesh[] = [];
  private nF = 200;   // two rows: 120 along the very edge, 80 just inside them
  constructor(inst: GLTFInstance, private path: THREE.CurvePath<THREE.Vector3>) {
    const body = inst.part('body') as THREE.Mesh;
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xe6dccb, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.45, sheen: 0.4, sheenColor: new THREE.Color(0xffd8c0), vertexColors: !!body.geometry.getAttribute('color') });
    const inject = (sh: THREE.WebGLProgramParametersWithUniforms) => {
      Object.assign(sh.uniforms, this.uni);
      sh.vertexShader = `uniform vec3 uP[${NS}]; uniform vec3 uN[${NS}]; uniform vec3 uU[${NS}]; uniform float uT, uAmp; varying vec3 vRest;
        void lullSpine(vec3 pos, out vec3 sP, out vec3 sN, out vec3 sU, out vec3 sT, out float fu) {
          fu = clamp(-pos.x / ${LEN.toFixed(1)}, 0.0, 1.0) * ${(NS - 1).toFixed(1)}; int fi = int(min(floor(fu), ${(NS - 2).toFixed(1)})); float ff = fu - float(fi);
          sP = mix(uP[fi], uP[fi + 1], ff); sN = normalize(mix(uN[fi], uN[fi + 1], ff)); sU = normalize(mix(uU[fi], uU[fi + 1], ff)); sT = normalize(cross(sN, sU)); }
` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          { vec3 a, n, u, tt; float f; lullSpine(position, a, n, u, tt, f); objectNormal = normalize(tt * objectNormal.x + u * objectNormal.y + n * objectNormal.z); }`)
        .replace('#include <begin_vertex>', `vRest = position; vec3 sP, sN, sU, sT; float fu; lullSpine(position, sP, sN, sU, sT, fu);
          vec3 transformed = sP + sU * position.y * 2.6 + sN * position.z;   // a thick, fleshy body, not a sheet
          float wv = sin(fu * 0.9 - uT * 3.2) * uAmp * (0.3 + fu / ${NS}.0); transformed += sU * wv * (1.0 + 0.6 * position.z * position.z);`);
    };
    // skin: faint lengthwise veins and blotchy mottling in the body's own (rest-pose) coordinates, so they travel with it
    mat.onBeforeCompile = (sh, r) => {
      inject(sh);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec3 q = vRest; float vein = smoothstep(0.95, 1.0, abs(sin(q.x * 6.3 + sin(q.z * 9.0 + q.x * 1.7) * 2.4 + sin(q.x * 13.1) * 0.5)));
            float mot = 0.5 + 0.5 * sin(q.x * 3.1 + 1.7 * sin(q.z * 7.3)) * sin(q.z * 5.7 - q.x * 1.3);
            diffuseColor.rgb *= (1.0 - 0.07 * vein) * (0.88 + 0.16 * mot); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.78), 0.08 * vein);
            float edge = smoothstep(0.25, 0.6, abs(q.z)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.86, 0.72, 0.7), 0.6 * edge); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { // skin relief: transverse wrinkle bands, a ridged spine with vertebra bumps, pores — bump-mapped in rest space
            vec3 q = vRest;
            float wr = sin(q.x * 46.0 + 3.0 * sin(q.z * 9.0 + q.x * 2.0)) * 0.5 + 0.5; wr = pow(wr, 3.0) * (0.4 + 0.6 * smoothstep(0.05, 0.4, abs(q.z)));
            float spine = exp(-pow(q.z / 0.07, 2.0)) * (0.6 + 0.4 * sin(q.x * 26.0));
            float pore = fract(sin(dot(floor(q.xz * 260.0), vec2(12.9898, 78.233))) * 43758.5453); pore = step(0.93, pore);
            float hgt = 0.6 * wr + 1.4 * spine - 0.25 * pore;
            vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float dhx = dFdx(hgt), dhy = dFdy(hgt);
            vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
            vec3 grad = sign(det) * (dhx * r1 + dhy * r2); normal = normalize(abs(det) * normal - grad * 0.012);
          }`);
    };
    underwater(mat, 0.1, false);
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = inject;
    const geo = body.geometry;
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.customDepthMaterial = depth;
    mesh.name = 'fringe.body'; mesh.userData.fx_entity = 'fringe.body';
    this.group.add(mesh);
    const fmat = underwater(new THREE.MeshPhysicalMaterial({ color: 0xe8dccb, roughness: 0.4, clearcoat: 0.5, sheen: 0.3 }), 0.1, true);
    for (const id of ['finger_a', 'finger_b', 'finger_c']) {
      const src = inst.part(id) as THREE.Mesh;
      const g = src.geometry.clone();
      const im = new THREE.InstancedMesh(g, fmat, this.nF); im.frustumCulled = false; im.castShadow = true; im.name = `fringe.${id}`; im.userData.fx_entity = `fringe.${id}`;
      this.fingers.push(im); this.group.add(im);
      src.children.forEach((c) => { if ((c as THREE.Mesh).isMesh && id === 'finger_c') { const nail = new THREE.InstancedMesh((c as THREE.Mesh).geometry, new THREE.MeshStandardMaterial({ color: 0xd8c8b4, roughness: 0.25 }), this.nF); nail.frustumCulled = false; this.fingers.push(nail); this.group.add(nail); } });
    }
  }
  /** s = head arc length along the path (the body trails 9 m behind it); amp = swim wave; reach = 0..1 (fingers out). */
  update(s: number, t: number, amp: number, reach: number, edgeLift = 0) {
    const total = this.path.getLength();
    const at = (d: number) => { const u = Math.min(1, Math.max(0, d / total)); return { p: this.path.getPointAt(u), tg: this.path.getTangentAt(u) }; };
    for (let i = 0; i < NS; i++) {
      const d = s - (i / (NS - 1)) * LEN, { p, tg } = at(d);
      const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3().crossVectors(tg, up).normalize(), u2 = new THREE.Vector3().crossVectors(n, tg).normalize();
      this.spineP[i]!.copy(p); this.spineN[i]!.copy(n); this.spineU[i]!.copy(u2);
    }
    this.uni.uT.value = t; this.uni.uAmp.value = amp;
    // fingers along both edges, 60 a side, u 0.06..0.82
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    const L = [0.11, 0.075, 0.06];
    const varK = (k: number) => 0.78 + 0.5 * ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1;
    for (let k = 0; k < this.nF; k++) {
      const inner = k >= 120, kk = inner ? k - 120 : k, rowN = inner ? 80 : 120;
      const side = kk % 2 ? 1 : -1, u = 0.06 + 0.76 * (Math.floor(kk / 2) / (rowN / 2 - 1));
      const fu = u * (NS - 1), fi = Math.min(Math.floor(fu), NS - 2), ff = fu - fi;
      const P = this.spineP[fi]!.clone().lerp(this.spineP[fi + 1]!, ff), Nn = this.spineN[fi]!.clone().lerp(this.spineN[fi + 1]!, ff).normalize(), U = this.spineU[fi]!.clone().lerp(this.spineU[fi + 1]!, ff).normalize();
      const Tg = new THREE.Vector3().crossVectors(Nn, U).normalize();
      const halfW = 0.6 * Math.min(1, Math.sqrt(u / 0.07)) * (1 - Math.pow(Math.max(0, (u - 0.75) / 0.25), 1.6));
      const wave = Math.sin(u * 38 - t * 5.5 + side * 0.6 + 1.7 * Math.sin(k * 0.73));
      const lift = edgeLift * (side > 0 ? 1 : 0) * Math.max(0, Math.sin(u * 20 - t * 2.2));
      const base = P.clone().addScaledVector(Nn, side * (halfW * (inner ? 0.72 : 1) - 0.02)).addScaledVector(U, inner ? 0.05 : -0.01);
      // finger frame: x = outward (± N), rotated down/up by the wave and splayed slightly forward
      const basis = new THREE.Matrix4().makeBasis(Nn.clone().multiplyScalar(side), U, Tg.clone().multiplyScalar(side));
      const vk = varK(k) * (inner ? 1.15 : 1.35), th = (inner ? 1.2 : 1.45) * (0.85 + 0.3 * (varK(k + 7) - 0.78));
      let M = new THREE.Matrix4().makeTranslation(base.x, base.y, base.z).multiply(basis).multiply(new THREE.Matrix4().makeScale(vk, th, th));
      const curl = [0.25 + 0.35 * wave * reach - 0.6 * lift, 0.35 + 0.3 * wave * reach - 0.4 * lift, 0.3 + 0.25 * wave * reach];
      for (let j = 0; j < 3; j++) {
        e.set(0, 0.12 * Math.sin(u * 13 + k), -curl[j]!); q.setFromEuler(e);
        M = M.clone().multiply(m.compose(new THREE.Vector3(), q, one));
        this.fingers[j]!.setMatrixAt(k, M);
        if (j === 2 && this.fingers[3]) this.fingers[3].setMatrixAt(k, M);
        M = M.clone().multiply(new THREE.Matrix4().makeTranslation(L[j]!, 0, 0));
      }
    }
    this.fingers.forEach((f) => (f.instanceMatrix.needsUpdate = true));
  }
}
