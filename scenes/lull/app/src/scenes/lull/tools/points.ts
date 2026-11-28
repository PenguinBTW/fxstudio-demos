// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Prints the distance along each zone route at every control point (for authoring move keys in metres).
import { EYES, ZONES } from '../film';
for (let i = 0; i < ZONES.length; i++) {
  const r = EYES[i]!.route;
  console.log(ZONES[i]!.id.padEnd(10), ZONES[i]!.route.map((_, k) => `${k}:${r.sAtPoint(k).toFixed(2)}`).join('  '));
}
