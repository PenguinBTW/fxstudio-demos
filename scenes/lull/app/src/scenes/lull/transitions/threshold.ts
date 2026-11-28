// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LULL threshold seam: both zones render the same first-person camera (film.ts maps it through the shared
// door). The zone on the camera's side of the door plane is the base; its open doorway (alpha 0, written by
// Stage portals) shows the other zone. Before the crossing you see into the next room through the door; after
// it you can look back through it. Depth-correct on both sides, no snap: the camera never changes.
import type * as THREE from 'three';
import type { Frame } from '../../../engine/scene';
import type { Transition, TransitionAPI, TransitionCtx } from '../../../engine/transition';
import { FSPass } from '../../../engine/gl';
import { type ZoneId, seamSwitch, storyAt, zoneIndex } from '../film';

export default class Threshold implements Transition {
  private pass = new FSPass(`uniform sampler2D a; uniform sampler2D b; uniform float side;
    void main() {
      vec4 A = texture(a, vUv), B = texture(b, vUv);
      vec4 base = side < 0.5 ? A : B, oth = side < 0.5 ? B : A;
      fragColor = vec4(base.rgb + (1.0 - clamp(base.a, 0.0, 1.0)) * oth.rgb, 1.0);
    }`, { a: { value: null }, b: { value: null }, side: { value: 0 } });
  constructor(private ctx: TransitionCtx) {}
  render(f: Frame, out: THREE.WebGLRenderTarget, a: THREE.Texture, b: THREE.Texture, api: TransitionAPI) {
    const cross = seamSwitch(zoneIndex(api.from as ZoneId));
    this.pass.u.a!.value = a; this.pass.u.b!.value = b; this.pass.u.side!.value = storyAt(f.t) >= cross ? 1 : 0;
    this.pass.render(this.ctx.renderer, out);
    this.ctx.renderer.resetState();
  }
  dispose() { this.pass.dispose(); }
}
