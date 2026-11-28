// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The Playmate's pose as a pure function: stand 0 = folded climbing frame (deck ≈ 4 m, thighs horizontal like
// crossbars, shins vertical like posts, the neck curled down to the floor like a tube slide); stand 1 = the
// 6-legged colossus (deck ≈ 6.4 m, neck raised, tunnel head forward). walk = gait phase (tripod), lunge 0..1.
import type { GLTFInstance } from '../../../engine/gltf';

const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const UPPER = 3.4, LOWER = 3.66, HIP = 0.18;

/** Deck height for a stand amount (so feet stay on the floor). */
export function deckHeight(stand: number, breathe = 0) {
  const th = (86 - 51 * stand) * Math.PI / 180, kn = (86 - 66 * stand) * Math.PI / 180;
  return HIP + UPPER * Math.cos(th) + LOWER * Math.cos(th - kn) + breathe;
}

export function posePlaymate(inst: GLTFInstance, stand: number, walk: number, lunge = 0, sway = 0, look = 0, slam = 0) {
  const wind = Math.max(0, -slam), strike = Math.max(0, slam);
  const th = (86 - 51 * stand) * Math.PI / 180, kn = (86 - 66 * stand) * Math.PI / 180;
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? 1 : -1;                     // Blender −y side → three +z
    const tripod = (i === 0 || i === 3 || i === 4) ? 0 : Math.PI;
    const ph = walk * Math.PI * 2 + tripod, swing = Math.sin(ph) * 0.32 * stand, lift = Math.max(0, Math.cos(ph)) * 0.22 * stand;
    const hip = inst.part(`hip${i}`), knee = inst.part(`knee${i}`);
    hip.rotation.set(-side * (th - lift), 0, swing, 'ZXY');
    knee.rotation.set(side * (kn - lift * 1.6), 0, 0);
  }
  // neck: folded = slide curling down to the floor; standing = rising, the last sections arching the head forward
  for (let k = 0; k < 8; k++) {
    const fold = k < 3 ? -0.18 : -0.32;
    // standing, the neck rises off the deck then arches forward and DOWN, so the tunnel mouth hangs at you from above;
    // lunging, it dives further down to your height
    const STAND = [0.2, 0.05, -0.15, -0.3, -0.25, -0.25, -0.2, -0.1];
    // wind-up: the base rears and the end curls back over; strike: the whole trunk whips down to the floor
    const up = STAND[k]! - lunge * (k < 3 ? 0.05 : 0.14) + wind * (k < 4 ? 0.2 : -0.12) + strike * (k < 2 ? 0.06 : -0.3);
    const n = inst.part(`neck${k}`);
    n.rotation.set(0, Math.sin(sway * 1.3 + k * 0.4) * 0.03 * stand + look * 0.05, fold + (up - fold) * stand, 'XYZ');
  }
  inst.part('head').rotation.set(0, 0, -0.25 + 0.85 * stand + lunge * 0.25 + strike * 0.5 - wind * 0.3);
  inst.part('deck').rotation.set(Math.sin(sway) * 0.02 * stand, 0, -0.06 * stand - lunge * 0.06 - strike * 0.14 + wind * 0.08);
}
export { clamp };
