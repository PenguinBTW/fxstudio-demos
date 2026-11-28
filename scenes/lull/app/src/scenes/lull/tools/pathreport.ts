// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Path report: continuity across door crossings, speeds, heel-strike counts. bun app/src/scenes/lull/tools/pathreport.ts
import { EYES, ZONES, eyeIn, authority } from '../film';
const f = (n: number, d = 2) => n.toFixed(d).padStart(7);
for (let i = 0; i < ZONES.length; i++) {
  const z = ZONES[i]!, e = EYES[i]!;
  let vmax = 0, tv = 0;
  for (let t = z.t0; t < Math.min(z.t1, 216); t += 1 / 60) { const v = Math.abs(e.move.d(t)); if (v > vmax) { vmax = v; tv = t; } }
  const strikes = e.strikes.filter((s) => s.t >= z.t0 && s.t < z.t1).length;
  console.log(`${z.id.padEnd(10)} [${f(z.t0, 1)},${f(z.t1, 1)}] route ${f(e.route.length, 1)} m  s(t1)=${f(e.move.at(z.t1))}  vmax ${f(vmax)} m/s @${f(tv, 1)}  strikes ${strikes}`);
  if (i < ZONES.length - 1) {
    const t = ZONES[i + 1]!.t0;
    for (const dt of [-0.35, -0.1, -1 / 60, 0, 1 / 60, 0.1, 0.35]) {
      const p = eyeIn(i + 1, t + dt);
      console.log(`   cross ${f(t + dt, 3)} auth=${authority(t + dt)} pos(${f(p.pos[0])},${f(p.pos[1])},${f(p.pos[2])}) yaw ${f(p.yaw * 57.3, 1)} pitch ${f(p.pitch * 57.3, 1)} fov ${f(p.fov, 1)}`);
    }
  }
}
