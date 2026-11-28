// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The opening title, bottom-left: "lull" written on in white crayon, stroke by stroke (the same hand as the crayon
// house drawing), then "claude's horror film" typed out beneath it. It sits on a card parented to the camera, so it
// still gets the sensor layer (grain, aberration), and it lives off the corridor's light: it flickers with the tube
// and dies with it. Everything is redrawn from t (pure, deterministic).
import * as THREE from 'three';
import { clamp, hash } from './math';

type P = [number, number];
// handwritten glyphs in a 1-unit-tall box (y down, baseline at 1): l, u, l, l
const L: P[] = [[0.0, 0.82], [0.14, 0.42], [0.25, 0.08], [0.31, 0.0], [0.34, 0.1], [0.24, 0.55], [0.17, 0.93], [0.25, 1.0], [0.4, 0.94]];
const U: P[] = [[0.02, 0.46], [0.0, 0.8], [0.08, 0.98], [0.22, 1.0], [0.36, 0.84], [0.42, 0.48], [0.4, 0.8], [0.43, 0.98], [0.54, 0.95]];
const WORD: [P[], number][] = [[L, 0], [U, 0.36], [L, 0.88], [L, 1.24]];
const SUB = "claude's horror film";

export class TitleCard {
  private cv = document.createElement('canvas');
  private g: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  readonly mesh: THREE.Mesh;
  private segs: { a: P; b: P; len: number }[] = [];
  private total = 0;
  constructor(private cam: THREE.PerspectiveCamera, private timing = { write: [1.8, 3.25] as [number, number], type: [2.95, 4.0] as [number, number] }) {
    this.cv.width = 2048; this.cv.height = 1024; this.g = this.cv.getContext('2d')!;   // drawn at 2× so it stays crisp in a 4K render
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), mat); this.mesh.renderOrder = 999; this.mesh.frustumCulled = false;
    cam.add(this.mesh);
    for (const [pts, ox] of WORD) for (let i = 0; i < pts.length - 1; i++) {
      const a: P = [pts[i]![0] + ox, pts[i]![1]], b: P = [pts[i + 1]![0] + ox, pts[i + 1]![1]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]); this.segs.push({ a, b, len }); this.total += len;
    }
  }
  /** light: 0..1 how lit the corridor is right now (the tube's flicker), gone: the title is over. */
  update(t: number, light: number, gone: boolean) {
    // keep a constant size and place on screen whatever the lens does: bottom-left, inside title-safe
    const d = 1, hh = Math.tan((this.cam.fov * Math.PI) / 360) * d, hw = hh * this.cam.aspect, s = hh * 1.2;
    this.mesh.scale.set(s, s, 1); this.mesh.position.set(-hw + 0.1 * hh + s * 0.5, -hh + 0.1 * hh + s * 0.25, -d);
    const vis = !gone && t >= this.timing.write[0] - 0.05;
    this.mesh.visible = vis; if (!vis) return;
    (this.mesh.material as THREE.MeshBasicMaterial).opacity = clamp(light);
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 2048, 1024); g.setTransform(2, 0, 0, 2, 0, 0);
    // "lull": crayon write-on — several jittered thin passes along the strokes give the waxy, uneven line
    const p = clamp((t - this.timing.write[0]) / (this.timing.write[1] - this.timing.write[0]));
    let budget = p * this.total;
    const X = (x: number) => 60 + x * 300, Y = (y: number) => 40 + y * 290;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let si = 0; si < this.segs.length && budget > 0; si++) {
      const { a, b, len } = this.segs[si]!, f = Math.min(1, budget / len); budget -= len;
      const ex = a[0] + (b[0] - a[0]) * f, ey = a[1] + (b[1] - a[1]) * f;
      for (let k = 0; k < 5; k++) {
        const jx = (hash(si, k, 1) - 0.5) * 0.018, jy = (hash(si, k, 2) - 0.5) * 0.018;
        g.strokeStyle = `rgba(240,232,214,${0.34 + 0.14 * hash(si, k, 3)})`; g.lineWidth = 15 + 9 * hash(si, k, 4);
        g.beginPath(); g.moveTo(X(a[0] + jx), Y(a[1] + jy)); g.lineTo(X(ex + jx), Y(ey + jy)); g.stroke();
      }
    }
    // crayon tooth: knock speckles out of the wax
    g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(0,0,0,${0.35 + 0.5 * hash(k, 7)})`; g.fillRect(40 + hash(k, 8) * 520, 30 + hash(k, 9) * 320, 2 + 2 * hash(k, 10), 1 + hash(k, 11)); }
    g.globalCompositeOperation = 'source-over';
    // "claude's horror film": typed under it, a block cursor while it types
    const q = clamp((t - this.timing.type[0]) / (this.timing.type[1] - this.timing.type[0])), n = Math.floor(q * SUB.length + 1e-6);
    if (t >= this.timing.type[0]) {
      g.font = '700 50px "Courier New", ui-monospace, monospace'; g.fillStyle = 'rgba(232,226,210,0.92)'; g.textBaseline = 'alphabetic';
      g.fillText(SUB.slice(0, n), 66, 420);
      if (q < 1 || Math.floor(t * 2.4) % 2 === 0) { const w = g.measureText(SUB.slice(0, n)).width; g.fillRect(72 + w, 382, 26, 46); }
    }
    this.tex.needsUpdate = true;
  }
}
